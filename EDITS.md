# Exeu - cumulative edit log

Base: Shahy's own source (commit 26d66f2, her latest zip, 619 files).
Rule: every change below is a separate commit on top of that base. Nothing is rebuilt from the zip again.

| # | Change | File / component | Status |
|---|--------|------------------|--------|
| 1 | Approved final emblem deployed; old footer logo reference repointed | Dockerfile, frontend/src (footer-logo-5.png -> exeu-logo-final.png) | live |
| 2 | Footer credit line "DEVELOPED BY Shahy Gamal" clears the fixed bottom nav and floating chat buttons (mobile bottom padding 88 -> 180) | site/DevCredit.tsx | live |
| 3 | Gateway emblem smaller on phones so the heading and all three entry cards fit the first screen (min(230px,56vw) -> min(230px,40vw)) | site/Gateway.tsx | live |
| 4 | Sign-up panel on the sign-in page sits above the bottom nav (mobile bottom 68 -> 82) | site/AuthExtras.tsx (SignUpBlock) | live |
| 5 | Refreshing a page no longer replays the intro gateway; the entry choice is remembered | App.tsx, site/Gateway.tsx | live |

Reverted (no net change): an 84px then 184px spacer under the phone home content, commits 3cd2635 and c331e3b. It did not move the credit bar because that bar is the last element on the page. Removed in 5547471.

Open items from her, not yet done: admin sign-in gold line + old wordmark, footer marquee animation check, RFQ card rule crossing the subtitle, notifications bell restore and wiring, wishlist end to end, German and Swedish locales with a language dropdown, role label مستورد -> مصنع.
