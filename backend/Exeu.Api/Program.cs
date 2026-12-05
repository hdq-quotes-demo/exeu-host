using System.Text;
using Exeu.Api.Data;
using Exeu.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

AppContext.SetSwitch("System.Reflection.NullabilityInfoContext.IsSupported", true);
var builder = WebApplication.CreateBuilder(args);

// Database: SQLite for development, SQL Server in production (set Database:Provider=SqlServer and ConnectionStrings:Default).
var provider = builder.Configuration["Database:Provider"] ?? "Sqlite";
var conn = builder.Configuration.GetConnectionString("Default") ?? "Data Source=exeu.db";
builder.Services.AddDbContext<AppDb>(o =>
{
    if (provider.Equals("SqlServer", StringComparison.OrdinalIgnoreCase)) o.UseSqlServer(conn);
    else { var m = System.Text.RegularExpressions.Regex.Match(conn, @"Data Source=(.+)"); var dir = m.Success ? Path.GetDirectoryName(Path.GetFullPath(m.Groups[1].Value.Trim())) : null; if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir); o.UseSqlite(conn); }
});

builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection("Jwt"));
builder.Services.AddSingleton<TokenService>();
builder.Services.Configure<MailOptions>(builder.Configuration.GetSection("Mail"));
builder.Services.AddHttpClient();
builder.Services.AddSingleton<Mailer>();
var jwt = builder.Configuration.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidIssuer = jwt.Issuer, ValidateAudience = true, ValidAudience = jwt.Issuer,
        ValidateIssuerSigningKey = true, IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
        ClockSkew = TimeSpan.FromMinutes(1),
    };
});
builder.Services.AddAuthorization();
builder.Services.AddControllers(o => o.Filters.Add<Exeu.Api.Controllers.AdminPermFilter>()).AddJsonOptions(o => o.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles);
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? new[] { "http://localhost:5173" }).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
    await Seeder.SeedAsync(scope.ServiceProvider.GetRequiredService<AppDb>(), demoPasswords: app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Seed:DemoAccounts"));

var adminPw = app.Configuration["Seed:AdminPassword"];
if (!string.IsNullOrWhiteSpace(adminPw))
    using (var scope = app.Services.CreateScope())
    {
        var d = scope.ServiceProvider.GetRequiredService<AppDb>();
        var adm = await d.Users.OrderBy(x => x.Id).FirstOrDefaultAsync(x => x.Role == Exeu.Api.Domain.Role.Admin);
        if (adm is not null) { adm.PasswordHash = Exeu.Api.Services.PasswordHasher.Hash(adminPw); await d.SaveChangesAsync(); }
    }

using (var scope = app.Services.CreateScope())
{
    var d = scope.ServiceProvider.GetRequiredService<AppDb>();
    (string c,string en,string ar,int price,int max)[] tiers = { ("bronze","Bronze supplier","مورد برونزي",1000,50), ("silver","Silver supplier","مورد فضي",2500,150), ("gold","Gold supplier","مورد ذهبي",4500,400), ("platinum","Platinum supplier","مورد بلاتيني",8000,2000) };
    foreach (var t in tiers)
    {
        var pl = await d.Plans.FirstOrDefaultAsync(x => x.Code == t.c);
        if (pl is null) { pl = new Exeu.Api.Domain.Plan { Code = t.c }; d.Plans.Add(pl); }
        pl.NameEn = t.en; pl.NameAr = t.ar; pl.PriceEgp = t.price; pl.Months = 12; pl.MaxProducts = t.max;
    }
    await d.SaveChangesAsync();
}

if (app.Environment.IsDevelopment()) { app.UseSwagger(); app.UseSwaggerUI(); }
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

// Serve the built React app when present (single-host deployment).
var web = Path.Combine(app.Environment.ContentRootPath, "wwwroot");
if (Directory.Exists(web))
{
    // index.html must never be cached (it names the hashed bundles); hashed assets and media may be.
    app.UseDefaultFiles();
    app.UseStaticFiles(new StaticFileOptions { OnPrepareResponse = ctx =>
    {
        var p = ctx.Context.Request.Path.Value ?? "";
        ctx.Context.Response.Headers["Cache-Control"] = p.EndsWith("index.html", StringComparison.OrdinalIgnoreCase) || p == "/" ? "no-cache, no-store, must-revalidate" : p.StartsWith("/assets/") ? "public, max-age=86400" : "public, max-age=3600";
    } });
    app.MapFallbackToFile("index.html", new StaticFileOptions { OnPrepareResponse = ctx => ctx.Context.Response.Headers["Cache-Control"] = "no-cache, no-store, must-revalidate" });
}

app.Run();
