using Exeu.Api.Data;
using Exeu.Api.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace Exeu.Api.Controllers;

/// <summary>Chat with the Exeu team for importers, buyers and visitors (no sign-in needed). Messages live in PlatformSettings as key "support.{visitorKey}.{ticks}".</summary>
[ApiController]
public class SupportChatController(AppDb db) : ControllerBase
{
    public record Send(string VisitorKey, string? Name, string Body);
    public record Reply(string Body);
    record Row(string from, string name, string body, DateTime at);

    static bool GoodKey(string? k) => !string.IsNullOrEmpty(k) && Regex.IsMatch(k, "^[A-Za-z0-9_-]{8,64}$");

    async Task Add(string key, string from, string name, string body)
    {
        db.Settings.Add(new PlatformSetting { Key = $"support.{key}.{DateTime.UtcNow.Ticks:D19}", Value = JsonSerializer.Serialize(new Row(from, name, body.Length > 2000 ? body[..2000] : body, DateTime.UtcNow)) });
        await db.SaveChangesAsync();
    }
    async Task<List<object>> Thread(string key)
    {
        var rows = await db.Settings.Where(x => x.Key.StartsWith("support." + key + ".")).OrderBy(x => x.Key).ToListAsync();
        return rows.Select(r => (object)JsonSerializer.Deserialize<Row>(r.Value)!).ToList();
    }

    [HttpPost("api/support/messages")]
    public async Task<IActionResult> Post([FromBody] Send m)
    {
        if (!GoodKey(m.VisitorKey) || string.IsNullOrWhiteSpace(m.Body)) return BadRequest();
        var name = string.IsNullOrWhiteSpace(m.Name) ? (User.Identity?.IsAuthenticated == true ? User.Identity.Name ?? "User" : "Visitor") : m.Name!.Trim();
        await Add(m.VisitorKey, "user", name.Length > 60 ? name[..60] : name, m.Body.Trim());
        return NoContent();
    }

    [HttpGet("api/support/messages")]
    public async Task<IActionResult> Mine([FromQuery] string visitorKey) => GoodKey(visitorKey) ? Ok(await Thread(visitorKey)) : BadRequest();

    [HttpGet("api/admin/support/threads"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Threads()
    {
        var all = await db.Settings.Where(x => x.Key.StartsWith("support.")).OrderBy(x => x.Key).ToListAsync();
        var g = all.GroupBy(x => x.Key.Split('.')[1]).Select(x => { var last = JsonSerializer.Deserialize<Row>(x.Last().Value)!; var firstUser = x.Select(r => JsonSerializer.Deserialize<Row>(r.Value)!).FirstOrDefault(r => r.from == "user"); return new { key = x.Key, name = firstUser?.name ?? "Visitor", last = last.body, lastFrom = last.from, at = last.at, count = x.Count() }; }).OrderByDescending(x => x.at);
        return Ok(g);
    }

    [HttpGet("api/admin/support/{key}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> One(string key) => GoodKey(key) ? Ok(await Thread(key)) : BadRequest();

    [HttpPost("api/admin/support/{key}/reply"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> ReplyTo(string key, [FromBody] Reply r)
    {
        if (!GoodKey(key) || string.IsNullOrWhiteSpace(r.Body)) return BadRequest();
        await Add(key, "admin", "Exeu", r.Body.Trim());
        return NoContent();
    }
}
