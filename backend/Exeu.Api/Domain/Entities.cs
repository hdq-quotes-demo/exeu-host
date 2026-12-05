namespace Exeu.Api.Domain;

public enum Role { Buyer = 0, Supplier = 1, Admin = 2 }
public enum OrderStatus { Pending, Paid, InProduction, Shipped, Delivered, Cancelled, Disputed }
public enum RfqStatus { Open, Quoted, Closed, Flagged }
public enum VerificationStatus { Pending, Approved, Rejected }

public class User
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string FullName { get; set; } = "";
    public string Company { get; set; } = "";
    public string Country { get; set; } = "Egypt";
    public Role Role { get; set; }
    public bool Suspended { get; set; }
    /// <summary>importer | buyer | "" (suppliers, admins). Importers and buyers wait for admin approval.</summary>
    public string AccountType { get; set; } = "";
    public bool Approved { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Plan
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameAr { get; set; } = "";
    public decimal PriceEgp { get; set; }
    public int Months { get; set; }
    public int MaxProducts { get; set; }
}

public class Supplier
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    public string CompanyNameEn { get; set; } = "";
    public string CompanyNameAr { get; set; } = "";
    public string City { get; set; } = "";
    public string DescriptionEn { get; set; } = "";
    public string DescriptionAr { get; set; } = "";
    public bool Verified { get; set; }
    public bool Audited { get; set; }
    public double Rating { get; set; }
    public int YearsInBusiness { get; set; }
    public int? PlanId { get; set; }
    public Plan? Plan { get; set; }
    public DateTime? PlanExpiresAt { get; set; }
}

public class Category
{
    public int Id { get; set; }
    public string Slug { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameAr { get; set; } = "";
}

public class Product
{
    public int Id { get; set; }
    public int SupplierId { get; set; }
    public Supplier? Supplier { get; set; }
    public int CategoryId { get; set; }
    public Category? Category { get; set; }
    public string TitleEn { get; set; } = "";
    public string TitleAr { get; set; } = "";
    public string DescriptionEn { get; set; } = "";
    public string DescriptionAr { get; set; } = "";
    public decimal PriceMin { get; set; }
    public decimal PriceMax { get; set; }
    public string Currency { get; set; } = "USD";
    public int Moq { get; set; }
    public string MoqUnit { get; set; } = "pcs";
    public string ImageUrl { get; set; } = "";
    public bool Approved { get; set; } = true;
    public bool Published { get; set; } = true;
    public int Sold { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class CartItem
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public int Quantity { get; set; }
}

public class Address
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Label { get; set; } = "";
    public string Line1 { get; set; } = "";
    public string City { get; set; } = "";
    public string Country { get; set; } = "";
    public string Phone { get; set; } = "";
    public bool IsDefault { get; set; }
}

public class PaymentMethod
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Brand { get; set; } = "";
    public string Last4 { get; set; } = "";
    public string Expiry { get; set; } = "";
    public bool IsDefault { get; set; }
}

public class Order
{
    public int Id { get; set; }
    public string Number { get; set; } = "";
    public int BuyerId { get; set; }
    public User? Buyer { get; set; }
    public int SupplierId { get; set; }
    public Supplier? Supplier { get; set; }
    public OrderStatus Status { get; set; }
    public decimal Total { get; set; }
    public string Currency { get; set; } = "USD";
    public string? TrackingNumber { get; set; }
    public string? TrackingStage { get; set; }
    public int? AddressId { get; set; }
    public bool TradeAssurance { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public List<OrderItem> Items { get; set; } = new();
}

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
}

public class Rfq
{
    public int Id { get; set; }
    public int BuyerId { get; set; }
    public User? Buyer { get; set; }
    public int? CategoryId { get; set; }
    public string Title { get; set; } = "";
    public int Quantity { get; set; }
    public string Unit { get; set; } = "pcs";
    public string Details { get; set; } = "";
    public string DestinationCountry { get; set; } = "";
    public RfqStatus Status { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public List<RfqQuote> Quotes { get; set; } = new();
}

public class RfqQuote
{
    public int Id { get; set; }
    public int RfqId { get; set; }
    public int SupplierId { get; set; }
    public Supplier? Supplier { get; set; }
    public decimal UnitPrice { get; set; }
    public int LeadTimeDays { get; set; }
    public string Note { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Conversation
{
    public int Id { get; set; }
    public int BuyerId { get; set; }
    public int SupplierId { get; set; }
    public Supplier? Supplier { get; set; }
    public User? Buyer { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public List<Message> Messages { get; set; } = new();
}

public class Message
{
    public int Id { get; set; }
    public int ConversationId { get; set; }
    public int SenderUserId { get; set; }
    public string Body { get; set; } = "";
    public DateTime SentAt { get; set; } = DateTime.UtcNow;
}

public class SavedSupplier
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int SupplierId { get; set; }
    public Supplier? Supplier { get; set; }
}

public class VerificationRequest
{
    public int Id { get; set; }
    public int SupplierId { get; set; }
    public Supplier? Supplier { get; set; }
    public string Kind { get; set; } = "Verified";
    public VerificationStatus Status { get; set; }
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Dispute
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order? Order { get; set; }
    public string Reason { get; set; } = "";
    public bool Resolved { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Payout
{
    public int Id { get; set; }
    public int SupplierId { get; set; }
    public Supplier? Supplier { get; set; }
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "USD";
    public string Status { get; set; } = "Scheduled";
    public DateTime DueAt { get; set; }
}

public class PlatformSetting
{
    public int Id { get; set; }
    public string Key { get; set; } = "";
    public string Value { get; set; } = "";
}

public class ContactMessage
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Subject { get; set; } = "";
    public string Message { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public enum ReviewStatus { Pending, Approved, Rejected }

public class Review
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public int UserId { get; set; }
    public string AuthorName { get; set; } = "";
    public int Rating { get; set; }
    public string Title { get; set; } = "";
    public string Body { get; set; } = "";
    public ReviewStatus Status { get; set; } = ReviewStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>Checkout details saved with an order (contact, delivery location, note, payment method).</summary>
public class OrderInfo
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public string FullName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public string Address { get; set; } = "";
    public double? Lat { get; set; }
    public double? Lng { get; set; }
    public string Note { get; set; } = "";
    public string Payment { get; set; } = "cod";
    public string Options { get; set; } = "";
}
