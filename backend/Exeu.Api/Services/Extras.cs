using System.Text.Json;
using Exeu.Api.Data;
using Exeu.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace Exeu.Api.Services;

/// <summary>
/// Coupons, support tickets, staff permissions and home-page content.
/// Everything here is stored as JSON in the PlatformSetting key/value table, so no database schema change is needed
/// (safe to deploy over an existing database). Keys: coupons.list, coupon.use.*, ticket.*, ticket.seq, staff.perms.*, home.banners, home.ticker.
/// </summary>
public static class Txt
{
    /// <summary>True when the caller asked for English (X-Lang: en). Arabic is the default.</summary>
    public static bool En(Microsoft.AspNetCore.Http.HttpRequest req) =>
        string.Equals(req.Headers["X-Lang"].FirstOrDefault(), "en", StringComparison.OrdinalIgnoreCase);
    public static string Pick(Microsoft.AspNetCore.Http.HttpRequest req, string ar, string en) => En(req) ? en : ar;
}

public static class Extras
{
    public static readonly JsonSerializerOptions J = new(JsonSerializerDefaults.Web);

    // ---------------- generic setting helpers ----------------
    public static async Task<T> GetAsync<T>(AppDb db, string key, T fallback)
    {
        var s = await db.Settings.AsNoTracking().FirstOrDefaultAsync(x => x.Key == key);
        if (s is null || string.IsNullOrWhiteSpace(s.Value)) return fallback;
        try { return JsonSerializer.Deserialize<T>(s.Value, J) ?? fallback; } catch { return fallback; }
    }
    public static async Task SetAsync(AppDb db, string key, object value)
    {
        var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == key);
        var json = JsonSerializer.Serialize(value, J);
        if (s is null) db.Settings.Add(new PlatformSetting { Key = key, Value = json }); else s.Value = json;
        await db.SaveChangesAsync();
    }

    // ---------------- coupons ----------------
    /// <summary>type: "percent" (value = 1..100) or "fixed" (value = EGP). target: "all" or "email" (only that account).</summary>
    public class Coupon
    {
        public int Id { get; set; }
        public string Code { get; set; } = "";
        public string Type { get; set; } = "percent";
        public decimal Value { get; set; }
        public string Target { get; set; } = "all";
        public string Email { get; set; } = "";
        public decimal MinOrder { get; set; }
        public int MaxUses { get; set; }      // 0 = unlimited
        public int PerUser { get; set; } = 1; // 0 = unlimited
        public int Used { get; set; }
        public string? Expires { get; set; }  // yyyy-MM-dd, null = never
        public bool Active { get; set; } = true;
        public string Note { get; set; } = "";
    }
    public static Task<List<Coupon>> CouponsAsync(AppDb db) => GetAsync(db, "coupons.list", new List<Coupon>());

    /// <summary>Checks a code for this buyer and subtotal. Returns the coupon and discount, or an error message (in the caller's language, shown to the buyer).</summary>
    public static async Task<(Coupon? c, decimal discount, string? error)> CheckAsync(AppDb db, string? code, int userId, string? email, decimal subtotal, bool en = false)
    {
        code = (code ?? "").Trim().ToUpperInvariant();
        if (code == "") return (null, 0, en ? "Enter the discount code." : "اكتب كود الخصم.");
        var c = (await CouponsAsync(db)).FirstOrDefault(x => x.Code == code);
        if (c is null || !c.Active) return (null, 0, en ? "Invalid discount code." : "كود الخصم غير صحيح.");
        if (c.Expires is not null && DateTime.TryParse(c.Expires, out var ex) && DateTime.UtcNow.Date > ex.Date) return (null, 0, en ? "This code has expired." : "انتهت صلاحية الكود.");
        if (c.MaxUses > 0 && c.Used >= c.MaxUses) return (null, 0, en ? "This code has been fully used." : "تم استخدام الكود بالكامل.");
        if (c.Target == "email")
        {
            var me = (await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId))?.Email ?? email ?? "";
            if (!string.Equals(me.Trim(), c.Email.Trim(), StringComparison.OrdinalIgnoreCase)) return (null, 0, en ? "This code is not available for your account." : "هذا الكود غير متاح لحسابك.");
        }
        if (c.PerUser > 0)
        {
            var used = await db.Settings.AsNoTracking().FirstOrDefaultAsync(x => x.Key == $"coupon.use.{c.Id}.{userId}");
            if (used is not null && int.TryParse(used.Value, out var n) && n >= c.PerUser) return (null, 0, en ? "You have already used this code." : "استخدمت هذا الكود من قبل.");
        }
        if (subtotal < c.MinOrder) return (null, 0, en ? $"A minimum order of EGP {c.MinOrder:0} is required to use this code." : $"الحد الأدنى للطلب لاستخدام الكود {c.MinOrder:0} ج.م.");
        var d = c.Type == "percent" ? Math.Round(subtotal * Math.Min(100, c.Value) / 100m, 2) : c.Value;
        d = Math.Min(d, subtotal);
        return (c, d, null);
    }

    /// <summary>Applies a coupon to freshly built (unsaved) orders: lowers each order's Total by its share of the discount and records usage. Returns an error text or null.</summary>
    public static async Task<string?> ApplyCouponAsync(AppDb db, string? code, int userId, string? email, List<Order> orders, bool en = false)
    {
        if (string.IsNullOrWhiteSpace(code)) return null;
        var subtotal = orders.Sum(o => o.Total);
        var (c, discount, err) = await CheckAsync(db, code, userId, email, subtotal, en);
        if (c is null) return err;
        decimal left = discount;
        for (int i = 0; i < orders.Count; i++)
        {
            var share = i == orders.Count - 1 ? left : Math.Round(discount * orders[i].Total / subtotal, 2);
            share = Math.Min(share, orders[i].Total); orders[i].Total -= share; left -= share;
        }
        var list = await CouponsAsync(db); var cur = list.First(x => x.Id == c.Id); cur.Used++; await SetAsync(db, "coupons.list", list);
        var k = $"coupon.use.{c.Id}.{userId}"; var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == k);
        if (s is null) db.Settings.Add(new PlatformSetting { Key = k, Value = "1" }); else s.Value = (int.TryParse(s.Value, out var n) ? n + 1 : 1).ToString();
        await db.SaveChangesAsync();
        return null;
    }

    // ---------------- staff permissions ----------------
    /// <summary>Permission areas, in the order shown in the dashboard. Key = tab id.</summary>
    public static readonly string[] Areas = { "suppliers", "products", "categories", "buyers", "orders", "shipping", "rfqs", "reviews", "messages", "tickets", "coupons", "banners", "notifications", "payments", "subs", "marketing", "reports", "settings", "staff" };
    public class StaffPerm { public string Title { get; set; } = ""; public List<string> Perms { get; set; } = new(); public bool ReadOnly { get; set; } }
    /// <summary>Only the owner admin (an Admin account without a staff record) may change passwords. Everyone else gets their password set by the owner.</summary>
    public static async Task<bool> IsOwnerAsync(AppDb db, int userId) { var u = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == userId); return u is not null && u.Role == Role.Admin && await PermOf(db, userId) is null; }
    public static async Task<StaffPerm?> PermOf(AppDb db, int userId) { var s = await db.Settings.AsNoTracking().FirstOrDefaultAsync(x => x.Key == "staff.perms." + userId); if (s is null) return null; try { return JsonSerializer.Deserialize<StaffPerm>(s.Value, J); } catch { return new StaffPerm(); } }

    /// <summary>Which permission area an /api/admin/... path belongs to. null = open to every admin user.</summary>
    public static string? AreaOf(string path)
    {
        var seg = path.Trim('/').Split('/'); if (seg.Length < 3) return null; var a = seg[2].ToLowerInvariant();
        return a switch
        {
            "suppliers" or "verifications" or "pending" => "suppliers",
            "products" => "products",
            "categories" => "categories",
            "buyers" or "users" => "buyers",
            "orders" or "disputes" => "orders",
            "shipping" or "carriers" or "shipments" => "shipping",
            "rfqs" => "rfqs",
            "reviews" => "reviews",
            "inbox" or "conversations" or "contact-messages" => "messages",
            "tickets" => "tickets",
            "coupons" => "coupons",
            "notifications" or "notify-users" => "notifications",
            "banners" or "home-ticker" or "hero" => "banners",
            "payouts" => "payments",
            "plans" or "payment-info" => "subs",
            "settings" => "settings",
            "staff" => "staff",
            _ => null,
        };
    }

    // ---------------- support tickets ----------------
    public class Ticket
    {
        public int Id { get; set; } public string Type { get; set; } = "inquiry"; // complaint | inquiry
        public string Name { get; set; } = ""; public string Email { get; set; } = ""; public string Phone { get; set; } = "";
        public string OrderNo { get; set; } = ""; public string Subject { get; set; } = ""; public string Message { get; set; } = "";
        public string Status { get; set; } = "new"; // new | progress | resolved | closed
        public string Reply { get; set; } = ""; public DateTime CreatedAt { get; set; } = DateTime.UtcNow; public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
    public static async Task<List<Ticket>> TicketsAsync(AppDb db)
    {
        var rows = await db.Settings.AsNoTracking().Where(x => x.Key.StartsWith("ticket.") && x.Key != "ticket.seq").ToListAsync();
        var l = new List<Ticket>(); foreach (var r in rows) { try { var t = JsonSerializer.Deserialize<Ticket>(r.Value, J); if (t is not null) l.Add(t); } catch { } }
        return l.OrderByDescending(t => t.CreatedAt).ToList();
    }

    // ---------------- home page content ----------------
    public class Banner { public int Id { get; set; } public string ImageUrl { get; set; } = ""; public string TitleAr { get; set; } = ""; public string TitleEn { get; set; } = ""; public string SubAr { get; set; } = ""; public string SubEn { get; set; } = ""; public string ButtonAr { get; set; } = ""; public string ButtonEn { get; set; } = ""; public string Link { get; set; } = ""; public bool Active { get; set; } = true; }
    public class Hero { public string Mode { get; set; } = "video"; public string VideoUrl { get; set; } = ""; public string ImageUrl { get; set; } = ""; public string PosterUrl { get; set; } = ""; }
    public class Ticker { public List<string> Ar { get; set; } = new(); public List<string> En { get; set; } = new(); }
}
