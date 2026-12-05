using Exeu.Api.Services;
using Exeu.Api.Data;
using Exeu.Api.Domain;
using Exeu.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Exeu.Api.Controllers;

[ApiController, Authorize(Roles = "Admin"), Route("api/admin")]
public class AdminController(AppDb db) : ControllerBase
{
    [HttpGet("dashboard")]
    public async Task<object> Dashboard() => new
    {
        suppliers = await db.Suppliers.CountAsync(), buyers = await db.Users.CountAsync(u => u.Role == Role.Buyer),
        pendingVerifications = await db.VerificationRequests.CountAsync(v => v.Status == VerificationStatus.Pending),
        orders = await db.Orders.CountAsync(), gmv = (await db.Orders.Select(o => o.Total).ToListAsync()).Sum(),
        openDisputes = await db.Disputes.CountAsync(d => !d.Resolved), resolvedDisputes = await db.Disputes.CountAsync(d => d.Resolved), productsToReview = await db.Products.CountAsync(p => !p.Approved), flaggedRfqs = await db.Rfqs.CountAsync(r => r.Status == RfqStatus.Flagged), payoutRequests = await db.Payouts.CountAsync(x => x.Status != "Paid"), openRfqs = await db.Rfqs.CountAsync(r => r.Status == RfqStatus.Open),
    };

    [HttpGet("suppliers")]
    public async Task<object> Suppliers() => await db.Suppliers.Include(s => s.User).Include(s => s.Plan)
        .Select(s => new { s.Id, s.CompanyNameEn, s.CompanyNameAr, s.City, s.Verified, s.Audited, plan = s.Plan!.NameEn, suspended = s.User!.Suspended, s.UserId, email = s.User!.Email, rejectReason = db.Settings.Where(x => x.Key == "supplier.reject." + s.Id).Select(x => x.Value).FirstOrDefault(), phone = db.Settings.Where(x => x.Key == "user.phone." + s.UserId).Select(x => x.Value).FirstOrDefault(), logo = db.Settings.Where(x => x.Key == "supplier.logo." + s.Id).Select(x => x.Value).FirstOrDefault(), paid = db.Settings.Any(x => x.Key == "supplier.paid." + s.Id), planPending = db.VerificationRequests.Any(v => v.SupplierId == s.Id && v.Kind.StartsWith("Plan:") && v.Status == VerificationStatus.Pending), planCode = s.Plan!.Code, planExpires = s.PlanExpiresAt }).ToListAsync();



    [HttpGet("buyers")]
    public async Task<object> Buyers() => await db.Users.Where(u => u.Role == Role.Buyer && u.Approved).Select(u => new { u.Id, u.FullName, u.Email, u.Company, u.Country, u.Suspended, u.AccountType, u.CreatedAt }).ToListAsync();

    [HttpGet("pending-users")]
    public async Task<object> PendingUsers() => await db.Users.Where(u => !u.Approved && !u.Suspended).OrderBy(u => u.CreatedAt).Select(u => new { u.Id, u.FullName, u.Email, u.Company, u.Country, u.AccountType, u.CreatedAt, phone = db.Settings.Where(x => x.Key == "user.phone." + u.Id).Select(x => x.Value).FirstOrDefault() }).ToListAsync();

    [HttpPut("users/{id:int}/approve")]
    public async Task<IActionResult> ApproveUser(int id)
    {
        var u = await db.Users.FindAsync(id);
        if (u is null || u.Role == Role.Admin) return NotFound();
        u.Approved = true; await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPut("users/{id:int}/reject")]
    public async Task<IActionResult> RejectUser(int id)
    {
        var u = await db.Users.FindAsync(id);
        if (u is null || u.Role == Role.Admin) return NotFound();
        u.Approved = false; u.Suspended = true; await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPut("users/{id:int}/suspend/{value:bool}")]
    public async Task<IActionResult> Suspend(int id, bool value)
    {
        var u = await db.Users.FindAsync(id);
        if (u is null || u.Role == Role.Admin) return NotFound();
        u.Suspended = value; await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("verifications")]
    public async Task<object> Verifications() => await db.VerificationRequests.Include(v => v.Supplier).OrderByDescending(v => v.CreatedAt)
        .Select(v => new { v.Id, v.Kind, status = v.Status.ToString(), v.CreatedAt, supplier = v.Supplier!.CompanyNameEn, supplierAr = v.Supplier!.CompanyNameAr, city = v.Supplier!.City, v.SupplierId, v.Note }).ToListAsync();

    [HttpPut("verifications/{id:int}")]
    public async Task<IActionResult> Decide(int id, [FromQuery] bool approve, [FromQuery] string? note)
    {
        var v = await db.VerificationRequests.Include(x => x.Supplier).ThenInclude(s => s!.Plan).FirstOrDefaultAsync(x => x.Id == id);
        if (v is null || v.Status != VerificationStatus.Pending) return NotFound();
        v.Status = approve ? VerificationStatus.Approved : VerificationStatus.Rejected; v.Note = note;
        if (approve)
        {
            if (v.Kind == "Verified") v.Supplier!.Verified = true;
            else if (v.Kind == "Audited") v.Supplier!.Audited = true;
            else if (v.Kind.StartsWith("Plan:"))
            {
                var parts = v.Kind.Substring(5).Split(':'); var code = parts[0]; var months = parts.Length > 1 && int.TryParse(parts[1], out var mm) ? mm : 1;
                var plan = (await Commerce.EnsurePlanRowAsync(db, code))!;
                v.Supplier!.PlanId = plan.Id; v.Supplier.PlanExpiresAt = DateTime.UtcNow.AddMonths(months);
                if (!await db.Settings.AnyAsync(x => x.Key == "supplier.paid." + v.SupplierId)) db.Settings.Add(new PlatformSetting { Key = "supplier.paid." + v.SupplierId, Value = DateTime.UtcNow.ToString("o") });
            }
        }
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("products")]
    public async Task<object> Products()
    {
        var rej = (await db.Settings.Where(x => x.Key.StartsWith("product.reject.")).ToListAsync()).ToDictionary(x => x.Key, x => x.Value);
        return (await db.Products.Include(p => p.Supplier).OrderBy(p => p.Approved).ThenByDescending(p => p.CreatedAt).ToListAsync())
            .Select(p => new { p.Id, p.TitleEn, p.TitleAr, supplier = p.Supplier!.CompanyNameEn, supplierAr = p.Supplier!.CompanyNameAr, p.Approved, p.Published, imageUrl = p.ImageUrl, rejectReason = rej.GetValueOrDefault("product.reject." + p.Id) });
    }

    public record RejectIn(string? Reason);
    [HttpPut("products/{id:int}/reject")]
    public async Task<IActionResult> RejectProduct(int id, RejectIn r)
    {
        var p = await db.Products.Include(x => x.Supplier).FirstOrDefaultAsync(x => x.Id == id); if (p is null) return NotFound();
        if (string.IsNullOrWhiteSpace(r.Reason)) return BadRequest(new { error = "اكتب سبب الرفض." });
        p.Approved = false;
        if (p.Supplier is not null) await ExtrasController.AddUserNotifAsync(db, p.Supplier.UserId, p.Supplier.CompanyNameAr, "تم رفض منتجك: " + p.TitleAr, "السبب: " + r.Reason!.Trim() + ". عدّل المنتج واحفظه لإعادة إرساله للمراجعة.", "/ar/supplier-dashboard");
        var k = "product.reject." + id; var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == k);
        if (s is null) db.Settings.Add(new PlatformSetting { Key = k, Value = r.Reason ?? "" }); else s.Value = r.Reason ?? "";
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPut("suppliers/{id:int}/reject")]
    public async Task<IActionResult> RejectSupplier(int id, RejectIn r)
    {
        var sp = await db.Suppliers.FindAsync(id); if (sp is null) return NotFound();
        sp.Verified = false;
        var k = "supplier.reject." + id; var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == k);
        if (s is null) db.Settings.Add(new PlatformSetting { Key = k, Value = r.Reason ?? "" }); else s.Value = r.Reason ?? "";
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPut("products/{id:int}/approve/{value:bool}")]
    public async Task<IActionResult> ApproveProduct(int id, bool value)
    {
        var p = await db.Products.FindAsync(id);
        if (p is null) return NotFound();
        p.Approved = value;
        var rk = await db.Settings.FirstOrDefaultAsync(x => x.Key == "product.reject." + id); if (rk is not null && value) db.Settings.Remove(rk);
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("orders")]
    public async Task<object> Orders() => await db.Orders.Include(o => o.Buyer).Include(o => o.Supplier).OrderByDescending(o => o.CreatedAt)
        .Select(o => new { o.Id, o.Number, status = o.Status.ToString(), o.Total, buyer = o.Buyer!.FullName, supplier = o.Supplier!.CompanyNameEn, o.CreatedAt, seenAt = db.Settings.Where(s => s.Key == "order.seen." + o.Id).Select(s => s.Value).FirstOrDefault(), info = db.OrderInfos.Where(x => x.OrderId == o.Id).Select(x => new { x.FullName, x.Phone, x.Email, x.Address, x.Lat, x.Lng, x.Note, x.Payment, x.Options }).FirstOrDefault() }).ToListAsync();

    [HttpPut("orders/{id:int}/status/{status}")]
    public async Task<IActionResult> SetOrderStatus(int id, string status)
    {
        var o = await db.Orders.FindAsync(id); if (o is null) return NotFound();
        if (!Enum.TryParse<OrderStatus>(status, true, out var st)) return BadRequest();
        o.Status = st; await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPut("rfqs/{id:int}/status/{status}")]
    public async Task<IActionResult> SetRfqStatus(int id, string status)
    {
        var r = await db.Rfqs.FindAsync(id); if (r is null) return NotFound();
        if (!Enum.TryParse<RfqStatus>(status, true, out var st)) return BadRequest();
        r.Status = st; await db.SaveChangesAsync(); return NoContent();
    }

    [HttpDelete("reviews/{id:int}")]
    public async Task<IActionResult> DeleteReview(int id)
    {
        var r = await db.Reviews.FindAsync(id); if (r is null) return NotFound();
        db.Reviews.Remove(r); await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("reviews")]
    public async Task<object> Reviews() => await db.Reviews.Include(r => r.Product).OrderBy(r => r.Status).ThenByDescending(r => r.CreatedAt)
        .Select(r => new { r.Id, r.ProductId, productEn = r.Product!.TitleEn, productAr = r.Product.TitleAr, r.AuthorName, r.Rating, r.Title, r.Body, status = r.Status.ToString(), r.CreatedAt }).ToListAsync();

    [HttpPut("reviews/{id:int}/{verb}")]
    public async Task<IActionResult> ModerateReview(int id, string verb)
    {
        var r = await db.Reviews.FindAsync(id); if (r is null) return NotFound();
        if (verb == "approve") r.Status = ReviewStatus.Approved; else if (verb == "reject") r.Status = ReviewStatus.Rejected; else return BadRequest();
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("disputes")]
    public async Task<object> Disputes() => await db.Disputes.Include(d => d.Order).ThenInclude(o => o!.Buyer).Include(d => d.Order).ThenInclude(o => o!.Supplier).OrderBy(d => d.Resolved).ThenByDescending(d => d.CreatedAt).Select(d => new { d.Id, order = d.Order!.Number, buyer = d.Order!.Buyer!.FullName, supplier = d.Order!.Supplier!.CompanyNameEn, supplierAr = d.Order!.Supplier!.CompanyNameAr, d.Reason, d.Resolved, d.CreatedAt }).ToListAsync();

    [HttpPut("disputes/{id:int}/resolve")]
    public async Task<IActionResult> Resolve(int id)
    {
        var d = await db.Disputes.Include(x => x.Order).FirstOrDefaultAsync(x => x.Id == id);
        if (d is null) return NotFound();
        d.Resolved = true; if (d.Order!.Status == OrderStatus.Disputed) d.Order.Status = OrderStatus.Paid;
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("rfqs")]
    public async Task<object> Rfqs()
    {
        var rows = await db.Rfqs.Include(r => r.Buyer).OrderByDescending(r => r.CreatedAt)
            .Select(r => new { r.Id, r.Title, r.Quantity, status = r.Status.ToString(), buyer = r.Buyer!.Company, r.Unit, r.CreatedAt }).ToListAsync();
        var keys = rows.Select(r => "rfq.contact." + r.Id).ToList();
        var cs = await db.Settings.Where(s => keys.Contains(s.Key)).ToDictionaryAsync(s => s.Key, s => s.Value);
        return rows.Select(r =>
        {
            string cn = "", cp = "", ce = "";
            if (cs.TryGetValue("rfq.contact." + r.Id, out var j))
            {
                try { using var d = System.Text.Json.JsonDocument.Parse(j); var el = d.RootElement; cn = el.GetProperty("name").GetString() ?? ""; cp = el.GetProperty("phone").GetString() ?? ""; ce = el.GetProperty("email").GetString() ?? ""; } catch { }
            }
            return new { r.Id, r.Title, r.Quantity, status = r.status, buyer = r.buyer, r.Unit, r.CreatedAt, contactName = cn, contactPhone = cp, contactEmail = ce };
        });
    }

    [HttpGet("rfqs/{id:int}/quotes")]
    public async Task<ActionResult<object>> RfqQuotes(int id)
    {
        var rfq = await db.Rfqs.Include(r => r.Buyer).FirstOrDefaultAsync(r => r.Id == id);
        if (rfq is null) return NotFound();
        var acc = await db.Settings.Where(s => s.Key == "rfq.accepted." + id).Select(s => s.Value).FirstOrDefaultAsync();
        var accId = int.TryParse(acc, out var ai) ? ai : 0;
        var quotes = await db.RfqQuotes.Include(q => q.Supplier).Where(q => q.RfqId == id)
            .Select(q => new { q.Id, q.UnitPrice, q.LeadTimeDays, q.Note, supplier = q.Supplier!.CompanyNameEn, supplierAr = q.Supplier!.CompanyNameAr, q.SupplierId, q.CreatedAt, accepted = q.Id == accId }).ToListAsync();
        return new { rfq = new { rfq.Id, rfq.Title, status = rfq.Status.ToString(), buyer = rfq.Buyer!.FullName, buyerCompany = rfq.Buyer!.Company, buyerEmail = rfq.Buyer!.Email }, quotes };
    }

    [HttpPut("rfqs/{id:int}/flag/{value:bool}")]
    public async Task<IActionResult> Flag(int id, bool value)
    {
        var r = await db.Rfqs.FindAsync(id);
        if (r is null) return NotFound();
        r.Status = value ? RfqStatus.Flagged : RfqStatus.Open; await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("payouts")]
    public async Task<object> Payouts() => await db.Payouts.Include(p => p.Supplier).OrderByDescending(p => p.Id).Select(p => new { p.Id, supplier = p.Supplier!.CompanyNameEn, supplierAr = p.Supplier!.CompanyNameAr, p.Amount, p.Currency, p.Status, p.DueAt }).ToListAsync();

    /// <summary>Latest plan payment proof of a supplier (plan, months, amount, reference, screenshot) for the admin review.</summary>
    [HttpGet("suppliers/{id:int}/payment")]
    public async Task<object> SupplierPayment(int id)
    {
        var req = await db.VerificationRequests.Where(v => v.SupplierId == id && v.Kind.StartsWith("Plan:")).OrderByDescending(v => v.Id).FirstOrDefaultAsync();
        if (req is null) return new { state = "none" };
        var j = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "plan.pay." + req.Id))?.Value;
        if (req.Kind.EndsWith(":0")) return new { state = req.Status == VerificationStatus.Approved ? "confirmed" : "submitted", requestId = req.Id, trial = true, detail = (object?)null };
        return new { state = req.Status == VerificationStatus.Approved ? "confirmed" : req.Status == VerificationStatus.Rejected ? "rejected" : j is null ? "none" : "submitted", requestId = req.Id, detail = j is null ? null : System.Text.Json.JsonSerializer.Deserialize<object>(j) };
    }
    /// <summary>Assign a plan manually (for example after a cash payment) or end it (days below 0 simulates an expired plan).</summary>
    [HttpPut("suppliers/{id:int}/plan")]
    public async Task<IActionResult> AssignPlan(int id, AssignPlanIn r)
    {
        var s = await db.Suppliers.FindAsync(id); var p = await Commerce.EnsurePlanRowAsync(db, r.Code); if (s is null || p is null) return NotFound();
        s.PlanId = p.Id; s.PlanExpiresAt = DateTime.UtcNow.AddDays(r.Days); await db.SaveChangesAsync(); return NoContent();
    }
    public record AssignPlanIn(string Code, int Days);
    [HttpPut("payment-info")]
    public async Task<IActionResult> SetPaymentInfo(PayInfoIn r)
    {
        var v = new string((r.Vodafone ?? "").Where(c => char.IsDigit(c) || c == '+' || c == ' ').ToArray()).Trim();
        if (v.Count(char.IsDigit) < 8) return BadRequest(new { error = "Enter a valid phone number." });
        var row = await db.Settings.FirstOrDefaultAsync(x => x.Key == "payment.vodafone");
        if (row is null) db.Settings.Add(new PlatformSetting { Key = "payment.vodafone", Value = v }); else row.Value = v;
        await db.SaveChangesAsync(); return NoContent();
    }
    public record PayInfoIn(string? Vodafone);
    [HttpGet("plans")]
    public async Task<object> PlansGet()
    {
        var cfg = await Commerce.PlansAsync(db); var saved = await db.Settings.AnyAsync(x => x.Key == "plans.cfg");
        var counts = await db.Suppliers.Where(s => s.PlanId != null).GroupBy(s => s.Plan!.Code).Select(g => new { code = g.Key, n = g.Count() }).ToListAsync();
        return new { plans = cfg, isDefault = !saved, suppliers = counts };
    }
    [HttpPut("plans")]
    public async Task<IActionResult> PlansPut(List<PlanCfg> plans)
    {
        plans = plans.Where(p => !string.IsNullOrWhiteSpace(p.Code)).ToList();
        foreach (var p in plans) { p.Code = new string(p.Code.ToLowerInvariant().Where(char.IsLetterOrDigit).ToArray()); if (p.Code.Length == 0) return BadRequest(new { error = "Plan code is required." }); if (p.MaxProducts < 1) p.MaxProducts = 1; }
        if (plans.Select(p => p.Code).Distinct().Count() != plans.Count) return BadRequest(new { error = "Plan codes must be unique." });
        if (!plans.Any(p => p.Code == "free")) return BadRequest(new { error = "The free plan cannot be removed." });
        var inUse = await db.Suppliers.Where(s => s.Plan != null).Select(s => s.Plan!.Code).Distinct().ToListAsync();
        var missing = inUse.Where(c => plans.All(p => p.Code != c)).ToList();
        if (missing.Count > 0) return Conflict(new { error = "A removed plan still has suppliers: " + string.Join(", ", missing) });
        await Commerce.SavePlansAsync(db, plans); return NoContent();
    }

    [HttpPut("payouts/{id:int}/status/{status}")]
    public async Task<IActionResult> SetPayout(int id, string status)
    {
        var p = await db.Payouts.FindAsync(id);
        if (p is null) return NotFound();
        if (status is not ("Scheduled" or "Held" or "Paid")) return BadRequest(new { error = "Invalid status." });
        p.Status = status; await db.SaveChangesAsync(); return NoContent();
    }

    // ---- unified inbox: every buyer-supplier chat and every contact/support message ----
    async Task<int> SeenC(int id) { var k = "admin.seen.c" + id; var v = await db.Settings.FirstOrDefaultAsync(x => x.Key == k); return v is not null && int.TryParse(v.Value, out var n) ? n : 0; }

    [HttpGet("inbox")]
    public async Task<object> Inbox()
    {
        var convs = await db.Conversations.Include(c => c.Buyer).Include(c => c.Supplier).Include(c => c.Messages).OrderByDescending(c => c.UpdatedAt).ToListAsync();
        var seen = await db.Settings.Where(x => x.Key.StartsWith("admin.seen.")).ToDictionaryAsync(x => x.Key, x => x.Value);
        int Seen(string k) => seen.TryGetValue(k, out var v) && int.TryParse(v, out var n) ? n : 0;
        var list = convs.Select(c => { var last = c.Messages.OrderByDescending(m => m.Id).FirstOrDefault(); return new { c.Id, buyer = c.Buyer?.FullName, buyerEmail = c.Buyer?.Email, supplier = c.Supplier?.CompanyNameEn, supplierAr = c.Supplier?.CompanyNameAr, last = last?.Body, lastAt = last?.SentAt ?? c.UpdatedAt, count = c.Messages.Count, unread = last is not null && last.Id > Seen("admin.seen.c" + c.Id) }; }).ToList();
        var cs = await db.ContactMessages.OrderByDescending(m => m.CreatedAt).ToListAsync();
        var cSeen = Seen("admin.seen.contacts");
        var contacts = cs.Select(m => new { m.Id, m.Name, m.Email, m.Subject, m.Message, m.CreatedAt, unread = m.Id > cSeen }).ToList();
        return new { conversations = list, contacts, unread = list.Count(x => x.unread) + contacts.Count(x => x.unread) };
    }

    public record AdminReply(string Body);
    /// <summary>Admin writes into any buyer/supplier thread; both sides see it and get the unread badge (last message is not theirs).</summary>
    [HttpPost("conversations/{id:int}/messages")]
    public async Task<ActionResult<object>> AdminSend(int id, AdminReply r)
    {
        if (string.IsNullOrWhiteSpace(r.Body) || r.Body.Length > 4000) return BadRequest(new { error = "Message body required (max 4000 chars)." });
        var c = await db.Conversations.FirstOrDefaultAsync(x => x.Id == id);
        if (c is null) return NotFound();
        var m = new Message { ConversationId = id, SenderUserId = User.UserId(), Body = r.Body.Trim() };
        db.Messages.Add(m); c.UpdatedAt = DateTime.UtcNow; await db.SaveChangesAsync();
        var k = "admin.seen.c" + id; var row = await db.Settings.FirstOrDefaultAsync(x => x.Key == k);
        if (row is null) db.Settings.Add(new PlatformSetting { Key = k, Value = m.Id.ToString() }); else row.Value = m.Id.ToString();
        await db.SaveChangesAsync();
        return new { m.Id, m.Body, m.SentAt };
    }

    [HttpGet("conversations/{id:int}")]
    public async Task<ActionResult<object>> AdminConversation(int id)
    {
        var c = await db.Conversations.Include(x => x.Messages).Include(x => x.Supplier).FirstOrDefaultAsync(x => x.Id == id);
        if (c is null) return NotFound();
        var max = c.Messages.Select(m => m.Id).DefaultIfEmpty(0).Max();
        var k = "admin.seen.c" + id; var row = await db.Settings.FirstOrDefaultAsync(x => x.Key == k);
        if (row is null) db.Settings.Add(new PlatformSetting { Key = k, Value = max.ToString() }); else row.Value = max.ToString();
        await db.SaveChangesAsync();
        return c.Messages.OrderBy(m => m.SentAt).Select(m => new { m.Id, m.Body, m.SentAt, mine = m.SenderUserId == c.Supplier!.UserId }).ToList();
    }

    [HttpPost("contact-messages/seen")]
    public async Task<IActionResult> ContactSeen()
    {
        var max = await db.ContactMessages.Select(m => (int?)m.Id).MaxAsync() ?? 0;
        var row = await db.Settings.FirstOrDefaultAsync(x => x.Key == "admin.seen.contacts");
        if (row is null) db.Settings.Add(new PlatformSetting { Key = "admin.seen.contacts", Value = max.ToString() }); else row.Value = max.ToString();
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("contact-messages")]
    public async Task<object> ContactMessages() => await db.ContactMessages.OrderByDescending(m => m.CreatedAt).ToListAsync();

    [HttpGet("settings")]
    public async Task<object> Settings() => await db.Settings.Where(x => !x.Key.StartsWith("carrier.")).ToListAsync();

    [HttpPut("settings")]
    public async Task<IActionResult> SaveSetting(SettingUpdate r)
    {
        if (r.Key.StartsWith("carrier.", StringComparison.OrdinalIgnoreCase)) return BadRequest(new { error = "Carrier credentials are managed in the Shipping section." });
        var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == r.Key);
        if (s is null) { db.Settings.Add(new PlatformSetting { Key = r.Key, Value = r.Value }); await db.SaveChangesAsync(); return NoContent(); }
        s.Value = r.Value; await db.SaveChangesAsync(); return NoContent();
    }

    // ---- v20g: admin CRUD (no schema change: suppliers/factories are Supplier rows; "pending" = not Verified / not Approved) ----
    public record SupplierIn(string Email, string? FullName, string? Password, string CompanyNameEn, string CompanyNameAr, string City, string? DescriptionEn, string? DescriptionAr, bool Verified, int YearsInBusiness, string? Phone, string? LogoUrl = null);
    [HttpPost("suppliers")]
    public async Task<ActionResult<object>> AddSupplier(SupplierIn r)
    {
        var email = r.Email.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(r.CompanyNameEn) && string.IsNullOrWhiteSpace(r.CompanyNameAr)) return BadRequest(new { error = "Email and a company name are required." });
        if (await db.Users.AnyAsync(u => u.Email == email)) return Conflict(new { error = "Email already registered." });
        var pw = string.IsNullOrWhiteSpace(r.Password) ? Guid.NewGuid().ToString("N")[..10] + "Aa1!" : r.Password!;
        var u = new User { Email = email, FullName = r.FullName ?? r.CompanyNameEn, Company = r.CompanyNameEn, Role = Role.Supplier, PasswordHash = PasswordHasher.Hash(pw) };
        db.Users.Add(u); await db.SaveChangesAsync();
        var s = new Supplier { UserId = u.Id, CompanyNameEn = r.CompanyNameEn, CompanyNameAr = string.IsNullOrWhiteSpace(r.CompanyNameAr) ? r.CompanyNameEn : r.CompanyNameAr, City = r.City ?? "", DescriptionEn = r.DescriptionEn ?? "", DescriptionAr = r.DescriptionAr ?? "", Verified = r.Verified, YearsInBusiness = r.YearsInBusiness };
        db.Suppliers.Add(s); await db.SaveChangesAsync();
        if (!string.IsNullOrWhiteSpace(r.Phone)) { db.Settings.Add(new PlatformSetting { Key = "user.phone." + u.Id, Value = r.Phone.Trim() }); await db.SaveChangesAsync(); }
        return new { s.Id, s.UserId, initialPassword = string.IsNullOrWhiteSpace(r.Password) ? pw : null };
    }
    [HttpPut("suppliers/{id:int}")]
    public async Task<IActionResult> EditSupplier(int id, SupplierIn r)
    {
        var s = await db.Suppliers.Include(x => x.User).FirstOrDefaultAsync(x => x.Id == id); if (s is null) return NotFound();
        s.CompanyNameEn = r.CompanyNameEn; s.CompanyNameAr = r.CompanyNameAr; s.City = r.City ?? ""; s.DescriptionEn = r.DescriptionEn ?? ""; s.DescriptionAr = r.DescriptionAr ?? ""; s.YearsInBusiness = r.YearsInBusiness; s.Verified = r.Verified;
        if (!string.IsNullOrWhiteSpace(r.Email))
        {
            var email = r.Email.Trim().ToLowerInvariant();
            if (await db.Users.AnyAsync(u => u.Email == email && u.Id != s.UserId)) return Conflict(new { error = "Email already registered." });
            if (s.User is not null) s.User.Email = email;
        }
        if (r.Phone is not null)
        {
            var pk = "user.phone." + s.UserId; var prow = await db.Settings.FirstOrDefaultAsync(x => x.Key == pk);
            if (string.IsNullOrWhiteSpace(r.Phone)) { if (prow is not null) db.Settings.Remove(prow); }
            else if (prow is null) db.Settings.Add(new PlatformSetting { Key = pk, Value = r.Phone.Trim() }); else prow.Value = r.Phone.Trim();
        }
        if (r.LogoUrl is not null)
        {
            var lk = "supplier.logo." + id; var lrow = await db.Settings.FirstOrDefaultAsync(x => x.Key == lk);
            if (lrow is null) db.Settings.Add(new PlatformSetting { Key = lk, Value = r.LogoUrl }); else lrow.Value = r.LogoUrl;
        }
        await db.SaveChangesAsync(); return NoContent();
    }
    [HttpPut("suppliers/{id:int}/verify/{value:bool}")]
    public async Task<IActionResult> VerifySupplier(int id, bool value, [FromQuery] bool force = false)
    {
        var s = await db.Suppliers.FindAsync(id); if (s is null) return NotFound();
        var trialReq = value && !s.Verified ? await db.VerificationRequests.Include(v => v.Supplier).Where(v => v.SupplierId == id && v.Kind.StartsWith("Plan:") && v.Kind.EndsWith(":0") && v.Status == VerificationStatus.Pending).FirstOrDefaultAsync() : null;
        if (value && !force && !s.Verified && trialReq is null && !await db.Settings.AnyAsync(x => x.Key == "supplier.paid." + id)) return Conflict(new { error = "payment_not_confirmed" });
        if (trialReq is not null)
        {
            var tcode = trialReq.Kind.Split(':')[1]; var tp = await Commerce.EnsurePlanRowAsync(db, tcode); var tc = (await Commerce.PlansAsync(db)).FirstOrDefault(p => p.Code == tp!.Code);
            s.PlanId = tp!.Id; s.PlanExpiresAt = DateTime.UtcNow.AddDays(tc?.Days > 0 ? tc.Days : 7); trialReq.Status = VerificationStatus.Approved;
            db.Settings.Add(new PlatformSetting { Key = "supplier.trial." + id, Value = DateTime.UtcNow.ToString("o") });
        }
        s.Verified = value;
        var rk = await db.Settings.FirstOrDefaultAsync(x => x.Key == "supplier.reject." + id); if (rk is not null && value) db.Settings.Remove(rk);
        await db.SaveChangesAsync(); return NoContent();
    }
    [HttpDelete("suppliers/{id:int}")]
    public async Task<IActionResult> DeleteSupplier(int id)
    {
        var s = await db.Suppliers.Include(x => x.User).FirstOrDefaultAsync(x => x.Id == id); if (s is null) return NotFound();
        try { db.Products.RemoveRange(db.Products.Where(p => p.SupplierId == id)); db.Suppliers.Remove(s); if (s.User is not null) db.Users.Remove(s.User); await db.SaveChangesAsync(); return NoContent(); }
        catch (DbUpdateException) { return Conflict(new { error = "Supplier has orders, chats or other records. Suspend it instead." }); }
    }
    [HttpDelete("users/{id:int}")]
    public async Task<IActionResult> DeleteBuyer(int id)
    {
        var u = await db.Users.FindAsync(id); if (u is null || u.Role != Role.Buyer) return NotFound();
        try { db.Users.Remove(u); await db.SaveChangesAsync(); return NoContent(); }
        catch (DbUpdateException) { return Conflict(new { error = "Buyer has orders or chats. Suspend instead." }); }
    }
    public record ProductIn(int SupplierId, int CategoryId, string TitleEn, string TitleAr, string? DescriptionEn, string? DescriptionAr, decimal PriceMin, decimal PriceMax, string? Currency, int Moq, string? MoqUnit, string? ImageUrl, bool Approved, bool Published, string? ProductType = null, string? Colors = null, string? Sizes = null, string? Packaging = null, string? CustomName = null, string? CustomValues = null, decimal? OldPrice = null, List<string>? Images = null);
    private static ProductUpsert Up(ProductIn r) => new(r.CategoryId, r.TitleEn, r.TitleAr, r.DescriptionEn, r.DescriptionAr, r.PriceMin, Math.Max(r.PriceMin, r.PriceMax), r.Moq, r.MoqUnit ?? "pcs", r.ImageUrl, r.Published, r.ProductType, r.Colors, r.Sizes, r.Packaging, r.CustomName, r.CustomValues, r.OldPrice, r.Images);
    [HttpGet("products/{id:int}")]
    public async Task<ActionResult<object>> ProductOne(int id)
    {
        var p = await db.Products.FindAsync(id); if (p is null) return NotFound();
        async Task<string?> S(string k) => (await db.Settings.FirstOrDefaultAsync(x => x.Key == k + p.Id))?.Value;
        var opts = await S("product.opts."); var oldp = await S("product.old."); var imgj = await S("product.imgs.");
        var images = imgj is null ? (p.ImageUrl.Length > 0 ? new List<string> { p.ImageUrl } : new List<string>()) : System.Text.Json.JsonSerializer.Deserialize<List<string>>(imgj)!;
        return new { supplierId = p.SupplierId, images, oldPrice = oldp is null ? (decimal?)null : decimal.Parse(oldp, System.Globalization.CultureInfo.InvariantCulture), options = opts is null ? null : System.Text.Json.JsonSerializer.Deserialize<object>(opts), titleAr = p.TitleAr, titleEn = p.TitleEn, descriptionAr = p.DescriptionAr, descriptionEn = p.DescriptionEn, priceMin = p.PriceMin, priceMax = p.PriceMax, moq = p.Moq, categoryId = p.CategoryId, imageUrl = p.ImageUrl, approved = p.Approved };
    }
    [HttpPost("products")]
    public async Task<ActionResult<object>> AddProduct(ProductIn r)
    {
        if (!await db.Suppliers.AnyAsync(x => x.Id == r.SupplierId)) return BadRequest(new { error = "A valid supplier is required." });
        r = r with { CategoryId = await SupplierController.ResolveCatAsync(db, r.CategoryId) };
        var p = new Product { SupplierId = r.SupplierId, CategoryId = r.CategoryId, TitleEn = r.TitleEn, TitleAr = string.IsNullOrWhiteSpace(r.TitleAr) ? r.TitleEn : r.TitleAr, DescriptionEn = r.DescriptionEn ?? "", DescriptionAr = r.DescriptionAr ?? "", PriceMin = r.PriceMin, PriceMax = Math.Max(r.PriceMin, r.PriceMax), Currency = r.Currency ?? "USD", Moq = r.Moq, MoqUnit = r.MoqUnit ?? "pcs", ImageUrl = r.ImageUrl ?? "", Approved = r.Approved, Published = r.Published };
        if (r.Images is { Count: > 0 }) p.ImageUrl = r.Images[0];
        db.Products.Add(p); await db.SaveChangesAsync(); await SupplierController.SaveOptsAsync(db, p.Id, Up(r)); return new { p.Id };
    }
    [HttpPut("products/{id:int}")]
    public async Task<IActionResult> EditProduct(int id, ProductIn r)
    {
        var p = await db.Products.FindAsync(id); if (p is null) return NotFound();
        r = r with { CategoryId = await SupplierController.ResolveCatAsync(db, r.CategoryId) };
        p.SupplierId = r.SupplierId; p.CategoryId = r.CategoryId; p.TitleEn = r.TitleEn; p.TitleAr = r.TitleAr; p.DescriptionEn = r.DescriptionEn ?? ""; p.DescriptionAr = r.DescriptionAr ?? ""; p.PriceMin = r.PriceMin; p.PriceMax = Math.Max(r.PriceMin, r.PriceMax); p.Currency = r.Currency ?? p.Currency; p.Moq = r.Moq; p.MoqUnit = r.MoqUnit ?? p.MoqUnit; if (!string.IsNullOrEmpty(r.ImageUrl)) p.ImageUrl = r.ImageUrl; p.Approved = r.Approved; p.Published = r.Published;
        if (r.Images is { Count: > 0 }) p.ImageUrl = r.Images[0];
        await db.SaveChangesAsync(); await SupplierController.SaveOptsAsync(db, p.Id, Up(r)); return NoContent();
    }
    [HttpDelete("products/{id:int}")]
    public async Task<IActionResult> DeleteProduct(int id)
    {
        var p = await db.Products.FindAsync(id); if (p is null) return NotFound();
        try { db.Products.Remove(p); await db.SaveChangesAsync(); return NoContent(); }
        catch (DbUpdateException) { return Conflict(new { error = "Product is in orders. Unpublish it instead." }); }
    }
    /// <summary>Image upload for products/suppliers. Stored under App_Data/uploads (survives redeploys), served by GET /api/uploads/{name}.</summary>
    [HttpPost("upload"), RequestSizeLimit(6_000_000)]
    public async Task<ActionResult<object>> Upload(IFormFile file)
    {
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (file.Length == 0 || file.Length > 5_000_000 || ext is not (".jpg" or ".jpeg" or ".png" or ".webp")) return BadRequest(new { error = "JPG, PNG or WebP up to 5 MB." });
        var dir = Path.Combine(AppContext.BaseDirectory, "App_Data", "uploads"); Directory.CreateDirectory(dir);
        var name = Guid.NewGuid().ToString("N") + ext;
        await using (var fs = System.IO.File.Create(Path.Combine(dir, name))) await file.CopyToAsync(fs);
        return new { url = "/api/uploads/" + name };
    }
    // ---- Categories (names, image, hide, delete). Image and hidden flag live in PlatformSettings, so no schema change. ----
    public record CatIn(string? NameAr, string? NameEn, string? ImageUrl);

    [HttpGet("categories")]
    public async Task<object> CategoriesList()
    {
        var st = await db.Settings.Where(x => x.Key.StartsWith("category.")).ToListAsync();
        var counts = await db.Products.GroupBy(p => p.CategoryId).Select(g => new { g.Key, n = g.Count() }).ToListAsync();
        var cats = await db.Categories.OrderBy(c => c.Id).ToListAsync();
        return cats.Select(c => new { c.Id, c.Slug, nameAr = c.NameAr, nameEn = c.NameEn, imageUrl = st.FirstOrDefault(x => x.Key == "category.img." + c.Id)?.Value ?? "", hidden = st.Any(x => x.Key == "category.hidden." + c.Id), products = counts.FirstOrDefault(x => x.Key == c.Id)?.n ?? 0 });
    }

    private async Task SetSetting(string key, string? value)
    {
        var row = await db.Settings.FirstOrDefaultAsync(x => x.Key == key);
        if (string.IsNullOrEmpty(value)) { if (row is not null) db.Settings.Remove(row); }
        else if (row is null) db.Settings.Add(new PlatformSetting { Key = key, Value = value }); else row.Value = value;
    }

    [HttpPost("categories")]
    public async Task<ActionResult<object>> CategoryCreate(CatIn r)
    {
        var ar = (r.NameAr ?? "").Trim(); var en = (r.NameEn ?? "").Trim();
        if (ar.Length == 0 && en.Length == 0) return BadRequest(new { error = "Enter the category name." });
        if (ar.Length == 0) ar = en; if (en.Length == 0) en = ar;
        var slug = System.Text.RegularExpressions.Regex.Replace(en.ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
        if (slug.Length == 0 || await db.Categories.AnyAsync(c => c.Slug == slug)) slug = "cat-" + (await db.Categories.MaxAsync(c => c.Id) + 1);
        var c = new Category { Slug = slug, NameAr = ar, NameEn = en };
        db.Categories.Add(c); await db.SaveChangesAsync();
        await SetSetting("category.img." + c.Id, r.ImageUrl); await db.SaveChangesAsync();
        return new { c.Id, c.Slug };
    }

    [HttpPut("categories/{id:int}")]
    public async Task<IActionResult> CategoryUpdate(int id, CatIn r)
    {
        var c = await db.Categories.FindAsync(id); if (c is null) return NotFound();
        if (!string.IsNullOrWhiteSpace(r.NameAr)) c.NameAr = r.NameAr.Trim();
        if (!string.IsNullOrWhiteSpace(r.NameEn)) c.NameEn = r.NameEn.Trim();
        await SetSetting("category.img." + id, r.ImageUrl ?? "");
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPut("categories/{id:int}/hidden/{value:bool}")]
    public async Task<IActionResult> CategoryHide(int id, bool value)
    {
        if (await db.Categories.FindAsync(id) is null) return NotFound();
        await SetSetting("category.hidden." + id, value ? "1" : null); await db.SaveChangesAsync(); return NoContent();
    }

    [HttpDelete("categories/{id:int}")]
    public async Task<IActionResult> CategoryDelete(int id, [FromQuery] int? moveTo = null)
    {
        var c = await db.Categories.FindAsync(id); if (c is null) return NotFound();
        var n = await db.Products.CountAsync(p => p.CategoryId == id) + await db.Rfqs.CountAsync(x => x.CategoryId == id);
        if (n > 0)
        {
            if (moveTo is null || moveTo == id || await db.Categories.FindAsync(moveTo) is null) return Conflict(new { error = "category_has_products", products = n });
            foreach (var p in await db.Products.Where(p => p.CategoryId == id).ToListAsync()) p.CategoryId = moveTo.Value;
            foreach (var q in await db.Rfqs.Where(x => x.CategoryId == id).ToListAsync()) q.CategoryId = moveTo.Value;
        }
        db.Categories.Remove(c);
        await SetSetting("category.img." + id, null); await SetSetting("category.hidden." + id, null);
        await db.SaveChangesAsync(); return NoContent();
    }

    /// <summary>Counts for the sidebar badges.</summary>
    [HttpGet("pending")]
    public async Task<object> PendingCounts() => new
    {
        suppliers = await db.Suppliers.CountAsync(s => !s.Verified && !db.Settings.Any(x => x.Key == "supplier.reject." + s.Id)),
        products = await db.Products.CountAsync(p => !p.Approved && !db.Settings.Any(x => x.Key == "product.reject." + p.Id)),
        verifications = await db.VerificationRequests.CountAsync(v => v.Status == VerificationStatus.Pending),
        orders = await db.Orders.CountAsync(o => o.Status == OrderStatus.Pending),
    };
}
