using Exeu.Api.Data;
using Exeu.Api.Domain;
using Exeu.Api.Dtos;
using Exeu.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Exeu.Api.Controllers;

[ApiController, Authorize, Route("api/buyer")]
public class BuyerController(AppDb db, Mailer mail) : ControllerBase
{
    private int Uid => User.UserId();

    // ---- cart & checkout ----
    [HttpGet("cart")]
    public async Task<object> Cart()
    {
        var items = await db.CartItems.Include(c => c.Product).ThenInclude(p => p!.Supplier).Where(c => c.UserId == Uid).ToListAsync();
        return new { items = items.Select(c => new { c.Id, c.Quantity, product = CatalogController.Map(c.Product!) }), total = items.Sum(c => c.Quantity * c.Product!.PriceMin) };
    }

    [HttpPost("cart")]
    public async Task<IActionResult> AddToCart(CartAdd r)
    {
        if (r.Quantity < 1) return BadRequest(new { error = Txt.Pick(Request, "الكمية يجب أن تكون 1 على الأقل.", "Quantity must be at least 1.") });
        var p = await db.Products.FindAsync(r.ProductId);
        if (p is null) return NotFound();
        var existing = await db.CartItems.FirstOrDefaultAsync(c => c.UserId == Uid && c.ProductId == r.ProductId);
        if (existing is null) db.CartItems.Add(new CartItem { UserId = Uid, ProductId = r.ProductId, Quantity = r.Quantity });
        else existing.Quantity = r.Quantity;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("cart/{id:int}")]
    public async Task<IActionResult> RemoveFromCart(int id)
    {
        var c = await db.CartItems.FirstOrDefaultAsync(x => x.Id == id && x.UserId == Uid);
        if (c is null) return NotFound();
        db.CartItems.Remove(c); await db.SaveChangesAsync(); return NoContent();
    }

    static string? Validate(OrderInfoIn? i, bool en)
    {
        if (i is null) return en ? "Checkout details are required." : "بيانات إتمام الطلب مطلوبة.";
        if (string.IsNullOrWhiteSpace(i.FullName) || i.FullName.Trim().Length < 2) return en ? "Enter your full name." : "اكتب الاسم بالكامل.";
        if (string.IsNullOrWhiteSpace(i.Phone) || i.Phone.Count(char.IsDigit) < 7) return en ? "Enter a valid phone number." : "اكتب رقم هاتف صحيح.";
        if (string.IsNullOrWhiteSpace(i.Email) || !i.Email.Contains('@') || !i.Email.Contains('.')) return en ? "Enter a valid email." : "اكتب بريدًا إلكترونيًا صحيحًا.";
        if (string.IsNullOrWhiteSpace(i.Address) || i.Address.Trim().Length < 6) return en ? "Enter your full address." : "اكتب العنوان بالكامل.";
        return null;
    }

    OrderInfo MakeInfo(OrderInfoIn i) => new() { FullName = i.FullName!.Trim(), Phone = i.Phone!.Trim(), Email = i.Email!.Trim(), Address = i.Address!.Trim(), Lat = i.Lat, Lng = i.Lng, Note = (i.Note ?? "").Trim(), Payment = string.IsNullOrWhiteSpace(i.Payment) ? "cod" : i.Payment!, Options = (i.Options ?? "").Trim() };

    async Task<object> Save(List<Order> orders, OrderInfoIn info)
    {
        db.Orders.AddRange(orders);
        await db.SaveChangesAsync();
        foreach (var o in orders) { var oi = MakeInfo(info); oi.OrderId = o.Id; db.OrderInfos.Add(oi); }
        await db.SaveChangesAsync();
        try { var o0 = orders[0]; mail.Notify($"New order {string.Join(", ", orders.Select(o => o.Number))}", $"{info.FullName} / {info.Phone} / {info.Email}\n{info.Address}\n{info.Note}"); } catch { }
        return new { orders = orders.Select(o => new { o.Id, o.Number, o.Total }) };
    }

    /// <summary>Creates one order per supplier from the cart (Trade Assurance on by default).</summary>
    [HttpPost("checkout")]
    public async Task<ActionResult<object>> Checkout(CheckoutRequest r)
    {
        var items = await db.CartItems.Include(c => c.Product).Where(c => c.UserId == Uid).ToListAsync();
        if (items.Count == 0) return BadRequest(new { error = Txt.Pick(Request, "السلة فارغة.", "Cart is empty.") });
        var bad = Validate(r.Info, Txt.En(Request)); if (bad is not null) return BadRequest(new { error = bad });
        if (r.AddressId is not null && !await db.Addresses.AnyAsync(a => a.Id == r.AddressId && a.UserId == Uid)) return BadRequest(new { error = Txt.Pick(Request, "عنوان غير معروف.", "Unknown address.") });
        var orders = new List<Order>();
        foreach (var g in items.GroupBy(i => i.Product!.SupplierId))
        {
            var o = new Order { BuyerId = Uid, SupplierId = g.Key, Status = PayStatus(r.Info), AddressId = r.AddressId, Number = $"EX-{20000 + await db.Orders.CountAsync() + orders.Count + 1}" };
            foreach (var i in g) o.Items.Add(new OrderItem { ProductId = i.ProductId, Quantity = i.Quantity, UnitPrice = i.Product!.PriceMin });
            o.Total = o.Items.Sum(i => i.Quantity * i.UnitPrice);
            orders.Add(o);
        }
        var cerr = await Extras.ApplyCouponAsync(db, r.Coupon, Uid, r.Info!.Email, orders, Txt.En(Request)); if (cerr is not null) return BadRequest(new { error = cerr });
        db.CartItems.RemoveRange(items);
        return await Save(orders, r.Info!);
    }

    /// <summary>Buy now: one product, straight to an order (payment is simulated).</summary>
    [HttpPost("buy-now")]
    public async Task<ActionResult<object>> BuyNow(BuyNowRequest r)
    {
        var bad = Validate(r.Info, Txt.En(Request)); if (bad is not null) return BadRequest(new { error = bad });
        var p = await db.Products.FindAsync(r.ProductId);
        if (p is null) return NotFound();
        var o = new Order { BuyerId = Uid, SupplierId = p.SupplierId, Status = PayStatus(r.Info), Number = $"EX-{20000 + await db.Orders.CountAsync() + 1}" };
        o.Items.Add(new OrderItem { ProductId = p.Id, Quantity = r.Quantity, UnitPrice = p.PriceMin });
        o.Total = r.Quantity * p.PriceMin;
        var cerr = await Extras.ApplyCouponAsync(db, r.Coupon, Uid, r.Info!.Email, new List<Order> { o }, Txt.En(Request)); if (cerr is not null) return BadRequest(new { error = cerr });
        return await Save(new List<Order> { o }, r.Info!);
    }

    /// <summary>Transfer screenshot for Vodafone Cash / bank transfer / InstaPay orders. Image only, up to 6 MB. The URL is stored in the order note by the site and shown to the admin next to the order.</summary>
    [HttpPost("payment-proof"), RequestSizeLimit(7_000_000)]
    public async Task<IActionResult> PaymentProof(IFormFile file)
    {
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (file.Length == 0 || file.Length > 6_000_000 || ext is not (".png" or ".jpg" or ".jpeg" or ".webp")) return BadRequest(new { error = Txt.Pick(Request, "ارفع صورة PNG أو JPG لحد 6 ميجا.", "Upload a PNG or JPG image up to 6 MB.") });
        var dir = Path.Combine(AppContext.BaseDirectory, "App_Data", "uploads"); Directory.CreateDirectory(dir);
        var name = Guid.NewGuid().ToString("N") + ext;
        await using (var fs = System.IO.File.Create(Path.Combine(dir, name))) await file.CopyToAsync(fs);
        return Ok(new { url = "/api/uploads/" + name });
    }

    // Cash on delivery, bank transfer and letter of credit are not paid yet; only (simulated) escrow counts as paid.
    private static OrderStatus PayStatus(OrderInfoIn? i) => string.Equals(i?.Payment, "escrow", StringComparison.OrdinalIgnoreCase) ? OrderStatus.Paid : OrderStatus.Pending;

    [HttpGet("orders/{id:int}")]
    public async Task<ActionResult<object>> OrderDetail(int id)
    {
        var o = await db.Orders.Include(x => x.Supplier).Include(x => x.Items).ThenInclude(i => i.Product).FirstOrDefaultAsync(x => x.Id == id && x.BuyerId == Uid);
        if (o is null) return NotFound();
        var info = await db.OrderInfos.FirstOrDefaultAsync(i => i.OrderId == id);
        return new { o.Id, o.Number, status = o.Status.ToString(), o.Total, o.CreatedAt, supplier = o.Supplier!.CompanyNameEn, supplierAr = o.Supplier.CompanyNameAr, info,
            lines = o.Items.Select(i => new { i.ProductId, i.Product!.TitleEn, i.Product.TitleAr, i.Product.ImageUrl, i.Quantity, i.UnitPrice }) };
    }

    // ---- reviews (held for admin approval) ----
    [HttpPost("reviews")]
    public async Task<IActionResult> CreateReview(ReviewCreate r)
    {
        if (r.Rating is < 1 or > 5) return BadRequest(new { error = Txt.Pick(Request, "اختر تقييمًا من 1 إلى 5.", "Choose a rating from 1 to 5.") });
        if (string.IsNullOrWhiteSpace(r.Body) || r.Body.Trim().Length < 5) return BadRequest(new { error = Txt.Pick(Request, "اكتب تقييمًا قصيرًا.", "Write a short review.") });
        if (!await db.Products.AnyAsync(p => p.Id == r.ProductId)) return NotFound();
        var me = await db.Users.FindAsync(Uid);
        db.Reviews.Add(new Review { ProductId = r.ProductId, UserId = Uid, AuthorName = me?.FullName ?? "", Rating = r.Rating, Title = (r.Title ?? "").Trim(), Body = r.Body!.Trim() });
        await db.SaveChangesAsync();
        return NoContent();
    }

    // ---- orders ----
    [HttpGet("orders")]
    public async Task<object> Orders()
    {
        var list = await db.Orders.Include(o => o.Supplier).Include(o => o.Items).ThenInclude(i => i.Product).Where(o => o.BuyerId == Uid).OrderByDescending(o => o.CreatedAt).ToListAsync();
        return new
        {
            counts = new { all = list.Count, inProduction = list.Count(o => o.Status == OrderStatus.InProduction), shipped = list.Count(o => o.Status == OrderStatus.Shipped), delivered = list.Count(o => o.Status == OrderStatus.Delivered) },
            items = list.Select(o => new { o.Id, o.Number, status = o.Status.ToString(), o.Total, o.Currency, o.CreatedAt, o.TrackingNumber, o.TrackingStage, supplier = o.Supplier!.CompanyNameEn, supplierAr = o.Supplier.CompanyNameAr,
                lines = o.Items.Select(i => new { i.Product!.TitleEn, i.Product.TitleAr, i.Quantity, i.UnitPrice }), info = db.OrderInfos.Where(x => x.OrderId == o.Id).Select(x => new { x.FullName, x.Phone, x.Email, x.Address, x.Note, x.Payment }).FirstOrDefault() }),
        };
    }

    [HttpGet("orders/{id:int}/tracking")]
    public async Task<ActionResult<object>> Tracking(int id)
    {
        var o = await db.Orders.FirstOrDefaultAsync(x => x.Id == id && x.BuyerId == Uid);
        if (o is null) return NotFound();
        var sh = (await Carriers.ListAsync(db)).FirstOrDefault(x => x.OrderId == o.Id);
        return new { o.Number, status = o.Status.ToString(), o.TrackingNumber, o.TrackingStage, carrier = sh?.Carrier, simulated = sh?.Simulated, shipmentStatus = sh?.Status, events = sh?.Events };
    }

    // ---- RFQs ----
    [HttpPost("rfqs")]
    public async Task<ActionResult<object>> CreateRfq(RfqCreate r)
    {
        if (string.IsNullOrWhiteSpace(r.Title) || r.Quantity < 1) return BadRequest(new { error = Txt.Pick(Request, "العنوان والكمية مطلوبان.", "Title and quantity are required.") });
        var rfq = new Rfq { BuyerId = Uid, Title = r.Title.Trim(), Quantity = r.Quantity, Unit = r.Unit, Details = r.Details ?? "", DestinationCountry = r.DestinationCountry ?? "", CategoryId = r.CategoryId };
        db.Rfqs.Add(rfq); await db.SaveChangesAsync();
        if (!string.IsNullOrWhiteSpace(r.Name) || !string.IsNullOrWhiteSpace(r.Phone) || !string.IsNullOrWhiteSpace(r.Email))
        {
            var contact = System.Text.Json.JsonSerializer.Serialize(new { name = r.Name ?? "", phone = r.Phone ?? "", email = r.Email ?? "" });
            var cs = await db.Settings.FirstOrDefaultAsync(x => x.Key == "rfq.contact." + rfq.Id);
            if (cs is null) db.Settings.Add(new PlatformSetting { Key = "rfq.contact." + rfq.Id, Value = contact }); else cs.Value = contact;
            await db.SaveChangesAsync();
        }
        var u = await db.Users.FindAsync(Uid); mail.Notify($"New RFQ: {rfq.Title}", $"Buyer: {u?.FullName} <{u?.Email}>\nContact: {r.Name} / {r.Phone} / {r.Email}\nProduct: {rfq.Title}\nQuantity: {rfq.Quantity} {rfq.Unit}\nDestination: {rfq.DestinationCountry}\n\n{rfq.Details}", u?.Email);
        return new { rfq.Id };
    }

    [HttpGet("rfqs")]
    public async Task<object> MyRfqs() =>
        await db.Rfqs.Include(r => r.Quotes).Where(r => r.BuyerId == Uid).OrderByDescending(r => r.CreatedAt)
            .Select(r => new { r.Id, r.Title, r.Quantity, r.Unit, status = r.Status.ToString(), r.CreatedAt, quotes = r.Quotes.Count }).ToListAsync();

    [HttpGet("rfqs/{id:int}/quotes")]
    public async Task<ActionResult<object>> Quotes(int id)
    {
        if (!await db.Rfqs.AnyAsync(r => r.Id == id && r.BuyerId == Uid)) return NotFound();
        var acc = await db.Settings.Where(s => s.Key == "rfq.accepted." + id).Select(s => s.Value).FirstOrDefaultAsync();
        var accId = int.TryParse(acc, out var ai) ? ai : 0;
        return await db.RfqQuotes.Include(q => q.Supplier).Where(q => q.RfqId == id).Select(q => new { q.Id, q.UnitPrice, q.LeadTimeDays, q.Note, supplier = q.Supplier!.CompanyNameEn, q.SupplierId, accepted = q.Id == accId }).ToListAsync();
    }

    [HttpPost("rfqs/{id:int}/quotes/{quoteId:int}/accept")]
    public async Task<IActionResult> AcceptQuote(int id, int quoteId)
    {
        var rfq = await db.Rfqs.FirstOrDefaultAsync(r => r.Id == id && r.BuyerId == Uid);
        if (rfq is null) return NotFound();
        if (rfq.Status is RfqStatus.Flagged) return BadRequest(new { error = Txt.Pick(Request, "هذا الطلب قيد المراجعة.", "This request is under review.") });
        if (await db.Settings.AnyAsync(s => s.Key == "rfq.accepted." + id)) return Conflict(new { error = Txt.Pick(Request, "تم قبول عرض بالفعل لهذا الطلب.", "A quote was already accepted for this request.") });
        var q = await db.RfqQuotes.Include(x => x.Supplier).FirstOrDefaultAsync(x => x.Id == quoteId && x.RfqId == id);
        if (q is null) return NotFound();
        db.Settings.Add(new PlatformSetting { Key = "rfq.accepted." + id, Value = quoteId.ToString() });
        rfq.Status = RfqStatus.Closed;
        await db.SaveChangesAsync();
        mail.Notify("RFQ #" + id + " quote accepted", "RFQ: " + rfq.Title + "\nAccepted quote #" + quoteId + " from supplier: " + q.Supplier?.CompanyNameEn + "\nPrice: " + q.UnitPrice);
        return NoContent();
    }

    // ---- messages ----
    [HttpGet("conversations")]
    public async Task<object> Conversations() =>
        await db.Conversations.Include(c => c.Supplier).Where(c => c.BuyerId == Uid).OrderByDescending(c => c.UpdatedAt)
            .Select(c => new { c.Id, supplier = c.Supplier!.CompanyNameEn, supplierAr = c.Supplier.CompanyNameAr, c.UpdatedAt, last = c.Messages.OrderByDescending(m => m.SentAt).Select(m => m.Body).FirstOrDefault() }).ToListAsync();

    [HttpGet("conversations/{id:int}")]
    public async Task<ActionResult<object>> Conversation(int id)
    {
        var c = await db.Conversations.Include(x => x.Messages).FirstOrDefaultAsync(x => x.Id == id && x.BuyerId == Uid);
        if (c is null) return NotFound();
        return c.Messages.OrderBy(m => m.SentAt).Select(m => new { m.Id, m.Body, m.SentAt, mine = m.SenderUserId == Uid }).ToList();
    }

    [HttpPost("messages")]
    public async Task<ActionResult<object>> Send(SendMessage r)
    {
        if (string.IsNullOrWhiteSpace(r.Body)) return BadRequest(new { error = Txt.Pick(Request, "الرسالة فارغة.", "Message is empty.") });
        Conversation? c = r.ConversationId is not null ? await db.Conversations.FirstOrDefaultAsync(x => x.Id == r.ConversationId && x.BuyerId == Uid) : null;
        if (c is null)
        {
            if (r.SupplierId is null || !await db.Suppliers.AnyAsync(s => s.Id == r.SupplierId)) return BadRequest(new { error = Txt.Pick(Request, "مورد غير معروف.", "Unknown supplier.") });
            c = await db.Conversations.FirstOrDefaultAsync(x => x.BuyerId == Uid && x.SupplierId == r.SupplierId) ?? db.Conversations.Add(new Conversation { BuyerId = Uid, SupplierId = r.SupplierId.Value }).Entity;
        }
        c.Messages.Add(new Message { SenderUserId = Uid, Body = r.Body.Trim() });
        c.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        var bu = await db.Users.FindAsync(Uid); var sup = await db.Suppliers.FindAsync(c.SupplierId);
        mail.Notify($"Chat message from buyer {bu?.FullName}", $"Buyer: {bu?.FullName} <{bu?.Email}>\nTo supplier: {sup?.CompanyNameEn}\nConversation #{c.Id}\n\n{r.Body.Trim()}", bu?.Email);
        var pref = await db.Settings.FirstOrDefaultAsync(x => x.Key == "notify.s" + c.SupplierId);
        if (pref is not null && pref.Value != "none")
        {
            // Simulated supplier notification (no email/WhatsApp provider is connected): recorded so the supplier can see it was triggered.
            db.Settings.Add(new PlatformSetting { Key = $"notiflog.s{c.SupplierId}.{DateTime.UtcNow.Ticks}", Value = $"{pref.Value}|New message from {bu?.FullName} (conversation #{c.Id})" });
            await db.SaveChangesAsync();
        }
        return new { c.Id };
    }

    // ---- saved suppliers, addresses, payments ----
    [HttpGet("saved-suppliers")]
    public async Task<object> Saved() => await db.SavedSuppliers.Include(s => s.Supplier).Where(s => s.UserId == Uid)
        .Select(s => new { s.Id, s.SupplierId, s.Supplier!.CompanyNameEn, s.Supplier.CompanyNameAr, s.Supplier.City, s.Supplier.Verified }).ToListAsync();

    [HttpPost("saved-suppliers/{supplierId:int}")]
    public async Task<IActionResult> Save(int supplierId)
    {
        if (!await db.Suppliers.AnyAsync(s => s.Id == supplierId)) return NotFound();
        if (!await db.SavedSuppliers.AnyAsync(s => s.UserId == Uid && s.SupplierId == supplierId)) { db.SavedSuppliers.Add(new SavedSupplier { UserId = Uid, SupplierId = supplierId }); await db.SaveChangesAsync(); }
        return NoContent();
    }

    [HttpDelete("saved-suppliers/{supplierId:int}")]
    public async Task<IActionResult> Unsave(int supplierId)
    {
        var s = await db.SavedSuppliers.FirstOrDefaultAsync(x => x.UserId == Uid && x.SupplierId == supplierId);
        if (s is not null) { db.SavedSuppliers.Remove(s); await db.SaveChangesAsync(); }
        return NoContent();
    }

    [HttpGet("addresses")]
    public async Task<object> Addresses() => await db.Addresses.Where(a => a.UserId == Uid).ToListAsync();

    [HttpPost("addresses")]
    public async Task<object> AddAddress(AddressUpsert r)
    {
        if (r.IsDefault) foreach (var a in db.Addresses.Where(a => a.UserId == Uid)) a.IsDefault = false;
        var n = new Address { UserId = Uid, Label = r.Label, Line1 = r.Line1, City = r.City, Country = r.Country, Phone = r.Phone, IsDefault = r.IsDefault };
        db.Addresses.Add(n); await db.SaveChangesAsync(); return n;
    }

    [HttpDelete("addresses/{id:int}")]
    public async Task<IActionResult> DeleteAddress(int id)
    {
        var a = await db.Addresses.FirstOrDefaultAsync(x => x.Id == id && x.UserId == Uid);
        if (a is null) return NotFound();
        db.Addresses.Remove(a); await db.SaveChangesAsync(); return NoContent();
    }

    /// <summary>Only brand/last4/expiry are stored. Card numbers never touch this server (a payment provider token flow replaces this in production).</summary>
    [HttpGet("payment-methods")]
    public async Task<object> Payments() => await db.PaymentMethods.Where(p => p.UserId == Uid).ToListAsync();
}
