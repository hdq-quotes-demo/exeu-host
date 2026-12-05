using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Exeu.Api.Data;
using Exeu.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace Exeu.Api.Services;

/// <summary>
/// Carrier integration layer. One adapter per carrier (Bosta, Aramex, DHL Express, FedEx, UPS) plus a Simulated adapter.
/// A carrier with no credentials saved always runs on the Simulated adapter and every result is tagged Simulated = true.
/// The five real adapters follow each carrier's published API but have NOT been run against live accounts (no credentials exist yet).
/// Config is stored as JSON in PlatformSetting "carrier.{code}.cfg", shipments in "shipment.{id}" (no schema change).
/// </summary>
public static class Carriers
{
    public record Field(string Key, string LabelAr, string LabelEn, bool Secret);
    public record Def(string Code, string NameAr, string NameEn, string Scope, string DocsUrl, bool HasRates, Field[] Fields);
    public class Cfg { public bool Enabled { get; set; } public bool TestMode { get; set; } = true; public Dictionary<string, string> Values { get; set; } = new(); }
    public record Req(string OrderNo, string Name, string Phone, string Email, string Address, string FromCity, string ToCity, string ToCountry, double WeightKg, int Pieces, decimal Cod, string Description);
    public record Rate(string Service, decimal Price, string Currency, int Days);
    public class Ev { public DateTime At { get; set; } public string Status { get; set; } = ""; public string Note { get; set; } = ""; }
    public class Shipment
    {
        public int Id { get; set; } public int OrderId { get; set; } public string OrderNo { get; set; } = ""; public string Carrier { get; set; } = "";
        public string TrackingNumber { get; set; } = ""; public string Status { get; set; } = "created"; public bool Simulated { get; set; }
        public decimal Price { get; set; } public string Currency { get; set; } = "EGP"; public string Service { get; set; } = ""; public double WeightKg { get; set; }
        public string ToCity { get; set; } = ""; public string Note { get; set; } = ""; public DateTime CreatedAt { get; set; } = DateTime.UtcNow; public List<Ev> Events { get; set; } = new();
    }
    // normalized statuses: created, picked_up, in_transit, out_for_delivery, delivered, returned, cancelled, exception
    public static readonly string[] Statuses = { "created", "picked_up", "in_transit", "out_for_delivery", "delivered", "returned", "cancelled", "exception" };
    public static readonly Dictionary<string, (string Ar, string En)> StatusLabel = new()
    {
        ["created"] = ("تم إنشاء الشحنة", "Shipment created"), ["picked_up"] = ("تم الاستلام من المورد", "Picked up"), ["in_transit"] = ("في الطريق", "In transit"),
        ["out_for_delivery"] = ("خرجت للتسليم", "Out for delivery"), ["delivered"] = ("تم التسليم", "Delivered"), ["returned"] = ("مرتجعة", "Returned"),
        ["cancelled"] = ("ملغاة", "Cancelled"), ["exception"] = ("مشكلة في الشحن", "Delivery exception"),
    };

    static Field F(string k, string ar, string en, bool secret = false) => new(k, ar, en, secret);
    public static readonly Def[] All =
    {
        new("bosta", "بوسطة", "Bosta", "مصر (داخلي)", "https://docs.bosta.co/", false, new[] { F("apiKey", "مفتاح API", "API key", true), F("pickupCity", "كود مدينة الاستلام (مثل EG-01)", "Pickup city code (e.g. EG-01)"), F("pickupZone", "منطقة الاستلام", "Pickup zone"), F("pickupAddress", "عنوان الاستلام", "Pickup address") }),
        new("aramex", "أرامكس", "Aramex", "مصر ودولي", "https://www.aramex.com/us/en/developers-solution-center/aramex-apis", true, new[] { F("accountNumber", "رقم الحساب", "Account number"), F("accountEntity", "Account entity (مثل CAI)", "Account entity (e.g. CAI)"), F("accountPin", "Account PIN", "Account PIN", true), F("accountCountry", "كود دولة الحساب (EG)", "Account country code (EG)"), F("userName", "اسم المستخدم", "User name"), F("password", "كلمة المرور", "Password", true) }),
        new("dhl", "دي إتش إل إكسبريس", "DHL Express", "دولي", "https://developer.dhl.com/api-reference/dhl-express-mydhl-api", true, new[] { F("apiKey", "API key", "API key"), F("apiSecret", "API secret", "API secret", true), F("accountNumber", "رقم حساب DHL Express", "DHL Express account number") }),
        new("fedex", "فيديكس", "FedEx", "دولي", "https://developer.fedex.com/api/en-us/catalog/rate/docs.html", true, new[] { F("clientId", "API key (Client ID)", "API key (Client ID)"), F("clientSecret", "Secret key", "Secret key", true), F("accountNumber", "رقم حساب FedEx", "FedEx account number") }),
        new("ups", "يو بي إس", "UPS", "دولي", "https://developer.ups.com/api/rating", true, new[] { F("clientId", "Client ID", "Client ID"), F("clientSecret", "Client secret", "Client secret", true), F("accountNumber", "رقم حساب UPS", "UPS account number") }),
    };
    public static Def? Find(string code) => All.FirstOrDefault(d => d.Code == (code ?? "").ToLowerInvariant());

    public static async Task<Cfg> CfgAsync(AppDb db, string code) => await Extras.GetAsync(db, $"carrier.{code}.cfg", new Cfg());
    /// <summary>A carrier runs for real only when it is enabled and every non-optional credential is filled in.</summary>
    public static bool Live(Def d, Cfg c) => c.Enabled && d.Fields.Where(f => f.Secret || f.Key is "apiKey" or "clientId" or "accountNumber" or "userName").All(f => c.Values.TryGetValue(f.Key, out var v) && !string.IsNullOrWhiteSpace(v));

    // ---------------- simulated adapter ----------------
    static int Seed(string s) { unchecked { int h = 17; foreach (var ch in s) h = h * 31 + ch; return Math.Abs(h); } }
    public static List<Rate> SimRates(Def d, Req r)
    {
        var intl = !string.IsNullOrEmpty(r.ToCountry) && !r.ToCountry.Equals("EG", StringComparison.OrdinalIgnoreCase) && !r.ToCountry.Contains("مصر") && !r.ToCountry.Equals("Egypt", StringComparison.OrdinalIgnoreCase);
        var k = 1 + (Seed(d.Code) % 20) / 100m; var w = (decimal)Math.Max(0.5, r.WeightKg);
        return intl
            ? new() { new("Express", Math.Round((900 + 260 * w) * k), "EGP", 3), new("Economy", Math.Round((600 + 170 * w) * k), "EGP", 7) }
            : new() { new("Standard", Math.Round((45 + 8 * w) * k), "EGP", 3), new("Next day", Math.Round((70 + 12 * w) * k), "EGP", 1) };
    }
    /// <summary>Simulated tracking advances with time since creation (every 2 minutes a step) so the flow can be demonstrated.</summary>
    public static void SimAdvance(Shipment s)
    {
        if (s.Status is "delivered" or "cancelled" or "returned") return;
        var steps = new[] { "created", "picked_up", "in_transit", "out_for_delivery", "delivered" };
        var idx = Math.Min(steps.Length - 1, (int)((DateTime.UtcNow - s.CreatedAt).TotalMinutes / 2));
        for (var i = Array.IndexOf(steps, s.Status) + 1; i <= idx; i++) AddEv(s, steps[i], "محاكاة / Simulated");
    }
    public static void AddEv(Shipment s, string status, string note) { s.Status = status; s.Events.Add(new Ev { At = DateTime.UtcNow, Status = status, Note = note }); }

    // ---------------- real adapters ----------------
    static HttpClient Http(IHttpClientFactory f) { var h = f.CreateClient(); h.Timeout = TimeSpan.FromSeconds(25); return h; }
    static async Task<JsonNode?> Send(HttpClient h, HttpMethod m, string url, object? body, Action<HttpRequestMessage>? tweak = null, bool form = false)
    {
        var rq = new HttpRequestMessage(m, url);
        if (body is not null) rq.Content = form ? new FormUrlEncodedContent((Dictionary<string, string>)body) : new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
        tweak?.Invoke(rq);
        using var rs = await h.SendAsync(rq); var txt = await rs.Content.ReadAsStringAsync();
        if (!rs.IsSuccessStatusCode) throw new InvalidOperationException($"{(int)rs.StatusCode}: {(txt.Length > 300 ? txt[..300] : txt)}");
        return string.IsNullOrWhiteSpace(txt) ? null : JsonNode.Parse(txt);
    }
    static string V(Cfg c, string k) => c.Values.TryGetValue(k, out var v) ? v : "";
    static (string first, string last) Split(string n) { var p = (n ?? "").Trim().Split(' ', 2); return (p[0], p.Length > 1 ? p[1] : "-"); }
    static string MapStatus(string raw)
    {
        var s = (raw ?? "").ToLowerInvariant();
        if (s.Contains("deliver") && !s.Contains("out for") && !s.Contains("delivering") && !s.Contains("attempt")) return "delivered";
        if (s.Contains("out for") || s.Contains("delivering") || s.Contains("arrived at customer")) return "out_for_delivery";
        if (s.Contains("return")) return "returned"; if (s.Contains("cancel") || s.Contains("terminat")) return "cancelled";
        if (s.Contains("exception") || s.Contains("lost") || s.Contains("damage") || s.Contains("fail")) return "exception";
        if (s.Contains("pick")) return s.Contains("request") ? "created" : "picked_up";
        if (s.Contains("transit") || s.Contains("hub") || s.Contains("warehouse") || s.Contains("depart") || s.Contains("arrive")) return "in_transit";
        return "created";
    }

    public static async Task<List<Rate>> RatesAsync(IHttpClientFactory hf, Def d, Cfg c, Req r)
    {
        if (!Live(d, c) || !d.HasRates) return SimRates(d, r);
        var h = Http(hf);
        switch (d.Code)
        {
            case "aramex":
            {
                var j = await Send(h, HttpMethod.Post, "https://ws.aramex.net/ShippingAPI.V2/RateCalculator/Service_1_0.svc/json/CalculateRate", new
                {
                    ClientInfo = AramexClient(c), OriginAddress = new { Line1 = "-", City = r.FromCity, CountryCode = V(c, "accountCountry") }, DestinationAddress = new { Line1 = "-", City = r.ToCity, CountryCode = r.ToCountry },
                    ShipmentDetails = new { PaymentType = "P", ProductGroup = r.ToCountry == V(c, "accountCountry") ? "DOM" : "EXP", ProductType = r.ToCountry == V(c, "accountCountry") ? "ONP" : "PPX", ActualWeight = new { Unit = "KG", Value = r.WeightKg }, ChargeableWeight = new { Unit = "KG", Value = r.WeightKg }, NumberOfPieces = r.Pieces }
                });
                var amt = j?["TotalAmount"]?["Value"]?.GetValue<decimal>() ?? 0; var cur = j?["TotalAmount"]?["CurrencyCode"]?.ToString() ?? "EGP";
                return new() { new("Aramex", amt, cur, 0) };
            }
            case "dhl":
            {
                var host = c.TestMode ? "https://express.api.dhl.com/mydhlapi/test" : "https://express.api.dhl.com/mydhlapi";
                var q = $"{host}/rates?accountNumber={V(c, "accountNumber")}&originCountryCode=EG&originCityName={Uri.EscapeDataString(r.FromCity)}&destinationCountryCode={r.ToCountry}&destinationCityName={Uri.EscapeDataString(r.ToCity)}&weight={r.WeightKg}&length=20&width=20&height=20&plannedShippingDate={DateTime.UtcNow.AddDays(1):yyyy-MM-dd}&isCustomsDeclarable=true&unitOfMeasurement=metric";
                var j = await Send(h, HttpMethod.Get, q, null, rq => rq.Headers.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(Encoding.UTF8.GetBytes(V(c, "apiKey") + ":" + V(c, "apiSecret")))));
                return (j?["products"]?.AsArray() ?? new JsonArray()).Select(p => new Rate(p?["productName"]?.ToString() ?? "DHL", p?["totalPrice"]?.AsArray().FirstOrDefault()?["price"]?.GetValue<decimal>() ?? 0, p?["totalPrice"]?.AsArray().FirstOrDefault()?["priceCurrency"]?.ToString() ?? "EGP", 0)).ToList();
            }
            case "fedex":
            {
                var host = c.TestMode ? "https://apis-sandbox.fedex.com" : "https://apis.fedex.com"; var tok = await FedexToken(h, host, c);
                var j = await Send(h, HttpMethod.Post, host + "/rate/v1/rates/quotes", new
                {
                    accountNumber = new { value = V(c, "accountNumber") }, requestedShipment = new { shipper = new { address = new { city = r.FromCity, countryCode = "EG" } }, recipient = new { address = new { city = r.ToCity, countryCode = r.ToCountry } }, pickupType = "DROPOFF_AT_FEDEX_LOCATION", rateRequestType = new[] { "ACCOUNT" }, requestedPackageLineItems = new[] { new { weight = new { units = "KG", value = r.WeightKg } } } }
                }, rq => { rq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", tok); });
                return (j?["output"]?["rateReplyDetails"]?.AsArray() ?? new JsonArray()).Select(p => new Rate(p?["serviceName"]?.ToString() ?? "FedEx", p?["ratedShipmentDetails"]?.AsArray().FirstOrDefault()?["totalNetCharge"]?.GetValue<decimal>() ?? 0, p?["ratedShipmentDetails"]?.AsArray().FirstOrDefault()?["currency"]?.ToString() ?? "USD", 0)).ToList();
            }
            case "ups":
            {
                var host = c.TestMode ? "https://wwwcie.ups.com" : "https://onlinetools.ups.com"; var tok = await UpsToken(h, host, c);
                var j = await Send(h, HttpMethod.Post, host + "/api/rating/v2409/Shop", new
                {
                    RateRequest = new { Shipment = new { Shipper = new { ShipperNumber = V(c, "accountNumber"), Address = new { City = r.FromCity, CountryCode = "EG" } }, ShipTo = new { Address = new { City = r.ToCity, CountryCode = r.ToCountry } }, ShipFrom = new { Address = new { City = r.FromCity, CountryCode = "EG" } }, Package = new[] { new { PackagingType = new { Code = "02" }, PackageWeight = new { UnitOfMeasurement = new { Code = "KGS" }, Weight = r.WeightKg.ToString("0.0") } } } } }
                }, rq => rq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", tok));
                return (j?["RateResponse"]?["RatedShipment"]?.AsArray() ?? new JsonArray()).Select(p => new Rate("UPS " + p?["Service"]?["Code"], decimal.TryParse(p?["TotalCharges"]?["MonetaryValue"]?.ToString(), System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out var v) ? v : 0, p?["TotalCharges"]?["CurrencyCode"]?.ToString() ?? "USD", 0)).ToList();
            }
        }
        return SimRates(d, r);
    }

    static object AramexClient(Cfg c) => new { UserName = V(c, "userName"), Password = V(c, "password"), Version = "v1.0", AccountNumber = V(c, "accountNumber"), AccountPin = V(c, "accountPin"), AccountEntity = V(c, "accountEntity"), AccountCountryCode = V(c, "accountCountry") };
    static async Task<string> FedexToken(HttpClient h, string host, Cfg c) => (await Send(h, HttpMethod.Post, host + "/oauth/token", new Dictionary<string, string> { ["grant_type"] = "client_credentials", ["client_id"] = V(c, "clientId"), ["client_secret"] = V(c, "clientSecret") }, null, true))?["access_token"]?.ToString() ?? throw new InvalidOperationException("no token");
    static async Task<string> UpsToken(HttpClient h, string host, Cfg c) => (await Send(h, HttpMethod.Post, host + "/security/v1/oauth/token", new Dictionary<string, string> { ["grant_type"] = "client_credentials" }, rq => rq.Headers.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(Encoding.UTF8.GetBytes(V(c, "clientId") + ":" + V(c, "clientSecret")))), true))?["access_token"]?.ToString() ?? throw new InvalidOperationException("no token");

    /// <summary>Creates the shipment at the carrier (or simulated). Returns the tracking number.</summary>
    public static async Task<(string tn, string service)> CreateAsync(IHttpClientFactory hf, Def d, Cfg c, Req r, int id)
    {
        if (!Live(d, c)) return ($"SIM-{d.Code.ToUpperInvariant()}-{100000 + id * 37 + Seed(r.OrderNo) % 900}", "Simulated");
        var h = Http(hf); var (fn, ln) = Split(r.Name);
        switch (d.Code)
        {
            case "bosta":
            {
                var host = c.TestMode ? "https://stg-app.bosta.co" : "https://app.bosta.co";
                var j = await Send(h, HttpMethod.Post, host + "/api/v2/deliveries?apiVersion=1", new
                {
                    type = 10, cod = r.Cod, businessReference = r.OrderNo, notes = r.Description,
                    receiver = new { firstName = fn, lastName = ln, phone = r.Phone, email = r.Email },
                    dropOffAddress = new { city = r.ToCity, firstLine = r.Address }, pickupAddress = new { city = V(c, "pickupCity"), zone = V(c, "pickupZone"), firstLine = V(c, "pickupAddress") },
                    specs = new { packageDetails = new { itemsCount = r.Pieces, description = r.Description, weight = r.WeightKg } }
                }, rq => rq.Headers.TryAddWithoutValidation("Authorization", V(c, "apiKey")));
                return (j?["trackingNumber"]?.ToString() ?? j?["data"]?["trackingNumber"]?.ToString() ?? throw new InvalidOperationException("no tracking number in reply"), "Bosta");
            }
            case "aramex":
            {
                var j = await Send(h, HttpMethod.Post, "https://ws.aramex.net/ShippingAPI.V2/Shipping/Service_1_0.svc/json/CreateShipments", new
                {
                    ClientInfo = AramexClient(c), LabelInfo = new { ReportID = 9201, ReportType = "URL" },
                    Shipments = new[] { new { Reference1 = r.OrderNo, Shipper = new { Reference1 = r.OrderNo, AccountNumber = V(c, "accountNumber"), PartyAddress = new { Line1 = "-", City = r.FromCity, CountryCode = V(c, "accountCountry") }, Contact = new { PersonName = "Exeu", PhoneNumber1 = "-", CellPhone = "-", EmailAddress = "support@exeu.example", CompanyName = "Exeu" } },
                        Consignee = new { PartyAddress = new { Line1 = r.Address, City = r.ToCity, CountryCode = r.ToCountry }, Contact = new { PersonName = r.Name, PhoneNumber1 = r.Phone, CellPhone = r.Phone, EmailAddress = r.Email, CompanyName = r.Name } },
                        ShippingDateTime = $"/Date({DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()})/", DueDate = $"/Date({DateTimeOffset.UtcNow.AddDays(3).ToUnixTimeMilliseconds()})/",
                        Details = new { Dimensions = (object?)null, ActualWeight = new { Unit = "KG", Value = r.WeightKg }, ChargeableWeight = new { Unit = "KG", Value = r.WeightKg }, DescriptionOfGoods = r.Description, GoodsOriginCountry = "EG", NumberOfPieces = r.Pieces, ProductGroup = r.ToCountry == V(c, "accountCountry") ? "DOM" : "EXP", ProductType = r.ToCountry == V(c, "accountCountry") ? "ONP" : "PPX", PaymentType = "P" } } }
                });
                var s = j?["Shipments"]?.AsArray().FirstOrDefault();
                return (s?["ID"]?.ToString() ?? throw new InvalidOperationException(j?["Notifications"]?.ToJsonString() ?? "no shipment id"), "Aramex");
            }
            case "dhl":
            {
                var host = c.TestMode ? "https://express.api.dhl.com/mydhlapi/test" : "https://express.api.dhl.com/mydhlapi";
                var j = await Send(h, HttpMethod.Post, host + "/shipments", new
                {
                    plannedShippingDateAndTime = DateTime.UtcNow.AddDays(1).ToString("yyyy-MM-dd'T'10:00:00 'GMT+02:00'"), pickup = new { isRequested = false }, productCode = "P",
                    accounts = new[] { new { typeCode = "shipper", number = V(c, "accountNumber") } },
                    customerDetails = new { shipperDetails = new { postalAddress = new { cityName = r.FromCity, countryCode = "EG", addressLine1 = "-" }, contactInformation = new { fullName = "Exeu", companyName = "Exeu", phone = "-", email = "support@exeu.example" } }, receiverDetails = new { postalAddress = new { cityName = r.ToCity, countryCode = r.ToCountry, addressLine1 = r.Address }, contactInformation = new { fullName = r.Name, companyName = r.Name, phone = r.Phone, email = r.Email } } },
                    content = new { packages = new[] { new { weight = r.WeightKg, dimensions = new { length = 20, width = 20, height = 20 } } }, isCustomsDeclarable = true, declaredValue = 100, declaredValueCurrency = "EGP", description = r.Description, unitOfMeasurement = "metric" }
                }, rq => rq.Headers.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(Encoding.UTF8.GetBytes(V(c, "apiKey") + ":" + V(c, "apiSecret")))));
                return (j?["shipmentTrackingNumber"]?.ToString() ?? throw new InvalidOperationException("no tracking number in reply"), "DHL Express");
            }
            case "fedex":
            {
                var host = c.TestMode ? "https://apis-sandbox.fedex.com" : "https://apis.fedex.com"; var tok = await FedexToken(h, host, c);
                var j = await Send(h, HttpMethod.Post, host + "/ship/v1/shipments", new
                {
                    labelResponseOptions = "URL", accountNumber = new { value = V(c, "accountNumber") },
                    requestedShipment = new { shipper = new { contact = new { personName = "Exeu", phoneNumber = "0000000000" }, address = new { streetLines = new[] { "-" }, city = r.FromCity, countryCode = "EG" } }, recipients = new[] { new { contact = new { personName = r.Name, phoneNumber = r.Phone }, address = new { streetLines = new[] { r.Address }, city = r.ToCity, countryCode = r.ToCountry } } }, shipDatestamp = DateTime.UtcNow.ToString("yyyy-MM-dd"), serviceType = "INTERNATIONAL_PRIORITY", packagingType = "YOUR_PACKAGING", pickupType = "DROPOFF_AT_FEDEX_LOCATION", blockInsightVisibility = false, shippingChargesPayment = new { paymentType = "SENDER" }, labelSpecification = new { imageType = "PDF", labelStockType = "PAPER_85X11_TOP_HALF_LABEL" }, requestedPackageLineItems = new[] { new { weight = new { units = "KG", value = r.WeightKg } } } }
                }, rq => rq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", tok));
                return (j?["output"]?["transactionShipments"]?.AsArray().FirstOrDefault()?["masterTrackingNumber"]?.ToString() ?? throw new InvalidOperationException("no tracking number in reply"), "FedEx");
            }
            case "ups":
            {
                var host = c.TestMode ? "https://wwwcie.ups.com" : "https://onlinetools.ups.com"; var tok = await UpsToken(h, host, c);
                var j = await Send(h, HttpMethod.Post, host + "/api/shipments/v2409/ship", new
                {
                    ShipmentRequest = new { Shipment = new { Description = r.Description, Shipper = new { Name = "Exeu", ShipperNumber = V(c, "accountNumber"), Phone = new { Number = "0000000000" }, Address = new { AddressLine = new[] { "-" }, City = r.FromCity, CountryCode = "EG" } }, ShipTo = new { Name = r.Name, Phone = new { Number = r.Phone }, Address = new { AddressLine = new[] { r.Address }, City = r.ToCity, CountryCode = r.ToCountry } }, PaymentInformation = new { ShipmentCharge = new { Type = "01", BillShipper = new { AccountNumber = V(c, "accountNumber") } } }, Service = new { Code = "65" }, Package = new { Packaging = new { Code = "02" }, PackageWeight = new { UnitOfMeasurement = new { Code = "KGS" }, Weight = r.WeightKg.ToString("0.0") } } }, LabelSpecification = new { LabelImageFormat = new { Code = "GIF" } } }
                }, rq => rq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", tok));
                return (j?["ShipmentResponse"]?["ShipmentResults"]?["ShipmentIdentificationNumber"]?.ToString() ?? throw new InvalidOperationException("no tracking number in reply"), "UPS");
            }
        }
        throw new InvalidOperationException("unknown carrier");
    }

    /// <summary>Reads the current status from the carrier and appends new events. Simulated shipments advance with time.</summary>
    public static async Task TrackAsync(IHttpClientFactory hf, Def d, Cfg c, Shipment s)
    {
        if (s.Simulated || !Live(d, c)) { if (s.Simulated) SimAdvance(s); return; }
        var h = Http(hf); string raw = s.Status;
        switch (d.Code)
        {
            case "bosta":
            {
                var host = c.TestMode ? "https://stg-app.bosta.co" : "https://app.bosta.co";
                var j = await Send(h, HttpMethod.Post, host + "/api/v2/deliveries/search", new { trackingNumbers = s.TrackingNumber }, rq => rq.Headers.TryAddWithoutValidation("Authorization", V(c, "apiKey")));
                var first = j?["deliveries"]?.AsArray().FirstOrDefault() ?? j?["data"]?["deliveries"]?.AsArray().FirstOrDefault();
                raw = first?["state"]?["value"]?.ToString() ?? first?["state"]?.ToString() ?? raw; break;
            }
            case "aramex":
            {
                var j = await Send(h, HttpMethod.Post, "https://ws.aramex.net/ShippingAPI.V2/Tracking/Service_1_0.svc/json/TrackShipments", new { ClientInfo = AramexClient(c), Shipments = new[] { s.TrackingNumber }, GetLastTrackingUpdateOnly = true });
                raw = j?["TrackingResults"]?.AsArray().FirstOrDefault()?["Value"]?.AsArray().FirstOrDefault()?["UpdateDescription"]?.ToString() ?? raw; break;
            }
            case "dhl":
            {
                var host = c.TestMode ? "https://express.api.dhl.com/mydhlapi/test" : "https://express.api.dhl.com/mydhlapi";
                var j = await Send(h, HttpMethod.Get, $"{host}/shipments/{s.TrackingNumber}/tracking", null, rq => rq.Headers.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(Encoding.UTF8.GetBytes(V(c, "apiKey") + ":" + V(c, "apiSecret")))));
                raw = j?["shipments"]?.AsArray().FirstOrDefault()?["events"]?.AsArray().LastOrDefault()?["description"]?.ToString() ?? raw; break;
            }
            case "fedex":
            {
                var host = c.TestMode ? "https://apis-sandbox.fedex.com" : "https://apis.fedex.com"; var tok = await FedexToken(h, host, c);
                var j = await Send(h, HttpMethod.Post, host + "/track/v1/trackingnumbers", new { includeDetailedScans = false, trackingInfo = new[] { new { trackingNumberInfo = new { trackingNumber = s.TrackingNumber } } } }, rq => rq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", tok));
                raw = j?["output"]?["completeTrackResults"]?.AsArray().FirstOrDefault()?["trackResults"]?.AsArray().FirstOrDefault()?["latestStatusDetail"]?["statusByLocale"]?.ToString() ?? raw; break;
            }
            case "ups":
            {
                var host = c.TestMode ? "https://wwwcie.ups.com" : "https://onlinetools.ups.com"; var tok = await UpsToken(h, host, c);
                var j = await Send(h, HttpMethod.Get, $"{host}/api/track/v1/details/{s.TrackingNumber}", null, rq => { rq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", tok); rq.Headers.TryAddWithoutValidation("transId", Guid.NewGuid().ToString()); rq.Headers.TryAddWithoutValidation("transactionSrc", "exeu"); });
                raw = j?["trackResponse"]?["shipment"]?.AsArray().FirstOrDefault()?["package"]?.AsArray().FirstOrDefault()?["currentStatus"]?["description"]?.ToString() ?? raw; break;
            }
        }
        var st = MapStatus(raw); if (st != s.Status) AddEv(s, st, raw);
    }

    // ---------------- storage + order sync ----------------
    public static async Task<List<Shipment>> ListAsync(AppDb db)
    {
        var rows = await db.Settings.AsNoTracking().Where(x => x.Key.StartsWith("shipment.") && x.Key != "shipment.seq").ToListAsync();
        var l = new List<Shipment>(); foreach (var r in rows) { try { var s = JsonSerializer.Deserialize<Shipment>(r.Value, Extras.J); if (s is not null) l.Add(s); } catch { } }
        return l.OrderByDescending(x => x.Id).ToList();
    }
    public static Task<Shipment?> GetAsync(AppDb db, int id) => Extras.GetAsync<Shipment?>(db, "shipment." + id, null);
    public static async Task<int> NextIdAsync(AppDb db) { var n = await Extras.GetAsync(db, "shipment.seq", 0) + 1; await Extras.SetAsync(db, "shipment.seq", n); return n; }
    /// <summary>Copies tracking number and stage to the order so buyer and supplier screens show it.</summary>
    public static async Task SyncOrderAsync(AppDb db, Shipment s)
    {
        var o = await db.Orders.FirstOrDefaultAsync(x => x.Id == s.OrderId); if (o is null) return;
        o.TrackingNumber = s.TrackingNumber; o.TrackingStage = StatusLabel.TryGetValue(s.Status, out var l) ? l.En : s.Status;
        if (s.Status == "delivered") o.Status = OrderStatus.Delivered; else if (o.Status is OrderStatus.Paid or OrderStatus.InProduction && s.Status != "cancelled") o.Status = OrderStatus.Shipped;
        await db.SaveChangesAsync();
    }
}
