using Exeu.Api.Data;
using Exeu.Api.Domain;
using Exeu.Api.Dtos;
using Exeu.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Exeu.Api.Controllers;

[ApiController, Route("api/auth")]
public class AuthController(AppDb db, TokenService tokens, Mailer mailer, IConfiguration cfg, IHttpClientFactory http) : ControllerBase
{
    private static UserDto Map(User u) => new(u.Id, u.Email, u.FullName, u.Company, u.Country, u.Role.ToString());

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest r)
    {
        var email = r.Email.Trim().ToLowerInvariant();
        if (!email.Contains('@') || r.Password.Length < 8) return BadRequest(new { error = Txt.Pick(Request, "البريد الإلكتروني غير صحيح أو كلمة المرور أقل من 8 أحرف.", "Valid email and a password of at least 8 characters are required.") });
        if (await db.Users.AnyAsync(u => u.Email == email)) return Conflict(new { error = Txt.Pick(Request, "هذا البريد مسجل بالفعل.", "This email is already registered.") });
        var role = r.Role.Equals("Supplier", StringComparison.OrdinalIgnoreCase) ? Role.Supplier : Role.Buyer; // admins cannot self-register
        var phone = new string((r.Phone ?? "").Where(ch => char.IsDigit(ch) || ch == '+').ToArray());
        if (role == Role.Supplier && phone.Count(char.IsDigit) < 8) return BadRequest(new { error = Txt.Pick(Request, "رقم واتساب مطلوب للموردين.", "A WhatsApp phone number is required for suppliers.") });
        var u = new User { Email = email, FullName = r.FullName, Company = r.Company ?? "", Country = r.Country ?? "Egypt", Role = role, PasswordHash = PasswordHasher.Hash(r.Password) };
        var at = (r.AccountType ?? "").Trim().ToLowerInvariant();
        if (role == Role.Buyer) { u.AccountType = at == "importer" ? "importer" : "buyer"; u.Approved = false; }
        db.Users.Add(u);
        if (role == Role.Supplier)
            db.Suppliers.Add(new Supplier { User = u, CompanyNameEn = r.Company ?? r.FullName, CompanyNameAr = r.Company ?? r.FullName, PlanId = (await db.Plans.FirstAsync(p => p.Code == "free")).Id });
        await db.SaveChangesAsync();
        if (phone.Length > 0) { db.Settings.Add(new PlatformSetting { Key = "user.phone." + u.Id, Value = phone }); await db.SaveChangesAsync(); }
        if (!u.Approved) return Accepted(new { pending = true, accountType = u.AccountType });
        return new AuthResponse(tokens.Create(u), Map(u));
    }

    [HttpPost("guest")]
    public async Task<ActionResult<AuthResponse>> Guest()
    {
        var id = Guid.NewGuid().ToString("N")[..12];
        var u = new User { Email = $"guest-{id}@guest.exeu.local", FullName = "Guest", Role = Role.Buyer, AccountType = "guest", Approved = true, PasswordHash = PasswordHasher.Hash(Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(24))) };
        db.Users.Add(u);
        await db.SaveChangesAsync();
        return new AuthResponse(tokens.Create(u), Map(u));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest r)
    {
        var email = r.Email.Trim().ToLowerInvariant();
        var u = await db.Users.FirstOrDefaultAsync(x => x.Email == email);
        if (u is null || u.Suspended || !PasswordHasher.Verify(r.Password, u.PasswordHash)) return Unauthorized(new { error = Txt.Pick(Request, "البريد الإلكتروني أو كلمة المرور غير صحيحة.", "Wrong email or password.") });
        if (!u.Approved) return StatusCode(403, new { error = "pending_approval" });
        return new AuthResponse(tokens.Create(u), Map(u));
    }


    string GoogleId => (cfg["Google:ClientId"] ?? "").Trim();

    [HttpGet("config")]
    public object Config() => new { googleClientId = GoogleId, passwordResetEnabled = mailer.CanSend };

    [HttpPost("google")]
    public async Task<ActionResult<AuthResponse>> Google(GoogleLoginRequest r)
    {
        if (GoogleId == "") return StatusCode(503, new { error = "google_not_configured" });
        System.Text.Json.JsonElement j;
        try
        {
            var resp = await http.CreateClient().GetAsync("https://oauth2.googleapis.com/tokeninfo?id_token=" + Uri.EscapeDataString(r.IdToken ?? ""));
            if (!resp.IsSuccessStatusCode) return Unauthorized(new { error = "invalid_google_token" });
            j = System.Text.Json.JsonDocument.Parse(await resp.Content.ReadAsStringAsync()).RootElement.Clone();
        }
        catch { return StatusCode(502, new { error = "google_unreachable" }); }
        string G(string k) => j.TryGetProperty(k, out var v) ? v.ToString() : "";
        var iss = G("iss");
        if (G("aud") != GoogleId || (iss != "accounts.google.com" && iss != "https://accounts.google.com") || G("email_verified") != "true" || G("email") == "")
            return Unauthorized(new { error = "invalid_google_token" });
        var email = G("email").ToLowerInvariant();
        var u = await db.Users.FirstOrDefaultAsync(x => x.Email == email); var created = false;
        if (u is null)
        {
            created = true;
            var role = (r.Role ?? "").Equals("Supplier", StringComparison.OrdinalIgnoreCase) ? Role.Supplier : Role.Buyer;
            var name = G("name") != "" ? G("name") : email;
            u = new User { Email = email, FullName = name, Role = role, PasswordHash = PasswordHasher.Hash(Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(24))) };
            db.Users.Add(u);
            if (role == Role.Supplier)
                db.Suppliers.Add(new Supplier { User = u, CompanyNameEn = name, CompanyNameAr = name, PlanId = (await db.Plans.FirstAsync(p => p.Code == "free")).Id });
            await db.SaveChangesAsync();
        }
        else if (u.Suspended) return Unauthorized(new { error = Txt.Pick(Request, "البريد الإلكتروني أو كلمة المرور غير صحيحة.", "Wrong email or password.") });
        return new AuthResponse(tokens.Create(u), Map(u), created);
    }

    static string Sha(string s) => Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(s)));

    [HttpPost("forgot")]
    public async Task<IActionResult> Forgot(ForgotRequest r)
    {
        if (!mailer.CanSend) return StatusCode(503, new { error = "mail_not_configured" });
        var email = (r.Email ?? "").Trim().ToLowerInvariant();
        var u = await db.Users.FirstOrDefaultAsync(x => x.Email == email && !x.Suspended);
        if (u is not null && (u.Role != Role.Admin || await Extras.IsOwnerAsync(db, u.Id)))
        {
            var token = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
            db.Settings.Add(new PlatformSetting { Key = "pwreset." + Sha(token), Value = u.Id + "|" + DateTime.UtcNow.AddHours(1).Ticks });
            await db.SaveChangesAsync();
            var origin = mailer.PublicUrl != "" ? mailer.PublicUrl.TrimEnd('/') : $"{Request.Scheme}://{Request.Host}";
            var lang = r.Lang == "en" ? "en" : "ar";
            var link = $"{origin}/{lang}/reset-password?token={token}";
            var body = lang == "en" ? $"Reset your Exeu password (valid for 1 hour):\n{link}\n\nIf you did not ask for this, ignore this email."
                                    : $"لإعادة تعيين كلمة المرور في إكسيو (الرابط صالح لمدة ساعة):\n{link}\n\nلو لم تطلب ذلك تجاهل هذه الرسالة.";
            await mailer.SendAsync(u.Email, lang == "en" ? "Reset your Exeu password" : "إعادة تعيين كلمة المرور - إكسيو", body);
        }
        return Ok(new { ok = true });
    }

    [HttpPost("reset")]
    public async Task<IActionResult> Reset(ResetRequest r)
    {
        if ((r.Password ?? "").Length < 8) return BadRequest(new { error = Txt.Pick(Request, "كلمة المرور يجب أن تكون 8 أحرف على الأقل.", "Password must be at least 8 characters.") });
        var key = "pwreset." + Sha(r.Token ?? "");
        var s = await db.Settings.FirstOrDefaultAsync(x => x.Key == key);
        if (s is null) return BadRequest(new { error = "invalid_or_expired" });
        var parts = s.Value.Split('|');
        db.Settings.Remove(s);
        if (DateTime.UtcNow.Ticks > long.Parse(parts[1])) { await db.SaveChangesAsync(); return BadRequest(new { error = "invalid_or_expired" }); }
        var u = await db.Users.FindAsync(int.Parse(parts[0]));
        if (u is null || u.Suspended || (u.Role == Role.Admin && !await Extras.IsOwnerAsync(db, u.Id))) return BadRequest(new { error = "invalid_or_expired" });
        u.PasswordHash = PasswordHasher.Hash(r.Password);
        await db.SaveChangesAsync();
        return Ok(new { ok = true });
    }

    [Authorize, HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest r)
    {
        var u = await db.Users.FindAsync(User.UserId());
        if (u is null) return Unauthorized();
        if (u.Role == Role.Admin && !await Extras.IsOwnerAsync(db, u.Id)) return StatusCode(403, new { error = "password_locked" });
        if (!PasswordHasher.Verify(r.CurrentPassword ?? "", u.PasswordHash)) return BadRequest(new { error = "wrong_current_password" });
        if ((r.NewPassword ?? "").Length < 8) return BadRequest(new { error = Txt.Pick(Request, "كلمة المرور يجب أن تكون 8 أحرف على الأقل.", "Password must be at least 8 characters.") });
        u.PasswordHash = PasswordHasher.Hash(r.NewPassword);
        await db.SaveChangesAsync();
        return Ok(new { ok = true });
    }

    [Authorize, HttpPost("change-email")]
    public async Task<IActionResult> ChangeEmail(ChangeEmailRequest r)
    {
        var u = await db.Users.FindAsync(User.UserId());
        if (u is null) return Unauthorized();
        var email = (r.Email ?? "").Trim().ToLowerInvariant();
        if (!email.Contains('@')) return BadRequest(new { error = Txt.Pick(Request, "البريد الإلكتروني غير صحيح.", "Enter a valid email.") });
        if (!PasswordHasher.Verify(r.CurrentPassword ?? "", u.PasswordHash)) return BadRequest(new { error = "wrong_current_password" });
        if (await db.Users.AnyAsync(x => x.Email == email && x.Id != u.Id)) return Conflict(new { error = Txt.Pick(Request, "هذا البريد مستخدم بالفعل في حساب آخر.", "This email is already used by another account.") });
        u.Email = email;
        await db.SaveChangesAsync();
        return Ok(new { ok = true });
    }

    [Authorize, HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me() => Map(await db.Users.FindAsync(User.UserId()) ?? throw new InvalidOperationException());
}
