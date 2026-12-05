using Exeu.Api.Services;
using Exeu.Api.Data;
using Exeu.Api.Dtos;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Exeu.Api.Controllers;

[ApiController, Route("api")]
public class CatalogController(AppDb db, Mailer mail) : ControllerBase
{
    internal static ProductDto Map(Domain.Product p) => new(p.Id, p.TitleEn, p.TitleAr, p.PriceMin, p.PriceMax, p.Currency, p.Moq, p.MoqUnit, p.ImageUrl,
        p.CategoryId, p.SupplierId, p.Supplier!.CompanyNameEn, p.Supplier.CompanyNameAr, p.Supplier.Verified, p.Sold);

    public record ContactIn(string? Name, string? Email, string? Subject, string? Message);

    [HttpPost("contact")]
    public async Task<IActionResult> Contact(ContactIn r)
    {
        if (string.IsNullOrWhiteSpace(r.Name) || string.IsNullOrWhiteSpace(r.Email) || !r.Email.Contains('@') || string.IsNullOrWhiteSpace(r.Message))
            return BadRequest(new { error = Txt.Pick(Request, "الاسم والبريد الإلكتروني والرسالة مطلوبة.", "Name, a valid email and a message are required.") });
        db.ContactMessages.Add(new Domain.ContactMessage { Name = r.Name.Trim()[..Math.Min(r.Name.Trim().Length, 200)], Email = r.Email.Trim()[..Math.Min(r.Email.Trim().Length, 200)], Subject = (r.Subject ?? "").Trim()[..Math.Min((r.Subject ?? "").Trim().Length, 300)], Message = r.Message.Trim()[..Math.Min(r.Message.Trim().Length, 4000)] });
        await db.SaveChangesAsync();
        mail.Notify($"Contact form: {r.Subject}", $"From: {r.Name} <{r.Email}>\nSubject: {r.Subject}\n\n{r.Message}", r.Email);
        return NoContent();
    }

    /// <summary>Conversations whose latest message was written by the other side, for the Messages tab badge.</summary>
    [Microsoft.AspNetCore.Authorization.Authorize, HttpGet("me/unread")]
    public async Task<object> Unread()
    {
        var uid = User.UserId();
        if (User.IsInRole("Admin"))
        {
            var seen = await db.Settings.Where(x => x.Key.StartsWith("admin.seen.")).ToDictionaryAsync(x => x.Key, x => x.Value);
            int Seen(string k) => seen.TryGetValue(k, out var v) && int.TryParse(v, out var n) ? n : 0;
            var all = await db.Conversations.Select(c => new { c.Id, last = c.Messages.Max(m => (int?)m.Id) ?? 0 }).ToListAsync();
            var cMax = await db.ContactMessages.Select(m => m.Id).ToListAsync();
            return new { count = all.Count(c => c.last > Seen("admin.seen.c" + c.Id)) + cMax.Count(i => i > Seen("admin.seen.contacts")) };
        }
        var convs = await db.Conversations.Include(c => c.Supplier).Include(c => c.Messages)
            .Where(c => c.BuyerId == uid || c.Supplier!.UserId == uid).ToListAsync();
        return new { count = convs.Count(c => c.Messages.Count > 0 && c.Messages.OrderByDescending(m => m.SentAt).ThenByDescending(m => m.Id).First().SenderUserId != uid) };
    }

    [HttpGet("uploads/{name}")]
    public IActionResult Upload(string name)
    {
        if (name.Contains('/') || name.Contains('\\') || name.Contains("..")) return NotFound();
        var path = Path.Combine(AppContext.BaseDirectory, "App_Data", "uploads", name);
        if (!System.IO.File.Exists(path)) return NotFound();
        var ct = Path.GetExtension(name).ToLowerInvariant() switch { ".png" => "image/png", ".webp" => "image/webp", ".mp4" => "video/mp4", ".webm" => "video/webm", _ => "image/jpeg" };
        return PhysicalFile(path, ct, enableRangeProcessing: true);
    }

    [HttpGet("categories")]
    public async Task<object> Categories()
    {
        var st = await db.Settings.Where(x => x.Key.StartsWith("category.")).ToListAsync();
        var list = await db.Categories.OrderBy(c => c.Id).ToListAsync();
        return list.Where(c => !st.Any(x => x.Key == "category.hidden." + c.Id)).Select(c => new { c.Id, c.Slug, c.NameEn, c.NameAr, imageUrl = st.FirstOrDefault(x => x.Key == "category.img." + c.Id)?.Value ?? "" });
    }

    [HttpGet("products")]
    public async Task<object> Products([FromQuery] string? q, int? categoryId, int? supplierId, bool? verified, decimal? minPrice, decimal? maxPrice, int? maxMoq,
        string? sort, int page = 1, int pageSize = 20)
    {
        var query = db.Products.Include(p => p.Supplier).Where(p => p.Published && p.Approved);
        if (!string.IsNullOrWhiteSpace(q)) foreach (var w in q.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)) { var word = w; query = query.Where(p => p.TitleEn.Contains(word) || p.TitleAr.Contains(word)); }
        if (categoryId is not null) query = query.Where(p => p.CategoryId == categoryId);
        if (supplierId is not null) query = query.Where(p => p.SupplierId == supplierId);
        if (verified == true) query = query.Where(p => p.Supplier!.Verified);
        if (minPrice is not null) query = query.Where(p => p.PriceMax >= minPrice);
        if (maxPrice is not null) query = query.Where(p => p.PriceMin <= maxPrice);
        if (maxMoq is not null) query = query.Where(p => p.Moq <= maxMoq);
        query = sort switch { "price" => query.OrderBy(p => p.PriceMin), "sold" => query.OrderByDescending(p => p.Sold), _ => query.OrderByDescending(p => p.CreatedAt) };
        var total = await query.CountAsync();
        var items = await query.Skip((Math.Max(page, 1) - 1) * pageSize).Take(Math.Clamp(pageSize, 1, 100)).ToListAsync();
        return new { total, page, items = items.Select(Map) };
    }

    [HttpGet("products/{id:int}")]
    public async Task<ActionResult<object>> Product(int id)
    {
        var p = await db.Products.Include(x => x.Supplier).Include(x => x.Category).FirstOrDefaultAsync(x => x.Id == id && x.Published && x.Approved);
        if (p is null) return NotFound();
        // Variant options (colors / packaging) are shown only if the supplier chose them. The original demo catalog (ids up to 81) keeps its sample options.
        var ov = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "product.opts." + id))?.Value;
        object? options = ov is not null ? System.Text.Json.JsonSerializer.Deserialize<object>(ov) : id <= 81 ? new { sample = true } : null;
        var oldv = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "product.old." + id))?.Value;
        decimal? oldPrice = oldv is null ? null : decimal.Parse(oldv, System.Globalization.CultureInfo.InvariantCulture);
        var imgj = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "product.imgs." + id))?.Value;
        var images = imgj is null ? new List<string>() : System.Text.Json.JsonSerializer.Deserialize<List<string>>(imgj)!;
        return new { images, oldPrice, options, product = Map(p), p.DescriptionEn, p.DescriptionAr, category = p.Category, supplier = p.Supplier };
    }

    [HttpGet("products/{id:int}/reviews")]
    public async Task<object> ProductReviews(int id)
    {
        var list = await db.Reviews.Where(r => r.ProductId == id && r.Status == Domain.ReviewStatus.Approved).OrderByDescending(r => r.CreatedAt).Select(r => new { r.Id, r.AuthorName, r.Rating, r.Title, r.Body, r.CreatedAt }).ToListAsync();
        return new { count = list.Count, average = list.Count == 0 ? 0 : Math.Round(list.Average(r => r.Rating), 1), dist = Enumerable.Range(1, 5).Select(n => list.Count(r => r.Rating == n)).ToArray(), items = list };
    }

    [HttpGet("products/{id:int}/related")]
    public async Task<object> Related(int id)
    {
        var p = await db.Products.FindAsync(id); if (p is null) return new object[0];
        var same = await db.Products.Include(x => x.Supplier).Where(x => x.Id != id && x.Approved && x.Published && x.CategoryId == p.CategoryId).OrderByDescending(x => x.Sold).Take(12).ToListAsync();
        if (same.Count < 8) same.AddRange(await db.Products.Include(x => x.Supplier).Where(x => x.Id != id && x.Approved && x.Published && x.CategoryId != p.CategoryId).OrderByDescending(x => x.Sold).Take(8 - same.Count).ToListAsync());
        return same.Select(Map);
    }

    [HttpGet("suppliers")]
    public async Task<object> Suppliers([FromQuery] string? q, bool? verified)
    {
        var query = db.Suppliers.AsQueryable();
        if (!string.IsNullOrWhiteSpace(q)) foreach (var w in q.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)) { var word = w; query = query.Where(s => s.CompanyNameEn.Contains(word) || s.CompanyNameAr.Contains(word)); }
        if (verified == true) query = query.Where(s => s.Verified);
        return await query.Select(s => new { s.Id, s.CompanyNameEn, s.CompanyNameAr, s.City, s.Verified, s.Audited, s.Rating, s.YearsInBusiness }).ToListAsync();
    }

    [HttpGet("suppliers/{id:int}")]
    public async Task<ActionResult<object>> Supplier(int id)
    {
        var s = await db.Suppliers.FindAsync(id);
        if (s is null) return NotFound();
        var products = await db.Products.Include(p => p.Supplier).Where(p => p.SupplierId == id && p.Published && p.Approved).ToListAsync();
        return new { supplier = new { s.Id, s.CompanyNameEn, s.CompanyNameAr, s.City, s.DescriptionEn, s.DescriptionAr, s.Verified, s.Audited, s.Rating, s.YearsInBusiness }, products = products.Select(Map) };
    }

    [HttpGet("payment-info")]
    public async Task<object> PaymentInfo() => new { vodafone = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "payment.vodafone"))?.Value ?? "01009891335" };

    [HttpGet("plans")]
    public async Task<object> Plans()
    {
        var rows = await db.Plans.ToListAsync();
        var cfg = await Services.Commerce.PlansAsync(db);
        return cfg.Select(c => { var r = rows.FirstOrDefault(x => x.Code == c.Code); return new { id = r?.Id ?? 0, code = c.Code, nameEn = c.NameEn, nameAr = c.NameAr, priceEgp = c.Prices.M1, months = c.Prices.M1 > 0 ? 1 : 0, maxProducts = c.MaxProducts, days = c.Days, popular = c.Popular, prices = c.Prices, featuresAr = c.FeaturesAr, featuresEn = c.FeaturesEn }; });
    }
}
