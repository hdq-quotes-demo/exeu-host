namespace Exeu.Api.Dtos;

public record RegisterRequest(string Email, string Password, string FullName, string? Company, string? Country, string Role, string? Phone = null, string? AccountType = null);
public record LoginRequest(string Email, string Password);
public record AuthResponse(string Token, UserDto User, bool Created = false);
public record UserDto(int Id, string Email, string FullName, string Company, string Country, string Role);
public record ProductDto(int Id, string TitleEn, string TitleAr, decimal PriceMin, decimal PriceMax, string Currency, int Moq, string MoqUnit,
    string ImageUrl, int CategoryId, int SupplierId, string SupplierNameEn, string SupplierNameAr, bool Verified, int Sold);
public record ProductUpsert(int CategoryId, string TitleEn, string TitleAr, string? DescriptionEn, string? DescriptionAr, decimal PriceMin, decimal PriceMax, int Moq, string MoqUnit, string? ImageUrl, bool Published, string? ProductType = null, string? Colors = null, string? Sizes = null, string? Packaging = null, string? CustomName = null, string? CustomValues = null, decimal? OldPrice = null, List<string>? Images = null);
public record CartAdd(int ProductId, int Quantity);
public record OrderInfoIn(string? FullName, string? Phone, string? Email, string? Address, double? Lat, double? Lng, string? Note, string? Payment, string? Options);
public record CheckoutRequest(int? AddressId, OrderInfoIn? Info = null, string? Coupon = null);
public record BuyNowRequest(int ProductId, int Quantity, OrderInfoIn? Info, string? Coupon = null);
public record ReviewCreate(int ProductId, int Rating, string? Title, string? Body);
public record RfqCreate(string Title, int Quantity, string Unit, string? Details, string? DestinationCountry, int? CategoryId, string? Name, string? Phone, string? Email);
public record QuoteCreate(decimal UnitPrice, int LeadTimeDays, string? Note);
public record SendMessage(int? ConversationId, int? SupplierId, string Body);
public record AddressUpsert(string Label, string Line1, string City, string Country, string Phone, bool IsDefault);
public record StatusUpdate(string Status, string? TrackingNumber, string? TrackingStage);
public record StoreSettings(string CompanyNameEn, string CompanyNameAr, string City, string DescriptionEn, string DescriptionAr, string? ContactEmail = null, string? ContactPhone = null, string? MainCategory = null, string? Languages = null, string? LogoUrl = null);
public record ChangeEmailRequest(string? Email, string? CurrentPassword);
public record SettingUpdate(string Key, string Value);

public record GoogleLoginRequest(string IdToken, string? Role);
public record ForgotRequest(string Email, string? Lang);
public record ResetRequest(string Token, string Password);
public record ChangePasswordRequest(string CurrentPassword, string NewPassword);
