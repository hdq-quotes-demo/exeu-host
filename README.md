# Exeu source (site + dashboards + API)

- frontend/  React + Vite + TypeScript storefront, buyer/supplier/admin dashboards. Build: `cd frontend && npm install && npm run build` (output in frontend/dist). Serve dist behind the API host. The image-search model files (public/model, public/lib/tf.min.js, mobilenet.min.js) are NOT included; copy them from the live site or re-download (MobileNet + TF.js) to enable image search.
- backend/   .NET 8 API (Exeu.Api). SQLite by default; `Database:Provider` switches to SQL Server. Schema is created at startup (EnsureCreated) from Domain/Entities.cs and Data/AppDb.cs — no migration files. Demo/seed data lives in Data/Seeder.cs.
- appsettings.json is intentionally NOT included. Create one with your own Jwt:Key and any mail/carrier/payment settings. Demo passwords in Seeder.cs are placeholders (CHANGE_ME_*) and only apply when Seed:DemoAccounts is enabled or in Development.
- Design scenes: frontend/src/design/scenes/*.json (Figma-exported, per width 390/768/1440 and language ar/en).
