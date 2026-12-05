using Exeu.Api.Data;
using Exeu.Api.Domain;
using Exeu.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using static Exeu.Api.Services.Carriers;

namespace Exeu.Api.Controllers;

/// <summary>Admin shipping: carrier credentials, rate quotes, shipments and tracking. Permission area "shipping" (view/add/edit/delete) is enforced by AdminPermFilter.</summary>
[ApiController, Authorize(Roles = "Admin"), Route("api/admin")]
public class ShippingController(AppDb db, IHttpClientFactory hf) : ControllerBase
{
    const string Mask = "********";
    static string Cut(string? s, int n) { s = (s ?? "").Trim(); return s.Length > n ? s[..n] : s; }

    [HttpGet("carriers")]
    public async Task<object> List()
    {
        var res = new List<object>();
        foreach (var d in All)
        {
            var c = await CfgAsync(db, d.Code);
            res.Add(new
            {
                d.Code, d.NameAr, d.NameEn, d.Scope, d.DocsUrl, d.HasRates, enabled = c.Enabled, testMode = c.TestMode, live = Live(d, c),
                fields = d.Fields.Select(f => new { f.Key, f.LabelAr, f.LabelEn, f.Secret, value = f.Secret ? (c.Values.TryGetValue(f.Key, out var sv) && sv != "" ? Mask : "") : (c.Values.TryGetValue(f.Key, out var v) ? v : "") })
            });
        }
        return res;
    }

    public record CarrierIn(bool Enabled, bool TestMode, Dictionary<string, string>? Values);
    [HttpPut("carriers/{code}")]
    public async Task<IActionResult> Save(string code, CarrierIn r)
    {
        var d = Find(code); if (d is null) return NotFound();
        var old = await CfgAsync(db, d.Code); var vals = new Dictionary<string, string>();
        foreach (var f in d.Fields)
        {
            var nv = r.Values is not null && r.Values.TryGetValue(f.Key, out var x) ? Cut(x, 300) : "";
            vals[f.Key] = f.Secret && nv == Mask ? (old.Values.TryGetValue(f.Key, out var ov) ? ov : "") : nv;
        }
        await Extras.SetAsync(db, $"carrier.{d.Code}.cfg", new Cfg { Enabled = r.Enabled, TestMode = r.TestMode, Values = vals });
        return Ok(new { live = Live(d, await CfgAsync(db, d.Code)) });
    }

    public record QuoteIn(string? FromCity, string? ToCity, string? ToCountry, double WeightKg, int Pieces);
    /// <summary>Compares rates from every enabled carrier (simulated for those without credentials).</summary>
    [HttpPost("shipments/quote")]
    public async Task<object> Quote(QuoteIn q)
    {
        var req = new Req("QUOTE", "", "", "", "", Cut(q.FromCity, 60), Cut(q.ToCity, 60), string.IsNullOrWhiteSpace(q.ToCountry) ? "EG" : Cut(q.ToCountry, 60).ToUpperInvariant(), Math.Clamp(q.WeightKg, 0.1, 5000), Math.Max(1, q.Pieces), 0, "");
        var res = new List<object>();
        foreach (var d in All)
        {
            var c = await CfgAsync(db, d.Code); if (!c.Enabled) continue;
            try { var live = Live(d, c) && d.HasRates; res.Add(new { d.Code, d.NameAr, d.NameEn, simulated = !live, rates = await RatesAsync(hf, d, c, req), error = (string?)null }); }
            catch (Exception e) { res.Add(new { d.Code, d.NameAr, d.NameEn, simulated = false, rates = new List<Rate>(), error = e.Message }); }
        }
        return res;
    }

    /// <summary>Checks the saved credentials with a real rate request (or tells that the carrier is still simulated).</summary>
    [HttpPost("carriers/{code}/test")]
    public async Task<IActionResult> TestConn(string code)
    {
        var d = Find(code); if (d is null) return NotFound(); var c = await CfgAsync(db, d.Code);
        if (!Live(d, c)) return Ok(new { ok = false, simulated = true, message = "no credentials or carrier disabled: simulated" });
        try { var r = await RatesAsync(hf, d, c, new Req("TEST", "", "", "", "", "Cairo", "Dubai", "AE", 1, 1, 0, "")); return Ok(new { ok = true, simulated = false, message = d.HasRates ? $"{r.Count} rate(s) returned" : "credentials saved (this carrier has no public rate API; they are checked when the first shipment is created)" }); }
        catch (Exception e) { return Ok(new { ok = false, simulated = false, message = e.Message }); }
    }

    [HttpGet("shipments")]
    public async Task<object> Shipments()
    {
        var l = await ListAsync(db);
        foreach (var s in l) { if (s.Simulated && s.Status is not ("delivered" or "cancelled" or "returned")) { SimAdvance(s); await Extras.SetAsync(db, "shipment." + s.Id, s); await SyncOrderAsync(db, s); } }
        return l.Select(s => new { s.Id, s.OrderId, s.OrderNo, s.Carrier, carrierName = Find(s.Carrier)?.NameEn ?? s.Carrier, carrierNameAr = Find(s.Carrier)?.NameAr ?? s.Carrier, s.TrackingNumber, s.Status, s.Simulated, s.Price, s.Currency, s.Service, s.WeightKg, s.ToCity, s.Note, s.CreatedAt, s.Events });
    }

    [HttpGet("shipments/orders")]
    public async Task<object> Shippable()
    {
        var used = (await ListAsync(db)).Where(x => x.Status != "cancelled").Select(x => x.OrderId).ToHashSet();
        var os = await db.Orders.AsNoTracking().Where(o => o.Status == OrderStatus.Paid || o.Status == OrderStatus.InProduction || o.Status == OrderStatus.Shipped).OrderByDescending(o => o.CreatedAt).Take(200).ToListAsync();
        var ids = os.Select(o => o.Id).ToList();
        var infos = await db.OrderInfos.AsNoTracking().Where(i => ids.Contains(i.OrderId)).ToListAsync();
        return os.Where(o => !used.Contains(o.Id)).Select(o => { var i = infos.FirstOrDefault(x => x.OrderId == o.Id); return new { o.Id, o.Number, o.Total, status = o.Status.ToString(), name = i?.FullName, address = i?.Address, phone = i?.Phone }; });
    }

    public record ShipIn(int OrderId, string Carrier, string? FromCity, string? ToCity, string? ToCountry, double WeightKg, int Pieces, string? Note, string? ManualTracking);
    [HttpPost("shipments")]
    public async Task<IActionResult> Create(ShipIn r)
    {
        var d = Find(r.Carrier); if (d is null) return BadRequest(new { error = "اختر شركة الشحن." });
        var o = await db.Orders.FirstOrDefaultAsync(x => x.Id == r.OrderId); if (o is null) return BadRequest(new { error = "الطلب غير موجود." });
        var info = await db.OrderInfos.AsNoTracking().FirstOrDefaultAsync(x => x.OrderId == o.Id);
        var c = await CfgAsync(db, d.Code);
        var id = await NextIdAsync(db);
        var req = new Req(o.Number, info?.FullName ?? "", info?.Phone ?? "", info?.Email ?? "", info?.Address ?? "", Cut(r.FromCity, 60), Cut(r.ToCity, 60), string.IsNullOrWhiteSpace(r.ToCountry) ? "EG" : Cut(r.ToCountry, 60).ToUpperInvariant(), Math.Clamp(r.WeightKg <= 0 ? 1 : r.WeightKg, 0.1, 5000), Math.Max(1, r.Pieces), (info?.Payment ?? "cod") == "cod" ? o.Total : 0, "Exeu order " + o.Number);
        var live = Live(d, c); var sh = new Shipment { Id = id, OrderId = o.Id, OrderNo = o.Number, Carrier = d.Code, WeightKg = req.WeightKg, ToCity = req.ToCity, Note = Cut(r.Note, 300), Simulated = !live };
        try
        {
            if (!string.IsNullOrWhiteSpace(r.ManualTracking)) { sh.TrackingNumber = Cut(r.ManualTracking, 60); sh.Service = "Manual"; sh.Simulated = false; }
            else { var (tn, svc) = await CreateAsync(hf, d, c, req, id); sh.TrackingNumber = tn; sh.Service = svc; }
            if (live && d.HasRates && string.IsNullOrWhiteSpace(r.ManualTracking)) { try { var rt = (await RatesAsync(hf, d, c, req)).FirstOrDefault(); if (rt is not null) { sh.Price = rt.Price; sh.Currency = rt.Currency; } } catch { } }
            else if (sh.Simulated) { var rt = SimRates(d, req).First(); sh.Price = rt.Price; sh.Currency = rt.Currency; }
        }
        catch (Exception e) { await Extras.SetAsync(db, "shipment.seq", id - 1); return BadRequest(new { error = $"{d.NameAr}: {e.Message}" }); }
        AddEv(sh, "created", sh.Simulated ? "محاكاة / Simulated" : "");
        await Extras.SetAsync(db, "shipment." + id, sh); await SyncOrderAsync(db, sh);
        return Ok(new { sh.Id, sh.TrackingNumber, sh.Simulated });
    }

    [HttpPost("shipments/{id:int}/track")]
    public async Task<IActionResult> Track(int id)
    {
        var s = await GetAsync(db, id); if (s is null) return NotFound(); var d = Find(s.Carrier)!;
        try { await TrackAsync(hf, d, await CfgAsync(db, d.Code), s); } catch (Exception e) { return BadRequest(new { error = $"{d.NameAr}: {e.Message}" }); }
        await Extras.SetAsync(db, "shipment." + id, s); await SyncOrderAsync(db, s); return Ok(new { s.Status });
    }

    public record ShipEdit(string? Status, string? TrackingNumber, string? Note);
    [HttpPut("shipments/{id:int}")]
    public async Task<IActionResult> Edit(int id, ShipEdit r)
    {
        var s = await GetAsync(db, id); if (s is null) return NotFound();
        if (!string.IsNullOrWhiteSpace(r.TrackingNumber)) s.TrackingNumber = Cut(r.TrackingNumber, 60);
        if (r.Note is not null) s.Note = Cut(r.Note, 300);
        if (!string.IsNullOrWhiteSpace(r.Status) && Statuses.Contains(r.Status) && r.Status != s.Status) AddEv(s, r.Status, "يدويًا / Manual");
        await Extras.SetAsync(db, "shipment." + id, s); await SyncOrderAsync(db, s); return NoContent();
    }

    [HttpDelete("shipments/{id:int}")]
    public async Task<IActionResult> Remove(int id)
    {
        var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == "shipment." + id); if (s is null) return NotFound();
        db.Settings.Remove(s); await db.SaveChangesAsync(); return NoContent();
    }
}
