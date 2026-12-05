using System.Text.Json;
using Exeu.Api.Data;
using Exeu.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace Exeu.Api.Services;

public class PlanPrices { public decimal M1 { get; set; } public decimal M3 { get; set; } public decimal M6 { get; set; } public decimal M12 { get; set; } }
/// <summary>Plan settings that have no column in the deployed schema. Stored as one JSON setting (plans.cfg).</summary>
public class PlanCfg
{
    public string Code { get; set; } = ""; public string NameAr { get; set; } = ""; public string NameEn { get; set; } = "";
    public int MaxProducts { get; set; } = 10; public int Days { get; set; } public bool Popular { get; set; }
    public PlanPrices Prices { get; set; } = new();
    public List<string> FeaturesAr { get; set; } = new(); public List<string> FeaturesEn { get; set; } = new();
}

/// <summary>Plans, commission and payouts. Payments are manual/simulated: nothing here charges a card.</summary>
public static class Commerce
{
    static readonly JsonSerializerOptions J = new(JsonSerializerDefaults.Web);

    public static List<PlanCfg> Defaults() => new()
    {
        new PlanCfg { Code = "trial", NameAr = "تجربة مجانية أسبوع", NameEn = "Free 1-week trial", Days = 7, MaxProducts = 10, Prices = new PlanPrices(),
            FeaturesAr = new() { "جرّب المنصة 7 أيام بدون دفع", "متجر ورسائل وعروض أسعار" }, FeaturesEn = new() { "Try the platform for 7 days, no payment", "Storefront, messages and quotes" } },
        new PlanCfg { Code = "free", NameAr = "قائمة مجانية", NameEn = "Free listing", MaxProducts = 10, Prices = new PlanPrices(),
            FeaturesAr = new() { "متجر خاص بك", "رسائل وعروض أسعار", "ظهور في نتائج البحث" }, FeaturesEn = new() { "Your own storefront", "Messages and quotes", "Listed in search results" } },
        new PlanCfg { Code = "gold", Popular = true, NameAr = "مورد ذهبي", NameEn = "Gold supplier", MaxProducts = 200, Prices = new PlanPrices { M1 = 1000, M3 = 2500, M6 = 4500, M12 = 8000 },
            FeaturesAr = new() { "شارة موثّق وأولوية الظهور", "أولوية في نتائج البحث", "دعم مخصّص وتقارير الأداء" }, FeaturesEn = new() { "Verified badge and priority ranking", "Higher placement in search", "Dedicated support and performance reports" } },
    };

    public static async Task<List<PlanCfg>> PlansAsync(AppDb db)
    {
        var v = (await db.Settings.FirstOrDefaultAsync(x => x.Key == "plans.cfg"))?.Value;
        if (v is not null) { try { var l = JsonSerializer.Deserialize<List<PlanCfg>>(v, J); if (l is { Count: > 0 }) return l; } catch { } }
        return Defaults();
    }

    /// <summary>Saves the plan list and keeps the Plan table rows in sync (name, monthly price, product limit).</summary>
    public static async Task SavePlansAsync(AppDb db, List<PlanCfg> plans)
    {
        var json = JsonSerializer.Serialize(plans, J);
        var row = await db.Settings.FirstOrDefaultAsync(x => x.Key == "plans.cfg");
        if (row is null) db.Settings.Add(new PlatformSetting { Key = "plans.cfg", Value = json }); else row.Value = json;
        foreach (var p in plans)
        {
            var pr = await db.Plans.FirstOrDefaultAsync(x => x.Code == p.Code);
            if (pr is null) { pr = new Plan { Code = p.Code }; db.Plans.Add(pr); }
            pr.NameAr = p.NameAr; pr.NameEn = p.NameEn; pr.PriceEgp = p.Prices.M1; pr.Months = p.Prices.M1 > 0 ? 1 : 0; pr.MaxProducts = p.MaxProducts;
        }
        await db.SaveChangesAsync();
    }

    public static decimal PriceFor(PlanCfg p, int months) => months switch { 3 => p.Prices.M3, 6 => p.Prices.M6, 12 => p.Prices.M12, _ => p.Prices.M1 };


    /// <summary>The Plan table row for a configured plan may not exist yet (plans live in settings until first saved). Creates it on demand.</summary>
    public static async Task<Plan?> EnsurePlanRowAsync(AppDb db, string code)
    {
        var pr = await db.Plans.FirstOrDefaultAsync(x => x.Code == code); if (pr is not null) return pr;
        var c = (await PlansAsync(db)).FirstOrDefault(x => x.Code == code); if (c is null) return null;
        pr = new Plan { Code = c.Code, NameAr = c.NameAr, NameEn = c.NameEn, PriceEgp = c.Prices.M1, Months = c.Prices.M1 > 0 ? 1 : 0, MaxProducts = c.MaxProducts };
        db.Plans.Add(pr); await db.SaveChangesAsync(); return pr;
    }
}
