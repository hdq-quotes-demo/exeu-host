using Exeu.Api.Data;
using Exeu.Api.Domain;
using Exeu.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using static Exeu.Api.Services.Extras;

namespace Exeu.Api.Controllers;

/// <summary>Checks the per-user permissions of dashboard staff on every /api/admin/... call. Admin users without a permission record (the owner) can do everything.</summary>
public class AdminPermFilter(AppDb db) : IAsyncActionFilter
{
    /// <summary>Permission string a request needs: "area" to view (GET), "area:add" (POST to the collection), "area:edit" (other POST, PUT, PATCH) or "area:delete".</summary>
    static string NeedPerm(string area, string method, string path)
    {
        if (HttpMethods.IsGet(method) || HttpMethods.IsHead(method)) return area;
        if (HttpMethods.IsDelete(method)) return area + ":delete";
        if (HttpMethods.IsPost(method) && path.Trim('/').Split('/').Length <= 3) return area + ":add";
        return area + ":edit";
    }
    public async Task OnActionExecutionAsync(ActionExecutingContext ctx, ActionExecutionDelegate next)
    {
        var path = ctx.HttpContext.Request.Path.Value ?? "";
        if (path.StartsWith("/api/admin", StringComparison.OrdinalIgnoreCase) && ctx.HttpContext.User.Identity?.IsAuthenticated == true)
        {
            var uid = ctx.HttpContext.User.UserId();
            var perm = await PermOf(db, uid);
            if (perm is not null)
            {
                var u = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == uid);
                var area = AreaOf(path);
                var write = !HttpMethods.IsGet(ctx.HttpContext.Request.Method);
                if (u is null || u.Suspended || (area is not null && !perm.Perms.Contains(NeedPerm(area, ctx.HttpContext.Request.Method, path))) || (write && perm.ReadOnly && !path.EndsWith("/contact-messages/seen")))
                { ctx.Result = new ObjectResult(new { error = "forbidden_permission" }) { StatusCode = 403 }; return; }
            }
        }
        await next();
    }
}

[ApiController, Route("api")]
public class ExtrasController(AppDb db, Mailer mail) : ControllerBase
{
    // ===================== public =====================
    public record TicketIn(string? Type, string? Name, string? Email, string? Phone, string? OrderNo, string? Subject, string? Message);
    /// <summary>Adds a bell notice for one user (used when the admin rejects a product).</summary>
    public static async Task AddUserNotifAsync(AppDb db, int userId, string label, string title, string body, string link)
    {
        var seq = await db.Settings.FirstOrDefaultAsync(x => x.Key == "notif.seq"); var n = (seq is not null && int.TryParse(seq.Value, out var v) ? v : 0) + 1;
        if (seq is null) db.Settings.Add(new PlatformSetting { Key = "notif.seq", Value = n.ToString() }); else seq.Value = n.ToString();
        db.Settings.Add(new PlatformSetting { Key = "notif." + n, Value = System.Text.Json.JsonSerializer.Serialize(new Notif { Id = n, Audience = "user", UserId = userId, UserLabel = label, Title = Cut(title, 120), Body = Cut(body, 1000), Link = link }, J) });
    }
    static string Cut(string? s, int n) { s = (s ?? "").Trim(); return s.Length > n ? s[..n] : s; }

    /// <summary>Complaint or inquiry form on the site. Returns the ticket number so the visitor can track it.</summary>
    [HttpPost("tickets")]
    public async Task<IActionResult> CreateTicket(TicketIn r)
    {
        if (string.IsNullOrWhiteSpace(r.Name) || r.Name.Trim().Length < 2) return BadRequest(new { error = "اكتب اسمك." });
        if (string.IsNullOrWhiteSpace(r.Email) || !r.Email.Contains('@') || !r.Email.Contains('.')) return BadRequest(new { error = "اكتب بريدًا إلكترونيًا صحيحًا." });
        if (string.IsNullOrWhiteSpace(r.Message) || r.Message.Trim().Length < 10) return BadRequest(new { error = "اكتب تفاصيل الرسالة (10 أحرف على الأقل)." });
        var seq = await db.Settings.FirstOrDefaultAsync(x => x.Key == "ticket.seq");
        var n = (seq is not null && int.TryParse(seq.Value, out var v) ? v : 1000) + 1;
        if (seq is null) db.Settings.Add(new PlatformSetting { Key = "ticket.seq", Value = n.ToString() }); else seq.Value = n.ToString();
        var t = new Ticket { Id = n, Type = r.Type == "complaint" ? "complaint" : "inquiry", Name = Cut(r.Name, 120), Email = Cut(r.Email, 160), Phone = Cut(r.Phone, 40), OrderNo = Cut(r.OrderNo, 40), Subject = Cut(r.Subject, 160), Message = Cut(r.Message, 4000) };
        db.Settings.Add(new PlatformSetting { Key = "ticket." + n, Value = System.Text.Json.JsonSerializer.Serialize(t, J) });
        await db.SaveChangesAsync();
        mail.Notify($"{(t.Type == "complaint" ? "شكوى" : "استفسار")} جديد #{n}", $"{t.Name} <{t.Email}> {t.Phone}\nالطلب: {t.OrderNo}\n{t.Subject}\n\n{t.Message}", t.Email);
        return Ok(new { id = n });
    }

    public record PwReqIn(string? Email, string? Phone, string? Lang);
    /// <summary>Customer asks the admin for a temporary password to be sent on WhatsApp. Creates a ticket of type "password". Always answers ok so nobody can probe which emails exist.</summary>
    [HttpPost("auth/forgot-request")]
    public async Task<IActionResult> ForgotRequest(PwReqIn r)
    {
        var email = (r.Email ?? "").Trim().ToLowerInvariant();
        var phone = new string((r.Phone ?? "").Where(ch => char.IsDigit(ch) || ch == '+').ToArray());
        if (!email.Contains('@')) return BadRequest(new { error = "اكتب بريدك الإلكتروني." });
        if (phone.Count(char.IsDigit) < 8) return BadRequest(new { error = "اكتب رقم الواتساب اللي تستلم عليه كلمة المرور." });
        var u = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Email == email && !x.Suspended && x.Role != Role.Admin);
        if (u is not null)
        {
            var all = await TicketsAsync(db);
            var dup = ((IEnumerable<Ticket>)all).Any(x => x.Type == "password" && x.Status != "resolved" && x.Status != "closed" && string.Equals(x.Email, email, StringComparison.OrdinalIgnoreCase));
            if (!dup)
            {
                var seq = await db.Settings.FirstOrDefaultAsync(x => x.Key == "ticket.seq");
                var n = (seq is not null && int.TryParse(seq.Value, out var v) ? v : 1000) + 1;
                if (seq is null) db.Settings.Add(new PlatformSetting { Key = "ticket.seq", Value = n.ToString() }); else seq.Value = n.ToString();
                var t = new Ticket { Id = n, Type = "password", Name = Cut(u.FullName, 120), Email = email, Phone = Cut(phone, 40), Subject = "طلب كلمة مرور مؤقتة", Message = "العميل نسي كلمة المرور وطلب كلمة مرور مؤقتة على الواتساب." };
                db.Settings.Add(new PlatformSetting { Key = "ticket." + n, Value = System.Text.Json.JsonSerializer.Serialize(t, J) });
                await db.SaveChangesAsync();
                mail.Notify($"طلب كلمة مرور مؤقتة #{n}", $"{t.Name} <{t.Email}> {t.Phone}", t.Email);
            }
        }
        return Ok(new { ok = true });
    }

    /// <summary>Owner admin generates a temporary password for the customer of a "password" ticket. Returned once so the admin can send it on WhatsApp.</summary>
    [Authorize(Roles = "Admin"), HttpPost("admin/tickets/{id:int}/temp-password")]
    public async Task<IActionResult> TempPassword(int id)
    {
        if (!await IsOwnerAsync(db, User.UserId())) return StatusCode(403, new { error = "password_locked" });
        var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == "ticket." + id); if (s is null) return NotFound();
        var t = System.Text.Json.JsonSerializer.Deserialize<Ticket>(s.Value, J)!;
        if (t.Type != "password") return BadRequest(new { error = "ليس طلب كلمة مرور." });
        var u = await db.Users.FirstOrDefaultAsync(x => x.Email == t.Email && x.Role != Role.Admin);
        if (u is null) return NotFound(new { error = "الحساب غير موجود." });
        const string chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        var pw = new string(System.Security.Cryptography.RandomNumberGenerator.GetBytes(9).Select(b => chars[b % chars.Length]).ToArray()) + "7";
        u.PasswordHash = PasswordHasher.Hash(pw);
        t.Status = "resolved"; t.UpdatedAt = DateTime.UtcNow; s.Value = System.Text.Json.JsonSerializer.Serialize(t, J);
        await db.SaveChangesAsync();
        return Ok(new { password = pw, phone = t.Phone, name = t.Name });
    }

    /// <summary>Visitor checks the status of a ticket with its number and the email used.</summary>
    [HttpGet("tickets/track")]
    public async Task<IActionResult> Track(int id, string email)
    {
        var s = await db.Settings.AsNoTracking().FirstOrDefaultAsync(x => x.Key == "ticket." + id);
        var t = s is null ? null : System.Text.Json.JsonSerializer.Deserialize<Ticket>(s.Value, J);
        if (t is null || !string.Equals(t.Email, (email ?? "").Trim(), StringComparison.OrdinalIgnoreCase)) return NotFound(new { error = "لم نجد طلبًا بهذا الرقم والبريد." });
        return Ok(new { t.Id, t.Type, t.Subject, t.Status, t.Reply, t.CreatedAt, t.UpdatedAt });
    }

    /// <summary>Home banners and ticker texts that the admin edits (empty lists = site defaults).</summary>
    [HttpGet("site-content")]
    public async Task<object> SiteContent()
    {
        var b = (await GetAsync(db, "home.banners", new List<Banner>())).Where(x => x.Active && x.ImageUrl != "").ToList();
        var tk = await GetAsync(db, "home.ticker", new Ticker());
        Response.Headers.CacheControl = "no-cache";
        var h = await GetAsync(db, "home.hero", new Hero());
        var custom = (h.Mode == "image" && h.ImageUrl != "") || (h.Mode == "video" && h.VideoUrl != "");
        return new { banners = b, ticker = tk, hero = custom ? h : null };
    }

    /// <summary>Buyer checks a coupon before ordering.</summary>
    public record CouponCheckIn(string? Code, decimal Subtotal);
    [Authorize, HttpPost("buyer/coupon/check")]
    public async Task<IActionResult> CheckCoupon(CouponCheckIn r)
    {
        var (c, d, err) = await CheckAsync(db, r.Code, User.UserId(), null, r.Subtotal, Txt.En(Request));
        if (c is null) return BadRequest(new { error = err });
        return Ok(new { code = c.Code, discount = d, type = c.Type, value = c.Value });
    }

    // ===================== admin =====================
    [Authorize(Roles = "Admin"), HttpGet("admin/me")]
    public async Task<object> Me()
    {
        var p = await PermOf(db, User.UserId());
        return new { owner = p is null, title = p?.Title ?? "", readOnly = p?.ReadOnly ?? false, perms = p is null ? Areas.ToList() : p.Perms };
    }

    // ---- coupons ----
    [Authorize(Roles = "Admin"), HttpGet("admin/coupons")] public async Task<object> Coupons() => await CouponsAsync(db);
    [Authorize(Roles = "Admin"), HttpPut("admin/coupons")]
    public async Task<IActionResult> SaveCoupons(List<Coupon> list)
    {
        var old = await CouponsAsync(db); var next = 1 + Math.Max(0, Math.Max(old.Select(x => x.Id).DefaultIfEmpty(0).Max(), list.Select(x => x.Id).DefaultIfEmpty(0).Max()));
        var seen = new HashSet<string>();
        foreach (var c in list)
        {
            c.Code = (c.Code ?? "").Trim().ToUpperInvariant().Replace(" ", "");
            if (c.Code.Length < 3) return BadRequest(new { error = "كود الخصم لازم يكون 3 أحرف على الأقل." });
            if (!seen.Add(c.Code)) return BadRequest(new { error = "كود مكرر: " + c.Code });
            if (c.Value <= 0 || (c.Type == "percent" && c.Value > 100)) return BadRequest(new { error = "قيمة الخصم غير صحيحة للكود " + c.Code });
            if (c.Target == "email" && !c.Email.Contains('@')) return BadRequest(new { error = "اكتب بريد الحساب المستهدف للكود " + c.Code });
            if (c.Id <= 0) c.Id = next++;
            c.Used = old.FirstOrDefault(o => o.Id == c.Id)?.Used ?? 0; // usage count is kept by the server
        }
        await SetAsync(db, "coupons.list", list); return NoContent();
    }

    // ---- tickets ----
    [Authorize(Roles = "Admin"), HttpGet("admin/tickets")] public async Task<object> Tickets() => await TicketsAsync(db);
    public record TicketUpd(string? Status, string? Reply);
    [Authorize(Roles = "Admin"), HttpPut("admin/tickets/{id:int}")]
    public async Task<IActionResult> UpdateTicket(int id, TicketUpd r)
    {
        var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == "ticket." + id); if (s is null) return NotFound();
        var t = System.Text.Json.JsonSerializer.Deserialize<Ticket>(s.Value, J)!;
        if (r.Status is "new" or "progress" or "resolved" or "closed") t.Status = r.Status;
        if (r.Reply is not null) t.Reply = Cut(r.Reply, 4000);
        t.UpdatedAt = DateTime.UtcNow; s.Value = System.Text.Json.JsonSerializer.Serialize(t, J); await db.SaveChangesAsync();
        if (!string.IsNullOrWhiteSpace(r.Reply)) _ = mail.SendAsync(t.Email, $"رد على طلبك رقم {t.Id} - إكسيو", r.Reply!); // sends only when SMTP is configured
        return NoContent();
    }
    [Authorize(Roles = "Admin"), HttpDelete("admin/tickets/{id:int}")]
    public async Task<IActionResult> DeleteTicket(int id) { var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == "ticket." + id); if (s is null) return NotFound(); db.Settings.Remove(s); await db.SaveChangesAsync(); return NoContent(); }

    // ---- home content ----
    [Authorize(Roles = "Admin"), HttpGet("admin/banners")] public async Task<object> AdminBanners() => new { banners = await GetAsync(db, "home.banners", new List<Banner>()), ticker = await GetAsync(db, "home.ticker", new Ticker()), hero = await GetAsync(db, "home.hero", new Hero()) };
    /// <summary>Each admin keeps their own sidebar order (list of tab ids). Open to every admin, like the profile.</summary>
    /// <summary>The owner admin sets a new password for any other account (buyer, supplier or staff). Nobody else can change passwords.</summary>
    public record SetPwIn(string? Password);
    [Authorize(Roles = "Admin"), HttpPut("admin/users/{id:int}/password")]
    public async Task<IActionResult> SetUserPassword(int id, SetPwIn r)
    {
        if (!await IsOwnerAsync(db, User.UserId())) return StatusCode(403, new { error = "password_locked" });
        if ((r.Password ?? "").Length < 8) return BadRequest(new { error = "كلمة المرور 8 أحرف على الأقل." });
        var u = await db.Users.FindAsync(id); if (u is null) return NotFound();
        u.PasswordHash = PasswordHasher.Hash(r.Password!); await db.SaveChangesAsync(); return NoContent();
    }
    [Authorize(Roles = "Admin"), HttpGet("admin/menu")]
    public async Task<List<string>> MenuGet() => await GetAsync(db, "admin.menu." + User.UserId(), new List<string>());
    [Authorize(Roles = "Admin"), HttpPut("admin/menu")]
    public async Task<IActionResult> MenuSave(List<string> order)
    {
        var clean = (order ?? new()).Where(x => System.Text.RegularExpressions.Regex.IsMatch(x ?? "", "^[a-z]{2,20}$")).Distinct().Take(40).ToList();
        await SetAsync(db, "admin.menu." + User.UserId(), clean); return NoContent();
    }
    [Authorize(Roles = "Admin"), HttpPut("admin/hero")]
    public async Task<IActionResult> SaveHero(Hero h)
    {
        static string Own(string? u) => u is not null && (u.StartsWith("/api/uploads/") || u.StartsWith("/media/")) && !u.Contains("..") ? u : "";
        await SetAsync(db, "home.hero", new Hero { Mode = h.Mode == "image" ? "image" : "video", VideoUrl = Own(h.VideoUrl), ImageUrl = Own(h.ImageUrl), PosterUrl = Own(h.PosterUrl) });
        return NoContent();
    }
    /// <summary>Hero video upload (MP4 or WebM, up to 25 MB so it stays under the host's request limit).</summary>
    [Authorize(Roles = "Admin"), HttpPost("admin/hero/video"), RequestSizeLimit(28_000_000)]
    public async Task<IActionResult> HeroVideo(IFormFile file)
    {
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (file.Length == 0 || file.Length > 25_000_000 || ext is not (".mp4" or ".webm")) return BadRequest(new { error = "MP4 أو WebM لحد 25 ميجا." });
        var dir = Path.Combine(AppContext.BaseDirectory, "App_Data", "uploads"); Directory.CreateDirectory(dir);
        var name = Guid.NewGuid().ToString("N") + ext;
        await using (var fs = System.IO.File.Create(Path.Combine(dir, name))) await file.CopyToAsync(fs);
        return Ok(new { url = "/api/uploads/" + name });
    }
    [Authorize(Roles = "Admin"), HttpPut("admin/banners")]
    public async Task<IActionResult> SaveBanners(List<Banner> list)
    {
        var next = 1 + list.Select(x => x.Id).DefaultIfEmpty(0).Max();
        foreach (var b in list) { if (b.Id <= 0) b.Id = next++; b.Link = (b.Link ?? "").Trim(); if (b.Link != "" && !(b.Link.StartsWith('/') || b.Link.StartsWith("https://") || b.Link.StartsWith("http://"))) return BadRequest(new { error = "الرابط لازم يبدأ بـ / أو https://" }); }
        await SetAsync(db, "home.banners", list); return NoContent();
    }
    [Authorize(Roles = "Admin"), HttpPut("admin/home-ticker")]
    public async Task<IActionResult> SaveTicker(Ticker t) { t.Ar = t.Ar.Where(x => !string.IsNullOrWhiteSpace(x)).Select(x => Cut(x, 200)).Take(20).ToList(); t.En = t.En.Where(x => !string.IsNullOrWhiteSpace(x)).Select(x => Cut(x, 200)).Take(20).ToList(); await SetAsync(db, "home.ticker", t); return NoContent(); }

    // ---- staff users and permissions ----
    [Authorize(Roles = "Admin"), HttpGet("admin/staff")]
    public async Task<object> Staff()
    {
        var perms = await db.Settings.AsNoTracking().Where(x => x.Key.StartsWith("staff.perms.")).ToListAsync();
        var ids = perms.Select(p => int.Parse(p.Key["staff.perms.".Length..])).ToList();
        var users = await db.Users.AsNoTracking().Where(u => ids.Contains(u.Id)).ToListAsync();
        return new { areas = Areas, staff = users.Select(u => { var p = System.Text.Json.JsonSerializer.Deserialize<StaffPerm>(perms.First(x => x.Key == "staff.perms." + u.Id).Value, J)!; return new { u.Id, u.FullName, u.Email, u.Suspended, title = p.Title, perms = p.Perms, readOnly = p.ReadOnly, u.CreatedAt }; }) };
    }
    public record StaffIn(string? FullName, string? Email, string? Password, string? Title, List<string>? Perms, bool ReadOnly, bool? Suspended);
    List<string> Clean(List<string>? p)
    {
        var ok = (p ?? new()).Where(x => { var parts = x.Split(':'); return Areas.Contains(parts[0]) && (parts.Length == 1 || (parts.Length == 2 && (parts[1] == "add" || parts[1] == "edit" || parts[1] == "delete"))); }).Distinct().ToList();
        foreach (var a in ok.Select(x => x.Split(':')[0]).Distinct().ToList()) if (!ok.Contains(a)) ok.Add(a); // add/edit/delete always imply view
        return ok;
    }

    [Authorize(Roles = "Admin"), HttpPost("admin/staff")]
    public async Task<IActionResult> AddStaff(StaffIn r)
    {
        var email = (r.Email ?? "").Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(r.FullName) || !email.Contains('@') || (r.Password ?? "").Length < 8) return BadRequest(new { error = "اكتب الاسم وبريدًا صحيحًا وكلمة مرور 8 أحرف على الأقل." });
        if (await db.Users.AnyAsync(u => u.Email == email)) return BadRequest(new { error = "البريد مستخدم بالفعل." });
        var u = new User { Email = email, FullName = r.FullName!.Trim(), PasswordHash = PasswordHasher.Hash(r.Password!), Role = Role.Admin, Company = "Exeu" };
        db.Users.Add(u); await db.SaveChangesAsync();
        await SetAsync(db, "staff.perms." + u.Id, new StaffPerm { Title = Cut(r.Title, 80), Perms = Clean(r.Perms), ReadOnly = r.ReadOnly });
        return Ok(new { u.Id });
    }
    [Authorize(Roles = "Admin"), HttpPut("admin/staff/{id:int}")]
    public async Task<IActionResult> EditStaff(int id, StaffIn r)
    {
        if (id == User.UserId()) return BadRequest(new { error = "مينفعش تعدّل صلاحيات حسابك بنفسك." });
        var u = await db.Users.FindAsync(id); if (u is null || await PermOf(db, id) is null) return NotFound();
        if (!string.IsNullOrWhiteSpace(r.FullName)) u.FullName = r.FullName.Trim();
        if (!string.IsNullOrWhiteSpace(r.Password)) { if (!await IsOwnerAsync(db, User.UserId())) return StatusCode(403, new { error = "password_locked" }); if (r.Password.Length < 8) return BadRequest(new { error = "كلمة المرور 8 أحرف على الأقل." }); u.PasswordHash = PasswordHasher.Hash(r.Password); }
        if (r.Suspended is not null) u.Suspended = r.Suspended.Value;
        await db.SaveChangesAsync();
        await SetAsync(db, "staff.perms." + id, new StaffPerm { Title = Cut(r.Title, 80), Perms = Clean(r.Perms), ReadOnly = r.ReadOnly });
        return NoContent();
    }
    [Authorize(Roles = "Admin"), HttpDelete("admin/staff/{id:int}")]
    public async Task<IActionResult> DeleteStaff(int id)
    {
        if (id == User.UserId()) return BadRequest(new { error = "مينفعش تحذف حسابك." });
        var u = await db.Users.FindAsync(id); var p = await db.Settings.FirstOrDefaultAsync(x => x.Key == "staff.perms." + id);
        if (u is null || p is null) return NotFound(); // only staff accounts can be removed here
        db.Users.Remove(u); db.Settings.Remove(p); await db.SaveChangesAsync(); return NoContent();
    }

    // ---- notifications (admin -> user bell) ----
    public class Notif { public int Id { get; set; } public string Audience { get; set; } = "all"; public int UserId { get; set; } public string UserLabel { get; set; } = ""; public string Title { get; set; } = ""; public string Body { get; set; } = ""; public string Link { get; set; } = ""; public DateTime CreatedAt { get; set; } = DateTime.UtcNow; }
    public record NotifIn(string? Audience, int UserId, string? Title, string? Body, string? Link);
    async Task<List<Notif>> NotifsAsync(int take = 150)
    {
        var seq = await db.Settings.AsNoTracking().FirstOrDefaultAsync(x => x.Key == "notif.seq"); var top = seq is not null && int.TryParse(seq.Value, out var v) ? v : 0;
        var keys = Enumerable.Range(Math.Max(1, top - take + 1), Math.Min(take, top)).Select(i => "notif." + i).ToList();
        var rows = await db.Settings.AsNoTracking().Where(x => keys.Contains(x.Key)).ToListAsync();
        return rows.Select(r => System.Text.Json.JsonSerializer.Deserialize<Notif>(r.Value, J)!).OrderByDescending(n => n.Id).ToList();
    }
    [Authorize(Roles = "Admin"), HttpGet("admin/notifications")] public async Task<object> SentNotifs() => await NotifsAsync();

    [Authorize(Roles = "Admin"), HttpGet("admin/notify-users")]
    public async Task<object> NotifyUsers(string? q)
    {
        q = (q ?? "").Trim().ToLowerInvariant(); if (q.Length < 2) return new List<object>();
        var phones = await db.Settings.AsNoTracking().Where(x => x.Key.StartsWith("user.phone.") && x.Value.Contains(q)).ToListAsync();
        var pids = phones.Select(x => int.TryParse(x.Key["user.phone.".Length..], out var i) ? i : 0).ToList();
        var us = await db.Users.AsNoTracking().Where(u => u.Role != Role.Admin && (u.FullName.ToLower().Contains(q) || u.Email.ToLower().Contains(q) || pids.Contains(u.Id))).Take(15).ToListAsync();
        var ph = (await db.Settings.AsNoTracking().Where(x => x.Key.StartsWith("user.phone.")).ToListAsync()).ToDictionary(x => x.Key, x => x.Value);
        return us.Select(u => new { u.Id, u.FullName, u.Email, role = u.Role.ToString(), phone = ph.TryGetValue("user.phone." + u.Id, out var p) ? p : "" }).ToList();
    }

    [Authorize(Roles = "Admin"), HttpPost("admin/notifications")]
    public async Task<IActionResult> SendNotif(NotifIn r)
    {
        var aud = r.Audience is "buyers" or "suppliers" or "user" ? r.Audience : "all";
        if (string.IsNullOrWhiteSpace(r.Title) || r.Title.Trim().Length < 2) return BadRequest(new { error = "اكتب عنوان الإشعار." });
        string label = aud switch { "all" => "الجميع", "buyers" => "كل المشترين", "suppliers" => "كل الموردين", _ => "" };
        if (aud == "user") { var u = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == r.UserId && x.Role != Role.Admin); if (u is null) return BadRequest(new { error = "اختر المستخدم." }); label = $"{u.FullName} ({u.Email})"; }
        var seq = await db.Settings.FirstOrDefaultAsync(x => x.Key == "notif.seq"); var n = (seq is not null && int.TryParse(seq.Value, out var v) ? v : 0) + 1;
        if (seq is null) db.Settings.Add(new PlatformSetting { Key = "notif.seq", Value = n.ToString() }); else seq.Value = n.ToString();
        var link = Cut(r.Link, 200); if (link != "" && !link.StartsWith("/") && !link.StartsWith("https://")) link = "";
        db.Settings.Add(new PlatformSetting { Key = "notif." + n, Value = System.Text.Json.JsonSerializer.Serialize(new Notif { Id = n, Audience = aud, UserId = aud == "user" ? r.UserId : 0, UserLabel = label, Title = Cut(r.Title, 120), Body = Cut(r.Body, 1000), Link = link }, J) });
        await db.SaveChangesAsync(); return Ok(new { id = n });
    }
    [Authorize(Roles = "Admin"), HttpDelete("admin/notifications/{id:int}")]
    public async Task<IActionResult> DelNotif(int id) { var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == "notif." + id); if (s is not null) { db.Settings.Remove(s); await db.SaveChangesAsync(); } return NoContent(); }

    // ---- user side ----
    [Authorize, HttpGet("me/notifications")]
    public async Task<object> MyNotifs()
    {
        var uid = User.UserId(); var role = (await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == uid))?.Role;
        var all = (await NotifsAsync()).Where(x => x.Audience == "all" || (x.Audience == "user" && x.UserId == uid) || (x.Audience == "buyers" && role == Role.Buyer) || (x.Audience == "suppliers" && role == Role.Supplier)).Take(40).ToList();
        var rd = await db.Settings.AsNoTracking().FirstOrDefaultAsync(x => x.Key == "notif.read." + uid); var last = rd is not null && int.TryParse(rd.Value, out var l) ? l : 0;
        return new { unread = all.Count(x => x.Id > last), items = all.Select(x => new { x.Id, x.Title, x.Body, x.Link, x.CreatedAt, isNew = x.Id > last }) };
    }
    [Authorize, HttpPost("me/notifications/read")]
    public async Task<IActionResult> ReadNotifs()
    {
        var uid = User.UserId(); var seq = await db.Settings.AsNoTracking().FirstOrDefaultAsync(x => x.Key == "notif.seq"); var top = seq?.Value ?? "0";
        var k = "notif.read." + uid; var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == k);
        if (s is null) db.Settings.Add(new PlatformSetting { Key = k, Value = top }); else s.Value = top;
        await db.SaveChangesAsync(); return NoContent();
    }

    // ---- own admin profile (open to every admin user, inside Settings) ----
    public record ProfileIn(string? FullName, string? Email, string? Phone, string? Photo, string? CurrentPassword);
    [Authorize(Roles = "Admin"), HttpGet("admin/profile")]
    public async Task<object> GetProfile()
    {
        var id = User.UserId(); var u = await db.Users.AsNoTracking().FirstAsync(x => x.Id == id);
        var ph = await db.Settings.AsNoTracking().FirstOrDefaultAsync(x => x.Key == "user.phone." + id); var pic = await db.Settings.AsNoTracking().FirstOrDefaultAsync(x => x.Key == "user.photo." + id);
        return new { u.FullName, u.Email, phone = ph?.Value ?? "", photo = pic?.Value ?? "" };
    }
    [Authorize(Roles = "Admin"), HttpPut("admin/profile")]
    public async Task<IActionResult> PutProfile(ProfileIn r)
    {
        var id = User.UserId(); var u = await db.Users.FindAsync(id); if (u is null) return NotFound();
        if (!string.IsNullOrWhiteSpace(r.FullName)) u.FullName = Cut(r.FullName, 120);
        var email = (r.Email ?? "").Trim().ToLowerInvariant();
        if (email != "" && email != u.Email.ToLowerInvariant())
        {
            if (!email.Contains('@') || !email.Contains('.')) return BadRequest(new { error = "اكتب بريدًا إلكترونيًا صحيحًا." });
            if (!PasswordHasher.Verify(r.CurrentPassword ?? "", u.PasswordHash)) return BadRequest(new { error = "لتغيير البريد اكتب كلمة المرور الحالية." });
            if (await db.Users.AnyAsync(x => x.Email == email && x.Id != id)) return BadRequest(new { error = "البريد مستخدم بالفعل." });
            u.Email = email;
        }
        async Task Put(string key, string? val) { var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == key); var v = Cut(val, 300); if (s is null) { if (v != "") db.Settings.Add(new PlatformSetting { Key = key, Value = v }); } else if (v == "") db.Settings.Remove(s); else s.Value = v; }
        if (r.Phone is not null) await Put("user.phone." + id, r.Phone);
        if (r.Photo is not null) await Put("user.photo." + id, r.Photo.StartsWith("/api/uploads/") ? r.Photo : "");
        await db.SaveChangesAsync();
        return Ok(new { u.FullName, u.Email });
    }
}
