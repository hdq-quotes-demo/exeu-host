using Exeu.Api.Data;
using Exeu.Api.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace Exeu.Api.Controllers;

/// <summary>Small editable site settings stored as JSON in PlatformSettings: the 2027 home banner and the image-search keyword map.</summary>
[ApiController]
public class SiteSettingsController(AppDb db) : ControllerBase
{
    async Task<JsonElement?> Read(string key)
    {
        var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == key);
        if (s is null || string.IsNullOrWhiteSpace(s.Value)) return null;
        try { return JsonDocument.Parse(s.Value).RootElement.Clone(); } catch { return null; }
    }
    async Task Write(string key, JsonElement body)
    {
        var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == key);
        if (s is null) db.Settings.Add(new PlatformSetting { Key = key, Value = body.GetRawText() }); else s.Value = body.GetRawText();
        await db.SaveChangesAsync();
    }

    [HttpGet("api/new-year")]
    public async Task<IActionResult> NewYear() => Ok(await Read("site.new-year") ?? JsonDocument.Parse("{}").RootElement);

    [HttpGet("api/admin/new-year"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> NewYearAdmin() => Ok(await Read("site.new-year") ?? JsonDocument.Parse("{}").RootElement);

    [HttpPut("api/admin/new-year"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> SaveNewYear([FromBody] JsonElement body) { await Write("site.new-year", body); return NoContent(); }

    [HttpGet("api/image-search-keywords")]
    public async Task<IActionResult> Keywords() => Ok(await Read("site.image-search-keywords") ?? JsonDocument.Parse("{}").RootElement);

    [HttpGet("api/admin/image-search-keywords"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> KeywordsAdmin() => Ok(await Read("site.image-search-keywords") ?? JsonDocument.Parse("{}").RootElement);

    [HttpPut("api/admin/image-search-keywords"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> SaveKeywords([FromBody] JsonElement body) { await Write("site.image-search-keywords", body); return NoContent(); }

    /* ============================ Articles (المقالات) ============================ */
    // Per-article rows "article.{id}" + index "articles.index": no entity columns, EnsureCreated-safe.
    async Task<List<int>> ArticleIndex()
    {
        if (await Read("articles.index") is { } el && el.ValueKind == JsonValueKind.Array)
            return el.EnumerateArray().Select(x => x.GetInt32()).ToList();
        return new List<int>();
    }
    async Task<JsonElement?> ArticleById(int id) => await Read("article." + id);
    static JsonElement Pub(JsonElement a) => a; // stored shape is already the public shape

    /// <summary>Published articles, newest first (summaries).</summary>
    [HttpGet("api/articles")]
    public async Task<IActionResult> Articles()
    {
        var list = new List<JsonElement>();
        foreach (var id in await ArticleIndex())
            if (await ArticleById(id) is { } a && a.TryGetProperty("published", out var p) && p.GetBoolean())
                list.Add(a.Clone());
        return Ok(list.OrderByDescending(x => x.TryGetProperty("createdAt", out var c) ? c.GetString() : "").Select(Pub));
    }

    /// <summary>One published article by slug or id.</summary>
    [HttpGet("api/articles/{slug}")]
    public async Task<IActionResult> Article(string slug)
    {
        foreach (var id in await ArticleIndex())
            if (await ArticleById(id) is { } a && a.TryGetProperty("published", out var p) && p.GetBoolean()
                && ((a.TryGetProperty("slug", out var s) && s.GetString() == slug) || (a.TryGetProperty("id", out var i) && i.GetInt32().ToString() == slug)))
                return Ok(a);
        return NotFound(new { error = "article not found" });
    }

    [HttpGet("api/admin/articles"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> ArticlesAdmin()
    {
        var list = new List<JsonElement>();
        foreach (var id in await ArticleIndex())
            if (await ArticleById(id) is { } a) list.Add(a.Clone());
        return Ok(list.OrderByDescending(x => x.TryGetProperty("createdAt", out var c) ? c.GetString() : ""));
    }

    [HttpPost("api/admin/articles"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateArticle([FromBody] JsonElement body)
    {
        var slug = body.TryGetProperty("slug", out var sl) ? (sl.GetString() ?? "") : "";
        slug = System.Text.RegularExpressions.Regex.Replace(slug.ToLowerInvariant(), @"[^a-z0-9-]+", "").Trim('-');
        if (slug.Length < 2) return BadRequest(new { error = "slug must be latin letters/numbers/dashes" });
        var idx = await ArticleIndex();
        foreach (var id in idx)
            if (await ArticleById(id) is { } a && a.TryGetProperty("slug", out var s) && s.GetString() == slug)
                return Conflict(new { error = "slug already used" });
        var nid = idx.Count == 0 ? 1 : idx.Max() + 1;
        using var ms = new MemoryStream(); using (var w = new Utf8JsonWriter(ms))
        {
            w.WriteStartObject();
            w.WriteNumber("id", nid);
            w.WriteString("slug", slug);
            foreach (var k in new[] { "titleAr", "titleEn", "bodyAr", "bodyEn", "image", "excerptAr", "excerptEn" })
                w.WriteString(k, body.TryGetProperty(k, out var v) ? v.GetString() ?? "" : "");
            w.WriteBoolean("published", body.TryGetProperty("published", out var pb) && pb.GetBoolean());
            w.WriteString("createdAt", body.TryGetProperty("createdAt", out var ca) ? ca.GetString() : DateTime.UtcNow.ToString("o"));
            w.WriteEndObject();
        }
        await Write("article." + nid, JsonDocument.Parse(ms.ToArray()).RootElement);
        idx.Add(nid);
        await Write("articles.index", JsonDocument.Parse(JsonSerializer.Serialize(idx)).RootElement);
        return Ok(JsonDocument.Parse(ms.ToArray()).RootElement);
    }

    [HttpPut("api/admin/articles/{id}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateArticle(int id, [FromBody] JsonElement body)
    {
        if (await ArticleById(id) is not { } cur) return NotFound(new { error = "article not found" });
        using var ms = new MemoryStream(); using (var w = new Utf8JsonWriter(ms))
        {
            w.WriteStartObject();
            foreach (var p in cur.EnumerateObject())
            {
                w.WritePropertyName(p.Name);
                if (body.TryGetProperty(p.Name, out var v) && p.Name != "id") v.WriteTo(w); else p.Value.WriteTo(w);
            }
            w.WriteEndObject();
        }
        await Write("article." + id, JsonDocument.Parse(ms.ToArray()).RootElement);
        return NoContent();
    }

    [HttpDelete("api/admin/articles/{id}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteArticle(int id)
    {
        var idx = await ArticleIndex();
        if (!idx.Contains(id)) return NotFound(new { error = "article not found" });
        idx.Remove(id);
        await Write("articles.index", JsonDocument.Parse(JsonSerializer.Serialize(idx)).RootElement);
        var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == "article." + id);
        if (s != null) { db.Settings.Remove(s); await db.SaveChangesAsync(); }
        return NoContent();
    }

    /* ============================ Custom pages ============================ */
    // Per-page rows "page.{slug}" + index "pages.index"; built-in page switches in "pages.builtin" {off:[], deleted:[]}.
    async Task<List<string>> PageIndex()
    {
        if (await Read("pages.index") is { } el && el.ValueKind == JsonValueKind.Array)
            return el.EnumerateArray().Select(x => x.GetString() ?? "").Where(x => x.Length > 0).ToList();
        return new List<string>();
    }
    static readonly HashSet<string> Reserved = new(StringComparer.OrdinalIgnoreCase) { "home", "products", "product", "categories", "category", "suppliers", "supplier-search", "region-suppliers", "rfq", "top-ranking", "fast-customization", "trade-assurance", "orders-tracking", "shopping-cart", "messenger", "about", "contact", "help-center", "sign-in", "welcome", "sell-plans", "become-supplier", "verification", "supplier-dashboard", "buyer-dashboard", "admin-dashboard", "admin-console", "orders-details", "favorites", "image-search", "shipping", "privacy", "returns", "terms", "report-abuse", "ai-mode", "articles", "blog", "page", "pages", "api" };

    /// <summary>Custom pages for navigation (public) plus the built-in page switches.</summary>
    [HttpGet("api/pages")]
    public async Task<IActionResult> Pages()
    {
        var custom = new List<JsonElement>();
        foreach (var slug in await PageIndex())
            if (await Read("page." + slug) is { } p)
            {
                using var ms = new MemoryStream(); using (var w = new Utf8JsonWriter(ms))
                {
                    w.WriteStartObject();
                    foreach (var k in new[] { "slug", "titleAr", "titleEn", "showHeader", "showMenu", "footerCol" })
                        if (p.TryGetProperty(k, out var v)) { w.WritePropertyName(k); v.WriteTo(w); }
                    w.WriteEndObject();
                }
                custom.Add(JsonDocument.Parse(ms.ToArray()).RootElement);
            }
        JsonElement? bi = await Read("pages.builtin");
        return Ok(new { custom, off = bi?.TryGetProperty("off", out var o) == true ? o.Clone() : JsonDocument.Parse("[]").RootElement, deleted = bi?.TryGetProperty("deleted", out var d2) == true ? d2.Clone() : JsonDocument.Parse("[]").RootElement });
    }

    /// <summary>One custom page by slug (public).</summary>
    [HttpGet("api/pages/{slug}")]
    public async Task<IActionResult> PageBySlug(string slug)
    {
        if (await Read("page." + slug) is { } p) return Ok(p);
        return NotFound(new { error = "page not found" });
    }

    [HttpGet("api/admin/pages"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> PagesAdmin()
    {
        var list = new List<JsonElement>();
        foreach (var slug in await PageIndex())
            if (await Read("page." + slug) is { } p) list.Add(p.Clone());
        JsonElement? bi = await Read("pages.builtin");
        return Ok(new { custom = list, off = bi?.TryGetProperty("off", out var o) == true ? o.Clone() : JsonDocument.Parse("[]").RootElement, deleted = bi?.TryGetProperty("deleted", out var d2) == true ? d2.Clone() : JsonDocument.Parse("[]").RootElement });
    }

    [HttpPost("api/admin/pages"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreatePage([FromBody] JsonElement body)
    {
        var slug = body.TryGetProperty("slug", out var sl) ? (sl.GetString() ?? "") : "";
        slug = System.Text.RegularExpressions.Regex.Replace(slug.ToLowerInvariant(), @"[^a-z0-9-]+", "").Trim('-');
        if (slug.Length < 2) return BadRequest(new { error = "slug must be latin letters/numbers/dashes" });
        if (Reserved.Contains(slug)) return Conflict(new { error = "slug reserved by a built-in page" });
        var idx = await PageIndex();
        if (idx.Contains(slug)) return Conflict(new { error = "slug already used" });
        using var ms = new MemoryStream(); using (var w = new Utf8JsonWriter(ms))
        {
            w.WriteStartObject();
            w.WriteString("slug", slug);
            foreach (var k in new[] { "titleAr", "titleEn", "bodyAr", "bodyEn" })
                w.WriteString(k, body.TryGetProperty(k, out var v) ? v.GetString() ?? "" : "");
            w.WriteBoolean("showHeader", body.TryGetProperty("showHeader", out var h) && h.GetBoolean());
            w.WriteBoolean("showMenu", body.TryGetProperty("showMenu", out var m) ? m.GetBoolean() : true);
            w.WriteNumber("footerCol", body.TryGetProperty("footerCol", out var f) && f.ValueKind == JsonValueKind.Number ? f.GetInt32() : -1);
            w.WriteString("createdAt", DateTime.UtcNow.ToString("o"));
            w.WriteEndObject();
        }
        await Write("page." + slug, JsonDocument.Parse(ms.ToArray()).RootElement);
        idx.Add(slug);
        await Write("pages.index", JsonDocument.Parse(JsonSerializer.Serialize(idx)).RootElement);
        return Ok(JsonDocument.Parse(ms.ToArray()).RootElement);
    }

    [HttpPut("api/admin/pages/{slug}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdatePage(string slug, [FromBody] JsonElement body)
    {
        if (await Read("page." + slug) is not { } cur) return NotFound(new { error = "page not found" });
        using var ms = new MemoryStream(); using (var w = new Utf8JsonWriter(ms))
        {
            w.WriteStartObject();
            foreach (var p in cur.EnumerateObject())
            {
                w.WritePropertyName(p.Name);
                if (body.TryGetProperty(p.Name, out var v) && p.Name != "slug") v.WriteTo(w); else p.Value.WriteTo(w);
            }
            w.WriteEndObject();
        }
        await Write("page." + slug, JsonDocument.Parse(ms.ToArray()).RootElement);
        return NoContent();
    }

    [HttpDelete("api/admin/pages/{slug}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeletePage(string slug)
    {
        var idx = await PageIndex();
        if (!idx.Contains(slug)) return NotFound(new { error = "page not found" });
        idx.Remove(slug);
        await Write("pages.index", JsonDocument.Parse(JsonSerializer.Serialize(idx)).RootElement);
        var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == "page." + slug);
        if (s != null) { db.Settings.Remove(s); await db.SaveChangesAsync(); }
        return NoContent();
    }

    /// <summary>Built-in page switches: off = hidden/disabled, deleted = removed (restorable). Admin write.</summary>
    [HttpPut("api/admin/pages-builtin"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> SaveBuiltinPages([FromBody] JsonElement body)
    {
        using var ms = new MemoryStream(); using (var w = new Utf8JsonWriter(ms))
        {
            w.WriteStartObject();
            foreach (var k in new[] { "off", "deleted" })
            {
                w.WritePropertyName(k);
                if (body.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.Array) { v.WriteTo(w); } else { w.WriteStartArray(); w.WriteEndArray(); }
            }
            w.WriteEndObject();
        }
        await Write("pages.builtin", JsonDocument.Parse(ms.ToArray()).RootElement);
        return NoContent();
    }

    /// <summary>Site design settings (ticker colours, home section order/visibility/counts). Public read; admin write. Key "site.design".</summary>
    [HttpGet("api/site-design")]
    public async Task<IActionResult> SiteDesign() => Ok(await Read("site.design") ?? JsonDocument.Parse("{}").RootElement);

    [HttpGet("api/admin/site-design"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> SiteDesignAdmin() => Ok(await Read("site.design") ?? JsonDocument.Parse("{}").RootElement);

    [HttpPut("api/admin/site-design"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> SaveSiteDesign([FromBody] JsonElement body)
    {
        // merge into the stored design so one tab can save its part without wiping the others
        var merged = new Dictionary<string, JsonElement>();
        if (await Read("site.design") is { } cur && cur.ValueKind == JsonValueKind.Object) foreach (var p in cur.EnumerateObject()) merged[p.Name] = p.Value.Clone();
        if (body.ValueKind == JsonValueKind.Object) foreach (var p in body.EnumerateObject()) merged[p.Name] = p.Value.Clone();
        using var ms = new System.IO.MemoryStream();
        using (var w = new Utf8JsonWriter(ms)) { w.WriteStartObject(); foreach (var kv in merged) { w.WritePropertyName(kv.Key); kv.Value.WriteTo(w); } w.WriteEndObject(); }
        await Write("site.design", JsonDocument.Parse(ms.ToArray()).RootElement);
        return NoContent();
    }
}
