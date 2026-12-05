using System.Net;
using System.Net.Mail;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Exeu.Api.Services;

public class MailOptions
{
    /// <summary>Where every message, RFQ and contact form is forwarded.</summary>
    public string To { get; set; } = "";
    /// <summary>SMTP settings. When Host is empty, SMTP is skipped.</summary>
    public string Host { get; set; } = "";
    public int Port { get; set; } = 587;
    public bool Ssl { get; set; } = true;
    public string User { get; set; } = "";
    public string Password { get; set; } = "";
    public string From { get; set; } = "support@exeu.example";
    /// <summary>No-credential fallback: forwards through formsubmit.co (needs a one-time activation click from the recipient). Used only when SMTP Host is empty.</summary>
    /// <summary>Public site address used in password-reset links, e.g. https://exeu.example. Empty = taken from the request.</summary>
    public string PublicUrl { get; set; } = "";
    public bool FormSubmit { get; set; } = false;
}

/// <summary>Forwards site activity to the owner's inbox. Never blocks or fails the request; failures are logged.</summary>
public class Mailer(Microsoft.Extensions.Options.IOptions<MailOptions> opt, ILogger<Mailer> log, IHttpClientFactory http, IServiceScopeFactory scopes)
{
    readonly MailOptions o = opt.Value;

    public bool CanSend => !string.IsNullOrWhiteSpace(o.Host);
    public string PublicUrl => o.PublicUrl;

    /// <summary>Sends one email to a user (SMTP only). Returns false when SMTP is not configured or sending failed.</summary>
    public async Task<bool> SendAsync(string to, string subject, string body)
    {
        if (!CanSend) return false;
        try
        {
            using var c = new SmtpClient(o.Host, o.Port) { EnableSsl = o.Ssl, Credentials = string.IsNullOrEmpty(o.User) ? null : new NetworkCredential(o.User, o.Password), Timeout = 15000 };
            using var m = new MailMessage(string.IsNullOrWhiteSpace(o.From) ? o.User : o.From, to, subject, body) { BodyEncoding = Encoding.UTF8, SubjectEncoding = Encoding.UTF8 };
            await c.SendMailAsync(m); return true;
        }
        catch (Exception e) { log.LogWarning(e, "Mail send failed"); return false; }
    }

    public void Notify(string subject, string body, string? replyTo = null)
    {
        _ = Task.Run(async () =>
        {
            try
            {
                // Recipient: dashboard setting "notify.email" wins; else configured Mail:To.
                var to = o.To;
                try
                {
                    using var scope = scopes.CreateScope();
                    var db = scope.ServiceProvider.GetRequiredService<Data.AppDb>();
                    var s = await db.Settings.Where(x => x.Key == "notify.email").Select(x => x.Value).FirstOrDefaultAsync();
                    if (!string.IsNullOrWhiteSpace(s) && s.Contains('@')) to = s.Trim();
                }
                catch { /* setting unreadable: fall back to configured recipient */ }
                if (string.IsNullOrWhiteSpace(to)) { log.LogInformation("No notify recipient; skipped: {Subject}", subject); return; }
                if (!string.IsNullOrWhiteSpace(o.Host))
                {
                    using var c = new SmtpClient(o.Host, o.Port) { EnableSsl = o.Ssl, Credentials = string.IsNullOrEmpty(o.User) ? null : new NetworkCredential(o.User, o.Password), Timeout = 15000 };
                    using var m = new MailMessage(string.IsNullOrWhiteSpace(o.From) ? o.User : o.From, to, "[Exeu] " + subject, body) { BodyEncoding = Encoding.UTF8, SubjectEncoding = Encoding.UTF8 };
                    if (!string.IsNullOrWhiteSpace(replyTo) && replyTo.Contains('@')) { try { m.ReplyToList.Add(replyTo); } catch { } }
                    await c.SendMailAsync(m);
                }
                else log.LogInformation("No SMTP configured; email transport unavailable, skipped: {Subject}", subject);
            }
            catch (Exception e) { log.LogWarning(e, "Mail forward failed: {Subject}", subject); }
        });
    }
}
