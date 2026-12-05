using Exeu.Api.Data;
using Exeu.Api.Domain;
using Exeu.Api.Dtos;
using Exeu.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Exeu.Api.Controllers;

[ApiController, Authorize(Roles = "Supplier"), Route("api/supplier")]
public class SupplierController(AppDb db, Mailer mail) : ControllerBase, Microsoft.AspNetCore.Mvc.Filters.IAsyncActionFilter
{
    [NonAction] public async Task OnActionExecutionAsync(Microsoft.AspNetCore.Mvc.Filters.ActionExecutingContext ctx, Microsoft.AspNetCore.Mvc.Filters.ActionExecutionDelegate next)
    {
        var name = ctx.ActionDescriptor.RouteValues.TryGetValue("action", out var a) ? a : "";
        if (name is not ("Onboarding" or "PayPlan" or "Upload"))
        {
            var me = await db.Suppliers.Include(x => x.Plan).FirstOrDefaultAsync(x => x.UserId == User.UserId());
            if (me is not null && me.Verified && me.PlanExpiresAt is { } exp && exp < DateTime.UtcNow && me.Plan?.Code != "free")
            {
                ctx.Result = new ObjectResult(new { error = "plan_expired" }) { StatusCode = 403 };
                return;
            }
            if (me is not null && !me.Verified)
            {
                var rejected = await db.Settings.AnyAsync(x => x.Key == "supplier.reject." + me.Id);
                ctx.Result = new ObjectResult(new { error = rejected ? "supplier_rejected" : "supplier_pending" }) { StatusCode = 403 };
                return;
            }
        }
        await next();
    }

    private async Task<Supplier> Me() => await db.Suppliers.Include(s => s.Plan).FirstAsync(s => s.UserId == User.UserId());

    [HttpGet("dashboard")]
    public async Task<object> Dashboard()
    {
        var me = await Me();
        var orders = await db.Orders.Include(o => o.Buyer).Include(o => o.Items).ThenInclude(i => i.Product).Where(o => o.SupplierId == me.Id).ToListAsync();
        var since = DateTime.UtcNow.AddDays(-84);
        var weekly = Enumerable.Range(0, 12).Select(w => orders.Where(o => o.CreatedAt >= since.AddDays(w * 7) && o.CreatedAt < since.AddDays(w * 7 + 7)).Sum(o => o.Total)).ToList();
        return new
        {
            company = me.CompanyNameEn, companyAr = me.CompanyNameAr,
            inquiries = await db.Conversations.CountAsync(c => c.SupplierId == me.Id),
            newRfqs = await db.Rfqs.CountAsync(r => r.Status == RfqStatus.Open),
            orders = orders.Count, revenue = orders.Where(o => o.Status != OrderStatus.Cancelled).Sum(o => o.Total), weeklyRevenue = weekly,
            recent = orders.OrderByDescending(o => o.CreatedAt).Take(5).Select(o => new { o.Number, status = o.Status.ToString(), o.Total, buyer = o.Buyer?.Company, buyerCountry = o.Buyer?.Country, productEn = o.Items.FirstOrDefault()?.Product?.TitleEn, productAr = o.Items.FirstOrDefault()?.Product?.TitleAr }),
        };
    }

    [HttpGet("onboarding")]
    public async Task<object> Onboarding()
    {
        var me = await Me();
        var rej = await db.Settings.FirstOrDefaultAsync(x => x.Key == "supplier.reject." + me.Id);
        return new
        {
            company = me.CompanyNameEn, companyAr = me.CompanyNameAr, city = me.City, hasDescription = !string.IsNullOrWhiteSpace(me.DescriptionEn) || !string.IsNullOrWhiteSpace(me.DescriptionAr),
            products = await db.Products.CountAsync(p => p.SupplierId == me.Id && p.Published), approvedProducts = await db.Products.CountAsync(p => p.SupplierId == me.Id && p.Approved && p.Published),
            status = me.Verified ? (me.PlanExpiresAt is { } ex && ex < DateTime.UtcNow && me.Plan?.Code != "free" ? "Expired" : "Approved") : rej is not null ? "Rejected" : "Pending", rejectReason = rej?.Value ?? "", plan = me.Plan?.Code ?? "free",
            pay = await PayState(me.Id)
        };
    }

    /// <summary>none = no proof sent yet, submitted = waiting for admin, confirmed = receipt confirmed, rejected = admin did not accept the proof.</summary>
    private async Task<object> PayState(int supplierId)
    {
        var paid = await db.Settings.AnyAsync(x => x.Key == "supplier.paid." + supplierId);
        var req = await db.VerificationRequests.Where(v => v.SupplierId == supplierId && v.Kind.StartsWith("Plan:")).OrderByDescending(v => v.Id).FirstOrDefaultAsync();
        var state = req is null ? (paid ? "confirmed" : "none") : req.Status == VerificationStatus.Approved ? "confirmed" : req.Status == VerificationStatus.Rejected ? "rejected" : (await db.Settings.AnyAsync(x => x.Key == "plan.pay." + req.Id) || req.Kind.EndsWith(":0") ? "submitted" : "none");
        return new { state, code = req?.Kind.Split(':').ElementAtOrDefault(1), months = req?.Kind.Split(':').ElementAtOrDefault(2), note = req?.Status == VerificationStatus.Rejected ? req.Note : null };
    }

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

    [HttpGet("products")]
    public async Task<object> Products()
    {
        var me = await Me();
        var list = await db.Products.Include(p => p.Supplier).Where(p => p.SupplierId == me.Id && p.Published).ToListAsync();
        var rej = (await db.Settings.Where(x => x.Key.StartsWith("product.reject.")).ToListAsync()).ToDictionary(x => x.Key, x => x.Value);
        // rejected first, then in review, then active (newest first), so a rejected product is never pushed below the visible rows
        return list.OrderBy(p => p.Approved ? 2 : rej.ContainsKey("product.reject." + p.Id) ? 0 : 1).ThenByDescending(p => p.Id).Select(p =>
        {
            var d = System.Text.Json.JsonSerializer.SerializeToElement(CatalogController.Map(p));
            var o = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, object?>>(d.GetRawText())!.ToDictionary(k => char.ToLowerInvariant(k.Key[0]) + k.Key[1..], k => k.Value);
            rej.TryGetValue("product.reject." + p.Id, out var why);
            o["status"] = p.Approved ? "Active" : why is not null ? "Rejected" : "Pending"; o["rejectReason"] = why ?? ""; o["approved"] = p.Approved;
            return o;
        });
    }

    [HttpGet("products/{id:int}")]
    public async Task<ActionResult<object>> ProductOne(int id)
    {
        var me = await Me();
        var p = await db.Products.FirstOrDefaultAsync(x => x.Id == id && x.SupplierId == me.Id);
        if (p is null) return NotFound();
        var why = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "product.reject." + p.Id))?.Value ?? "";
        var opts = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "product.opts." + p.Id))?.Value;
        var oldp = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "product.old." + p.Id))?.Value;
        var imgj = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "product.imgs." + p.Id))?.Value;
        var images = imgj is null ? (p.ImageUrl.Length > 0 ? new List<string> { p.ImageUrl } : new List<string>()) : System.Text.Json.JsonSerializer.Deserialize<List<string>>(imgj)!;
        return new { images, oldPrice = oldp is null ? (decimal?)null : decimal.Parse(oldp, System.Globalization.CultureInfo.InvariantCulture), options = opts is null ? null : System.Text.Json.JsonSerializer.Deserialize<object>(opts), rejectReason = why, titleAr = p.TitleAr, titleEn = p.TitleEn, descriptionAr = p.DescriptionAr, descriptionEn = p.DescriptionEn, priceMin = p.PriceMin, priceMax = p.PriceMax, moq = p.Moq, categoryId = p.CategoryId, imageUrl = p.ImageUrl, approved = p.Approved };
    }

    [HttpPost("products")]
    public async Task<ActionResult<object>> Create(ProductUpsert r)
    {
        var me = await Me();
        var count = await db.Products.CountAsync(p => p.SupplierId == me.Id);
        if (me.Plan is not null && count >= me.Plan.MaxProducts) return BadRequest(new { error = "Product limit of your plan reached." });
        var p = new Product { SupplierId = me.Id, Approved = true }; // auto-publish: no admin review
        r = r with { CategoryId = await ResolveCatAsync(db, r.CategoryId) }; Apply(p, r); db.Products.Add(p); await db.SaveChangesAsync(); await SaveOptsAsync(db, p.Id, r);
        return new { p.Id, p.Approved };
    }

    [HttpPut("products/{id:int}")]
    public async Task<IActionResult> Update(int id, ProductUpsert r)
    {
        var me = await Me();
        var p = await db.Products.FirstOrDefaultAsync(x => x.Id == id && x.SupplierId == me.Id);
        if (p is null) return NotFound();
        r = r with { CategoryId = await ResolveCatAsync(db, r.CategoryId) }; Apply(p, r); // edits stay published (auto-publish, no admin re-review)
        var rk = await db.Settings.FirstOrDefaultAsync(x => x.Key == "product.reject." + p.Id); if (rk is not null) db.Settings.Remove(rk);
        await db.SaveChangesAsync(); await SaveOptsAsync(db, p.Id, r); return NoContent();
    }

    [HttpDelete("products/{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var me = await Me();
        var p = await db.Products.FirstOrDefaultAsync(x => x.Id == id && x.SupplierId == me.Id);
        if (p is null) return NotFound();
        p.Published = false; await db.SaveChangesAsync(); return NoContent(); // soft delete keeps order history intact
    }

    private static List<string> Split(string? v) => (v ?? "").Split(new[] { ',', '،', '\n', ';' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).Distinct().Take(12).ToList();

    /// <summary>Variant attributes are stored only for a "variable" product. Simple products have none.</summary>
    /// <summary>Category is optional. 0 or an unknown id maps to a neutral "Other" category, created on first use (no schema change).</summary>
    public static async Task<int> ResolveCatAsync(AppDb db, int id)
    {
        if (id > 0 && await db.Categories.AnyAsync(c => c.Id == id)) return id;
        var o = await db.Categories.FirstOrDefaultAsync(c => c.Slug == "other");
        if (o is null) { o = new Category { Slug = "other", NameEn = "Other", NameAr = "أخرى" }; db.Categories.Add(o); await db.SaveChangesAsync(); }
        return o.Id;
    }

    public static async Task SaveOptsAsync(AppDb db, int id, ProductUpsert r)
    {
        var imgs = (r.Images ?? new List<string>()).Where(u => u.StartsWith("/api/uploads/") || u.StartsWith("/img/")).Distinct().Take(8).ToList();
        var irow = await db.Settings.FirstOrDefaultAsync(x => x.Key == "product.imgs." + id);
        if (imgs.Count > 1) { var ij = System.Text.Json.JsonSerializer.Serialize(imgs); if (irow is null) db.Settings.Add(new PlatformSetting { Key = "product.imgs." + id, Value = ij }); else irow.Value = ij; }
        else if (irow is not null) db.Settings.Remove(irow);
        var okey = "product.old." + id;
        var orow = await db.Settings.FirstOrDefaultAsync(x => x.Key == okey);
        if (r.OldPrice is > 0 && r.OldPrice > r.PriceMax) { var ov = r.OldPrice.Value.ToString(System.Globalization.CultureInfo.InvariantCulture); if (orow is null) db.Settings.Add(new PlatformSetting { Key = okey, Value = ov }); else orow.Value = ov; }
        else if (orow is not null) db.Settings.Remove(orow);
        var key = "product.opts." + id;
        var row = await db.Settings.FirstOrDefaultAsync(x => x.Key == key);
        var attrs = new List<object>();
        void Add(string type, string ar, string en, string? values) { var v = Split(values); if (v.Count > 0) attrs.Add(new { type, nameAr = ar, nameEn = en, values = v }); }
        if (r.ProductType == "variable")
        {
            Add("colors", "اللون", "Color", r.Colors); Add("sizes", "المقاس", "Size", r.Sizes); Add("packaging", "التغليف", "Packing", r.Packaging);
            var cn = (r.CustomName ?? "").Trim(); if (cn.Length > 0) Add("custom", cn, cn, r.CustomValues);
        }
        if (attrs.Count == 0) { if (row is not null) db.Settings.Remove(row); }
        else { var json = System.Text.Json.JsonSerializer.Serialize(new { attrs }); if (row is null) db.Settings.Add(new PlatformSetting { Key = key, Value = json }); else row.Value = json; }
        await db.SaveChangesAsync();
    }

    private static void Apply(Product p, ProductUpsert r)
    {
        p.CategoryId = r.CategoryId; p.TitleEn = r.TitleEn; p.TitleAr = r.TitleAr; p.DescriptionEn = r.DescriptionEn ?? ""; p.DescriptionAr = r.DescriptionAr ?? "";
        p.PriceMin = r.PriceMin; p.PriceMax = r.PriceMax; p.Moq = r.Moq; p.MoqUnit = r.MoqUnit; p.ImageUrl = (r.Images?.FirstOrDefault() is { Length: > 0 } first1 ? first1 : r.ImageUrl) ?? ""; p.Published = r.Published;
    }

    [HttpGet("orders")]
    public async Task<object> Orders()
    {
        var me = await Me();
        // Supplier "seen" flag: stamp first view of each of his orders so the admin can tell he received it.
        var ids = await db.Orders.Where(o => o.SupplierId == me.Id).Select(o => o.Id).ToListAsync();
        var seenKeys = ids.Select(i => "order.seen." + i).ToList();
        var existing = await db.Settings.Where(s => seenKeys.Contains(s.Key)).Select(s => s.Key).ToListAsync();
        var now = DateTime.UtcNow.ToString("o");
        foreach (var i in ids) if (!existing.Contains("order.seen." + i)) db.Settings.Add(new PlatformSetting { Key = "order.seen." + i, Value = now });
        if (ids.Count != existing.Count) await db.SaveChangesAsync();
        return await db.Orders.Include(o => o.Buyer).Where(o => o.SupplierId == me.Id).OrderByDescending(o => o.CreatedAt)
            .Select(o => new { o.Id, o.Number, status = o.Status.ToString(), o.Total, o.CreatedAt, buyer = o.Buyer!.FullName, o.TrackingNumber, o.TrackingStage, info = db.OrderInfos.Where(x => x.OrderId == o.Id).Select(x => new { x.FullName, x.Phone, x.Email, x.Address, x.Lat, x.Lng, x.Note, x.Payment, x.Options }).FirstOrDefault() }).ToListAsync();
    }

    [HttpPut("orders/{id:int}/status")]
    public async Task<IActionResult> SetStatus(int id, StatusUpdate r)
    {
        var me = await Me();
        var o = await db.Orders.FirstOrDefaultAsync(x => x.Id == id && x.SupplierId == me.Id);
        if (o is null) return NotFound();
        if (!Enum.TryParse<OrderStatus>(r.Status, true, out var s) || s is OrderStatus.Disputed or OrderStatus.Pending) return BadRequest(new { error = "Invalid status." });
        o.Status = s; o.TrackingNumber = r.TrackingNumber ?? o.TrackingNumber; o.TrackingStage = r.TrackingStage ?? o.TrackingStage;
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("rfqs")]
    public async Task<object> RfqInbox() { var me = await Me(); return await db.Rfqs.Include(r => r.Buyer).Where(r => (r.Status == RfqStatus.Open || r.Status == RfqStatus.Quoted || (r.Status == RfqStatus.Closed && db.RfqQuotes.Any(q => q.RfqId == r.Id && q.SupplierId == me.Id))) && !db.Settings.Any(s => s.Key == "rfq.hidden." + me.Id + "." + r.Id))
        .OrderByDescending(r => r.CreatedAt).Select(r => new { r.Id, r.Title, r.Quantity, r.Unit, r.Details, r.DestinationCountry, r.CreatedAt, r.Status, buyer = r.Buyer!.Company, quoted = db.RfqQuotes.Any(q => q.RfqId == r.Id && q.SupplierId == me.Id),
            declined = db.Settings.Any(s => s.Key == "rfq.declined." + me.Id + "." + r.Id),
            myQuote = db.RfqQuotes.Where(q => q.RfqId == r.Id && q.SupplierId == me.Id).OrderByDescending(q => q.Id).Select(q => new { q.UnitPrice, q.LeadTimeDays, q.Note }).FirstOrDefault(),
            accepted = db.Settings.Any(s => s.Key == "rfq.accepted." + r.Id && db.RfqQuotes.Where(q => q.RfqId == r.Id && q.SupplierId == me.Id).Select(q => q.Id.ToString()).Contains(s.Value)) }).ToListAsync(); }

    [HttpPut("rfqs/{id:int}/decline")]
    public async Task<IActionResult> DeclineRfq(int id)
    {
        var me = await Me();
        if (!await db.Rfqs.AnyAsync(r => r.Id == id)) return NotFound();
        var key = $"rfq.declined.{me.Id}.{id}";
        if (!await db.Settings.AnyAsync(x => x.Key == key)) { db.Settings.Add(new PlatformSetting { Key = key, Value = "1" }); await db.SaveChangesAsync(); }
        return NoContent();
    }

    [HttpPut("rfqs/{id:int}/hide")]
    public async Task<IActionResult> HideRfq(int id)
    {
        var me = await Me();
        var key = $"rfq.hidden.{me.Id}.{id}";
        if (!await db.Settings.AnyAsync(x => x.Key == key)) { db.Settings.Add(new PlatformSetting { Key = key, Value = "1" }); await db.SaveChangesAsync(); }
        return NoContent();
    }

    [HttpPost("rfqs/{id:int}/quotes")]
    public async Task<IActionResult> Quote(int id, QuoteCreate r)
    {
        var me = await Me();
        var rfq = await db.Rfqs.FindAsync(id);
        if (rfq is null || rfq.Status is RfqStatus.Closed or RfqStatus.Flagged) return NotFound();
        if (r.UnitPrice <= 0) return BadRequest(new { error = "Price must be positive." });
        db.RfqQuotes.Add(new RfqQuote { RfqId = id, SupplierId = me.Id, UnitPrice = r.UnitPrice, LeadTimeDays = r.LeadTimeDays, Note = r.Note ?? "" });
        rfq.Status = RfqStatus.Quoted; await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("conversations")]
    public async Task<object> Conversations()
    {
        var me = await Me();
        return await db.Conversations.Include(c => c.Buyer).Where(c => c.SupplierId == me.Id).OrderByDescending(c => c.UpdatedAt)
            .Select(c => new { c.Id, buyer = c.Buyer!.FullName, c.UpdatedAt, last = c.Messages.OrderByDescending(m => m.SentAt).Select(m => m.Body).FirstOrDefault() }).ToListAsync();
    }

    [HttpGet("conversations/{id:int}")]
    public async Task<ActionResult<object>> Conversation(int id)
    {
        var me = await Me();
        var c = await db.Conversations.Include(x => x.Messages).FirstOrDefaultAsync(x => x.Id == id && x.SupplierId == me.Id);
        if (c is null) return NotFound();
        return c.Messages.OrderBy(m => m.SentAt).Select(m => new { m.Id, m.Body, m.SentAt, mine = m.SenderUserId == User.UserId() }).ToList();
    }

    [HttpPost("conversations/{id:int}/messages")]
    public async Task<IActionResult> Reply(int id, SendMessage r)
    {
        var me = await Me();
        var c = await db.Conversations.FirstOrDefaultAsync(x => x.Id == id && x.SupplierId == me.Id);
        if (c is null || string.IsNullOrWhiteSpace(r.Body)) return BadRequest();
        db.Messages.Add(new Message { ConversationId = id, SenderUserId = User.UserId(), Body = r.Body.Trim() }); c.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        mail.Notify($"Chat message from supplier {me.CompanyNameEn}", $"Supplier: {me.CompanyNameEn}\nConversation #{c.Id}\n\n{r.Body.Trim()}");
        return NoContent();
    }

    public record NotifyIn(string? Channel);

    [HttpGet("notify-pref")]
    public async Task<object> NotifyPref()
    {
        var me = await Me();
        var v = await db.Settings.FirstOrDefaultAsync(x => x.Key == "notify.s" + me.Id);
        var log = await db.Settings.Where(x => x.Key.StartsWith($"notiflog.s{me.Id}.")).OrderByDescending(x => x.Id).Take(5).Select(x => x.Value).ToListAsync();
        return new { channel = v?.Value ?? "none", recent = log };
    }

    [HttpPut("notify-pref")]
    public async Task<IActionResult> SetNotifyPref(NotifyIn r)
    {
        var me = await Me(); var ch = r.Channel is "email" or "whatsapp" or "both" ? r.Channel : "none";
        var v = await db.Settings.FirstOrDefaultAsync(x => x.Key == "notify.s" + me.Id);
        if (v is null) db.Settings.Add(new PlatformSetting { Key = "notify.s" + me.Id, Value = ch }); else v.Value = ch;
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpGet("trade-assurance")]
    public async Task<object> TradeAssurance()
    {
        var me = await Me();
        return await db.Orders.Where(o => o.SupplierId == me.Id && o.TradeAssurance).OrderByDescending(o => o.CreatedAt).Select(o => new { o.Number, status = o.Status.ToString(), o.Total, protectedUntilDelivery = o.Status != OrderStatus.Delivered }).ToListAsync();
    }

    [HttpGet("analytics")]
    public async Task<object> Analytics()
    {
        var me = await Me();
        var top = await db.Products.Where(p => p.SupplierId == me.Id).OrderByDescending(p => p.Sold).Take(5).Select(p => new { p.TitleEn, p.TitleAr, p.Sold }).ToListAsync();
        return new { topProducts = top, conversations = await db.Conversations.CountAsync(c => c.SupplierId == me.Id), quotesSent = await db.RfqQuotes.CountAsync(q => q.SupplierId == me.Id) };
    }

    [HttpGet("plan")]
    public async Task<object> Plan()
    {
        var me = await Me();
        return new { current = me.Plan, me.PlanExpiresAt, plans = await db.Plans.ToListAsync() };
    }

    public record PayIn(string Code, int Months, string? Method, string? Reference, string? ProofUrl);
    /// <summary>Manual payment: the supplier transfers the money outside the site and uploads a screenshot. An admin confirms receipt. No card is handled here.</summary>
    [HttpPost("pay")]
    public async Task<IActionResult> PayPlan(PayIn r)
    {
        var plan = await Commerce.EnsurePlanRowAsync(db, r.Code);
        var cfg = (await Commerce.PlansAsync(db)).FirstOrDefault(p => p.Code == r.Code);
        if (plan is null || cfg is null) return NotFound();
        var months = r.Months is 1 or 3 or 6 or 12 ? r.Months : 1;
        var price = Commerce.PriceFor(cfg, months);
        var trial = cfg.Days > 0 && cfg.Prices.M1 <= 0;
        if (price <= 0 && !trial) return BadRequest(new { error = "This plan has no price for that period." });
        if (trial)
        {
            var meT = await Me();
            var ph = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "user.phone." + meT.UserId))?.Value ?? "";
            var phDigits = new string(ph.Where(char.IsDigit).ToArray()); phDigits = phDigits.Length > 10 ? phDigits[^10..] : phDigits;
            var mail0 = (await db.Users.FindAsync(meT.UserId))?.Email.ToLowerInvariant() ?? "";
            var phoneUsedElsewhere = phDigits.Length >= 8 && (await db.Settings.Where(x => x.Key.StartsWith("user.phone.") && x.Key != "user.phone." + meT.UserId).Select(x => x.Value).ToListAsync()).Any(v => { var d = new string(v.Where(char.IsDigit).ToArray()); d = d.Length > 10 ? d[^10..] : d; return d == phDigits; });
            if (phoneUsedElsewhere || await db.Settings.AnyAsync(x => x.Key == "supplier.trial." + meT.Id || x.Key == "trial.email." + mail0 || (phDigits != "" && x.Key == "trial.phone." + phDigits)))
                return BadRequest(new { error = "trial_used" });
            var rq = await db.VerificationRequests.Where(v => v.SupplierId == meT.Id && v.Kind.StartsWith("Plan:") && v.Status == VerificationStatus.Pending).FirstOrDefaultAsync();
            if (rq is null) { rq = new VerificationRequest { SupplierId = meT.Id }; db.VerificationRequests.Add(rq); }
            rq.Kind = $"Plan:{plan.Code}:0"; rq.Note = $"Free {cfg.Days}-day trial. No payment needed.";
            if (!await db.Settings.AnyAsync(x => x.Key == "trial.email." + mail0)) db.Settings.Add(new PlatformSetting { Key = "trial.email." + mail0, Value = "1" });
            if (phDigits != "" && !await db.Settings.AnyAsync(x => x.Key == "trial.phone." + phDigits)) db.Settings.Add(new PlatformSetting { Key = "trial.phone." + phDigits, Value = "1" });
            await db.SaveChangesAsync(); return Accepted(new { message = "Trial request received." });
        }
        if (string.IsNullOrWhiteSpace(r.ProofUrl) || !r.ProofUrl.StartsWith("/api/uploads/")) return BadRequest(new { error = "Upload the payment screenshot first." });
        var me = await Me();
        var req = await db.VerificationRequests.Where(v => v.SupplierId == me.Id && v.Kind.StartsWith("Plan:") && v.Status == VerificationStatus.Pending).OrderByDescending(v => v.Id).FirstOrDefaultAsync();
        if (req is null) { req = new VerificationRequest { SupplierId = me.Id }; db.VerificationRequests.Add(req); }
        req.Kind = $"Plan:{plan.Code}:{months}"; req.Note = $"{price} EGP / {months} month(s). Waiting for the admin to confirm receipt.";
        await db.SaveChangesAsync();
        var json = System.Text.Json.JsonSerializer.Serialize(new { code = plan.Code, months, amount = price, method = r.Method ?? "", reference = (r.Reference ?? "").Trim(), proofUrl = r.ProofUrl, at = DateTime.UtcNow });
        var key = "plan.pay." + req.Id; var row = await db.Settings.FirstOrDefaultAsync(x => x.Key == key);
        if (row is null) db.Settings.Add(new PlatformSetting { Key = key, Value = json }); else row.Value = json;
        await db.SaveChangesAsync();
        return Accepted(new { message = "Payment proof received." });
    }

    [HttpGet("store")]
    public async Task<object> Store()
    {
        var s = await Me();
        StoreProfileExtra x = new();
        var row = await db.Settings.FirstOrDefaultAsync(v => v.Key == "store.profile." + s.Id);
        if (row is not null) { try { x = System.Text.Json.JsonSerializer.Deserialize<StoreProfileExtra>(row.Value) ?? new StoreProfileExtra(); } catch { } }
        return new StoreSettings(s.CompanyNameEn, s.CompanyNameAr, s.City, s.DescriptionEn, s.DescriptionAr, x.ContactEmail, x.ContactPhone, x.MainCategory, x.Languages, x.LogoUrl);
    }

    public class StoreProfileExtra { public string? ContactEmail { get; set; } public string? ContactPhone { get; set; } public string? MainCategory { get; set; } public string? Languages { get; set; } public string? LogoUrl { get; set; } }

    [HttpPut("store")]
    public async Task<IActionResult> SaveStore(StoreSettings r)
    {
        var s = await Me();
        s.CompanyNameEn = r.CompanyNameEn; s.CompanyNameAr = r.CompanyNameAr; s.City = r.City; s.DescriptionEn = r.DescriptionEn; s.DescriptionAr = r.DescriptionAr;
        var key = "store.profile." + s.Id;
        var row = await db.Settings.FirstOrDefaultAsync(v => v.Key == key);
        var json = System.Text.Json.JsonSerializer.Serialize(new StoreProfileExtra { ContactEmail = r.ContactEmail, ContactPhone = r.ContactPhone, MainCategory = r.MainCategory, Languages = r.Languages, LogoUrl = r.LogoUrl });
        if (row is null) db.Settings.Add(new PlatformSetting { Key = key, Value = json }); else row.Value = json;
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPost("verification")]
    public async Task<IActionResult> RequestVerification()
    {
        var me = await Me();
        if (me.Verified) return BadRequest(new { error = "Already verified." });
        if (!await db.VerificationRequests.AnyAsync(v => v.SupplierId == me.Id && v.Kind == "Verified" && v.Status == VerificationStatus.Pending))
        { db.VerificationRequests.Add(new VerificationRequest { SupplierId = me.Id }); await db.SaveChangesAsync(); }
        return Accepted();
    }
}
