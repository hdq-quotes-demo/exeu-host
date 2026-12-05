using Exeu.Api.Domain;
using Exeu.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace Exeu.Api.Data;

/// <summary>Seeds demo data taken from the Exeu design (suppliers, products, plans, demo accounts).</summary>
public static class Seeder
{
    public static async Task SeedAsync(AppDb db, bool demoPasswords)
    {
        await db.Database.EnsureCreatedAsync();
        // Tables added after the first deployment are created here so an existing database keeps working.
        try
        {
            if (db.Database.IsSqlite()) await db.Database.ExecuteSqlRawAsync("CREATE TABLE IF NOT EXISTS ContactMessages (Id INTEGER PRIMARY KEY AUTOINCREMENT, Name TEXT NOT NULL, Email TEXT NOT NULL, Subject TEXT NOT NULL, Message TEXT NOT NULL, CreatedAt TEXT NOT NULL)");
            else await db.Database.ExecuteSqlRawAsync("IF OBJECT_ID(N'ContactMessages') IS NULL CREATE TABLE ContactMessages (Id INT IDENTITY PRIMARY KEY, Name NVARCHAR(200) NOT NULL, Email NVARCHAR(200) NOT NULL, Subject NVARCHAR(300) NOT NULL, Message NVARCHAR(MAX) NOT NULL, CreatedAt DATETIME2 NOT NULL)");
        }
        catch { /* table already exists */ }
        try
        {
            if (db.Database.IsSqlite())
            {
                await db.Database.ExecuteSqlRawAsync("CREATE TABLE IF NOT EXISTS Reviews (Id INTEGER PRIMARY KEY AUTOINCREMENT, ProductId INTEGER NOT NULL, UserId INTEGER NOT NULL, AuthorName TEXT NOT NULL, Rating INTEGER NOT NULL, Title TEXT NOT NULL, Body TEXT NOT NULL, Status INTEGER NOT NULL, CreatedAt TEXT NOT NULL)");
                await db.Database.ExecuteSqlRawAsync("CREATE TABLE IF NOT EXISTS OrderInfos (Id INTEGER PRIMARY KEY AUTOINCREMENT, OrderId INTEGER NOT NULL, FullName TEXT NOT NULL, Phone TEXT NOT NULL, Email TEXT NOT NULL, Address TEXT NOT NULL, Lat REAL NULL, Lng REAL NULL, Note TEXT NOT NULL, Payment TEXT NOT NULL, Options TEXT NOT NULL)");
            }
            else
            {
                await db.Database.ExecuteSqlRawAsync("IF OBJECT_ID(N'Reviews') IS NULL CREATE TABLE Reviews (Id INT IDENTITY PRIMARY KEY, ProductId INT NOT NULL, UserId INT NOT NULL, AuthorName NVARCHAR(200) NOT NULL, Rating INT NOT NULL, Title NVARCHAR(300) NOT NULL, Body NVARCHAR(MAX) NOT NULL, Status INT NOT NULL, CreatedAt DATETIME2 NOT NULL)");
                await db.Database.ExecuteSqlRawAsync("IF OBJECT_ID(N'OrderInfos') IS NULL CREATE TABLE OrderInfos (Id INT IDENTITY PRIMARY KEY, OrderId INT NOT NULL, FullName NVARCHAR(200) NOT NULL, Phone NVARCHAR(60) NOT NULL, Email NVARCHAR(200) NOT NULL, Address NVARCHAR(MAX) NOT NULL, Lat FLOAT NULL, Lng FLOAT NULL, Note NVARCHAR(MAX) NOT NULL, Payment NVARCHAR(40) NOT NULL, Options NVARCHAR(MAX) NOT NULL)");
            }
        }
        catch { /* tables already exist */ }
        if (await db.Categories.AnyAsync()) { await DemoRfqsAsync(db); await EnsureServicesAsync(db, demoPasswords); return; }

        var cats = new[]
        {
            ("apparel-textiles", "Apparel & Textiles", "ملابس ومنسوجات"),
            ("food-agriculture", "Food & Agriculture", "غذاء وزراعة"),
            ("furniture-wood", "Furniture & Wood", "أثاث وأخشاب"),
            ("ceramics-stone", "Ceramics & Stone", "سيراميك ورخام"),
            ("leather-bags", "Leather & Bags", "جلود وحقائب"),
            ("chemicals-plastics", "Chemicals & Plastics", "كيماويات وبلاستيك"),
            ("machinery-equipment", "Machinery & Equipment", "معدات وآلات"),
            ("building-materials", "Building Materials", "مواد بناء"),
            ("packaging-printing", "Packaging & Printing", "تعبئة وطباعة"),
        }.Select(c => new Category { Slug = c.Item1, NameEn = c.Item2, NameAr = c.Item3 }).ToList();
        db.Categories.AddRange(cats);

        db.Plans.AddRange(
            new Plan { Code = "free", NameEn = "Free listing", NameAr = "قائمة مجانية", PriceEgp = 0, Months = 0, MaxProducts = 10 },
            new Plan { Code = "gold", NameEn = "Gold supplier", NameAr = "مورد ذهبي", PriceEgp = 2000, Months = 6, MaxProducts = 200 });
        await db.SaveChangesAsync();
        var gold = await db.Plans.FirstAsync(p => p.Code == "gold");

        string pw(string p) => PasswordHasher.Hash(demoPasswords ? p : Guid.NewGuid().ToString("N"));
        var admin = new User { Email = "admin@exeu.example", FullName = "Exeu Admin", Role = Role.Admin, PasswordHash = pw("CHANGE_ME_admin_password") };
        var buyer = new User { Email = "mona@company.com", FullName = "Mona Hassan", Company = "Hassan Trading", Country = "Germany", Role = Role.Buyer, PasswordHash = pw("CHANGE_ME_buyer_password") };
        db.Users.AddRange(admin, buyer);

        (string en, string ar, string city, string email)[] sup =
        {
            ("Delta Textile Mills", "مصانع دلتا للنسيج", "Mahalla", "delta@exeu.example"),
            ("Cleopatra Ceramics", "كليوباترا للسيراميك", "Suez", "cleopatra@exeu.example"),
            ("Khan Leather Works", "خان للمصنوعات الجلدية", "Cairo", "khan@exeu.example"),
            ("Damietta Furniture Co.", "دمياط للأثاث", "Damietta", "damietta@exeu.example"),
        };
        var suppliers = new List<Supplier>();
        foreach (var s in sup)
        {
            var u = new User { Email = s.email, FullName = s.en, Company = s.en, Role = Role.Supplier, PasswordHash = pw("CHANGE_ME_supplier_password") };
            var sp = new Supplier { User = u, CompanyNameEn = s.en, CompanyNameAr = s.ar, City = s.city, Verified = true, Audited = true, Rating = 4.7, YearsInBusiness = 12, Plan = gold, PlanExpiresAt = DateTime.UtcNow.AddMonths(6),
                DescriptionEn = $"{s.en} is a verified Egyptian manufacturer exporting worldwide.", DescriptionAr = $"{s.ar} مصنع مصري موثّق يصدّر إلى العالم." };
            suppliers.Add(sp);
        }
        db.Suppliers.AddRange(suppliers);
        await db.SaveChangesAsync();

        Category C(string slug) => cats.First(c => c.Slug == slug);
        var products = new[]
        {
            (0, "apparel-textiles", "Cotton bed sheet set 400TC, hotel quality", "طقم ملاءات سرير قطن 400 خيط", 8.5m, 12m, 500, "sets"),
            (0, "apparel-textiles", "Combed cotton fabric, dyed, 150cm", "قماش قطن مسرّح مصبوغ 150 سم", 2.1m, 3.4m, 2000, "m"),
            (1, "ceramics-stone", "Porcelain floor tiles 60x60, polished", "بلاط بورسلين أرضيات 60×60 مصقول", 5.2m, 7.8m, 1000, "m²"),
            (2, "leather-bags", "Handmade genuine leather tote bag", "حقيبة جلد طبيعي مصنوعة يدويا", 14m, 22m, 100, "pcs"),
            (3, "furniture-wood", "Solid wood dining table, export grade", "طاولة طعام خشب صلب للتصدير", 120m, 185m, 20, "sets"),
            (0, "apparel-textiles", "Terry bath towels 100% Egyptian cotton", "مناشف حمام قطن مصري 100%", 2.9m, 4.6m, 1200, "pcs"),
        };
        foreach (var p in products)
            db.Products.Add(new Product { Supplier = suppliers[p.Item1], Category = C(p.Item2), TitleEn = p.Item3, TitleAr = p.Item4, PriceMin = p.Item5, PriceMax = p.Item6, Moq = p.Item7, MoqUnit = p.Item8,
                DescriptionEn = p.Item3 + ". Factory-direct pricing, custom branding available.", DescriptionAr = p.Item4 + ". أسعار المصنع مع إمكانية الطباعة بعلامتك.", Sold = Random.Shared.Next(20, 400) });

        await db.SaveChangesAsync();
        db.Addresses.Add(new Address { UserId = buyer.Id, Label = "Warehouse", Line1 = "Hafenstrasse 12", City = "Hamburg", Country = "Germany", Phone = "+49 40 1234567", IsDefault = true });
        db.PaymentMethods.Add(new PaymentMethod { UserId = buyer.Id, Brand = "Visa", Last4 = "4242", Expiry = "08/28", IsDefault = true });
        db.Settings.AddRange(new PlatformSetting { Key = "commission_percent", Value = "3.5" }, new PlatformSetting { Key = "default_currency", Value = "USD" }, new PlatformSetting { Key = "trade_assurance_enabled", Value = "true" }, new PlatformSetting { Key = "platform_name", Value = "إكسيو" }, new PlatformSetting { Key = "default_language", Value = "العربية" }, new PlatformSetting { Key = "support_email", Value = "support@exeu.example" }, new PlatformSetting { Key = "payout_schedule", Value = "أسبوعي" });
        await db.SaveChangesAsync();
        await DemoRfqsAsync(db);
        await EnsureServicesAsync(db, demoPasswords);
    }

    /// <summary>Adds the Services category with demo service suppliers and listings once (also on databases created before it existed).</summary>
    static async Task EnsureServicesAsync(AppDb db, bool demoPasswords)
    {
        // Seed the Services category once. If the admin later deletes it, it must not come back on the next start.
        if (await db.Settings.AnyAsync(x => x.Key == "seed.services")) return;
        db.Settings.Add(new PlatformSetting { Key = "seed.services", Value = "1" });
        if (await db.Categories.AnyAsync(c => c.Slug == "services")) { await db.SaveChangesAsync(); return; }
        var cat = new Category { Slug = "services", NameEn = "Services", NameAr = "خدمات" };
        db.Categories.Add(cat);
        var gold = await db.Plans.FirstOrDefaultAsync(p => p.Code == "gold");
        (string en, string ar, string city, string email)[] sup =
        {
            ("Nile Web Studio", "استوديو إكسيو للويب", "Cairo", "webstudio@exeu.example"),
            ("Pyramid Digital Agency", "بيراميد للتسويق الرقمي", "Giza", "pyramid@exeu.example"),
            ("Delta Creative Lab", "دلتا لاب للتصميم", "Mansoura", "creativelab@exeu.example"),
            ("Safe Cargo Logistics", "سيف كارجو للشحن والتخليص", "Alexandria", "safecargo@exeu.example"),
            ("Trust Inspection & Consulting", "ثقة للفحص والاستشارات", "Cairo", "trustinspect@exeu.example"),
        };
        var list = new List<Supplier>();
        foreach (var x in sup)
        {
            var u = new User { Email = x.email, FullName = x.en, Company = x.en, Role = Role.Supplier, PasswordHash = PasswordHasher.Hash(demoPasswords ? "CHANGE_ME_supplier_password" : Guid.NewGuid().ToString("N")) };
            list.Add(new Supplier { User = u, CompanyNameEn = x.en, CompanyNameAr = x.ar, City = x.city, Verified = true, Audited = false, Rating = 4.8, YearsInBusiness = 6, Plan = gold, PlanExpiresAt = DateTime.UtcNow.AddMonths(6),
                DescriptionEn = $"{x.en} delivers digital services to businesses in Egypt and abroad.", DescriptionAr = $"{x.ar} تقدم خدمات رقمية للشركات داخل مصر وخارجها." });
        }
        db.Suppliers.AddRange(list);
        (int s, string en, string ar, decimal a, decimal b, int moq, string unit)[] items =
        {
            (0, "WordPress business website, up to 10 pages", "موقع ووردبريس للشركات حتى 10 صفحات", 240m, 480m, 1, "project"),
            (0, "WordPress online store with payment setup", "متجر إلكتروني ووردبريس مع إعداد الدفع", 480m, 960m, 1, "project"),
            (0, "Custom web application development", "تطوير تطبيق ويب مخصص", 1200m, 4800m, 1, "project"),
            (0, "Website maintenance and security, monthly", "صيانة وتأمين الموقع شهريًا", 40m, 120m, 1, "month"),
            (1, "SEO package: audit, keywords and on-page fixes", "باقة SEO: فحص وكلمات مفتاحية وتحسين الصفحات", 120m, 360m, 1, "month"),
            (1, "Social media management, 3 platforms", "إدارة حسابات التواصل الاجتماعي لثلاث منصات", 150m, 420m, 1, "month"),
            (1, "Google and Facebook ads management", "إدارة إعلانات جوجل وفيسبوك", 100m, 300m, 1, "month"),
            (2, "Product photography for catalogs, 20 items", "تصوير منتجات للكتالوج 20 منتجًا", 90m, 250m, 1, "package"),
            (2, "Product video, 30 seconds, for listings", "فيديو منتج 30 ثانية للعرض على المنصة", 120m, 400m, 1, "video"),
            (2, "Logo and brand identity design", "تصميم شعار وهوية بصرية", 80m, 260m, 1, "project"),
            (2, "Packaging and label design", "تصميم عبوات وملصقات", 60m, 200m, 1, "design"),
            (2, "Mobile app UI/UX design", "تصميم واجهات تطبيق موبايل", 300m, 900m, 1, "project"),
            (2, "Arabic and English translation for catalogs", "ترجمة عربي وإنجليزي للكتالوجات", 8m, 20m, 1000, "words"),
            (4, "Pre-shipment quality inspection, 1 factory visit", "فحص جودة قبل الشحن مع زيارة مصنع", 150m, 320m, 1, "visit"),
            (4, "Factory audit and supplier verification report", "تدقيق مصنع وتقرير توثيق مورد", 280m, 650m, 1, "report"),
            (3, "Sea freight, container Alexandria to Hamburg, shipping quote", "شحن بحري حاوية من الإسكندرية إلى هامبورغ", 900m, 2400m, 1, "container"),
            (3, "Customs clearance and shipping documents, per shipment", "تخليص جمركي ومستندات لكل شحنة", 60m, 180m, 1, "shipment"),
            (3, "Warehousing and export packing, per pallet", "تخزين وتغليف للتصدير لكل باليت", 5m, 14m, 10, "pallets"),
            (4, "Export financing consultation and letter of credit support", "استشارة تمويل التصدير ودعم خطابات الاعتماد", 100m, 300m, 1, "session"),
            (4, "Invoice financing for exporters, financing setup", "تمويل فواتير المصدّرين وإعداد التمويل", 200m, 500m, 1, "setup"),
            (4, "Export business consulting and training workshop", "استشارات وتدريب على التصدير ورشة عمل", 180m, 520m, 1, "day"),
            (4, "Hiring: sourcing and screening sales staff, recruitment", "توظيف: استقطاب وفرز موظفي مبيعات", 150m, 450m, 1, "hire"),
        };
        foreach (var i in items)
            db.Products.Add(new Product { Supplier = list[i.s], Category = cat, TitleEn = i.en, TitleAr = i.ar, PriceMin = i.a, PriceMax = i.b, Moq = i.moq, MoqUnit = i.unit,
                DescriptionEn = i.en + ". Demo listing: scope and price are agreed with the provider.", DescriptionAr = i.ar + ". عرض تجريبي: يُتفق على النطاق والسعر مع مقدّم الخدمة.", Sold = Random.Shared.Next(5, 80) });
        await db.SaveChangesAsync();
    }

    /// <summary>Sample RFQs for the demo buyer, matching the design's "My RFQs" rows. Added once.</summary>
    static async Task DemoRfqsAsync(AppDb db)
    {
        if (await db.Products.CountAsync() < 14)
        {
            var sup = await db.Suppliers.OrderBy(x => x.Id).ToListAsync();
            var cs = await db.Categories.ToListAsync();
            if (sup.Count > 0 && cs.Count >= 9)
            {
                (string cat, string en, string ar, decimal a, decimal b, int moq, string unit)[] more = {
                    ("food-agriculture", "Egyptian Medjool dates, premium grade", "تمور مجدول مصرية درجة أولى", 4.8m, 7.2m, 500, "kg"),
                    ("food-agriculture", "Ground cumin and coriander spice mix", "خليط كمون وكزبرة مطحون", 2.2m, 3.5m, 300, "kg"),
                    ("food-agriculture", "Fresh Egyptian oranges, export carton", "برتقال مصري طازج كرتونة تصدير", 0.45m, 0.7m, 5000, "kg"),
                    ("furniture-wood", "Oak wood office desk, modern", "مكتب خشب سنديان عصري", 95m, 140m, 30, "pcs"),
                    ("ceramics-stone", "Aswan granite slabs 2cm, polished", "ألواح جرانيت أسوان 2 سم مصقولة", 18m, 29m, 200, "m²"),
                    ("ceramics-stone", "Hotel porcelain dinnerware 24-piece set", "طقم أطباق بورسلين فندقي 24 قطعة", 14m, 21m, 200, "sets"),
                    ("leather-bags", "Leather belts, handmade, assorted", "أحزمة جلد طبيعي صناعة يدوية", 3.5m, 6m, 300, "pcs"),
                    ("chemicals-plastics", "Food-grade PET bottles 500ml", "زجاجات PET صالحة للأغذية 500 مل", 0.06m, 0.1m, 20000, "pcs"),
                    ("chemicals-plastics", "HDPE plastic granules, industrial", "حبيبات بلاستيك HDPE صناعية", 0.9m, 1.2m, 5000, "kg"),
                    ("machinery-equipment", "Industrial packaging machine, semi-automatic", "ماكينة تعبئة صناعية نصف أوتوماتيك", 3200m, 5400m, 2, "pcs"),
                    ("machinery-equipment", "Agricultural drip irrigation set", "طقم ري بالتنقيط للزراعة", 120m, 190m, 20, "sets"),
                    ("building-materials", "Red clay bricks, standard size", "طوب أحمر قياسي", 0.08m, 0.12m, 10000, "pcs"),
                    ("building-materials", "Ready-mix tile adhesive 25kg", "لاصق بلاط جاهز 25 كجم", 3.2m, 4.5m, 500, "bags"),
                    ("packaging-printing", "Custom printed corrugated cartons", "كراتين مموجة مطبوعة حسب الطلب", 0.35m, 0.8m, 3000, "pcs"),
                    ("packaging-printing", "Kraft paper bags with logo print", "أكياس ورق كرافت بطباعة الشعار", 0.12m, 0.25m, 5000, "pcs"),
                    ("apparel-textiles", "Cotton polo shirts, embroidered logo", "قمصان بولو قطن بتطريز الشعار", 3.8m, 6.2m, 300, "pcs"),
                    ("apparel-textiles", "Egyptian cotton bed sheets 400TC", "ملاءات سرير قطن مصري 400 خيط", 9m, 15m, 100, "sets"),
                    ("apparel-textiles", "Bath towels 600gsm, hotel quality", "مناشف حمام 600 جم فندقية", 2.6m, 4.4m, 500, "pcs"),
                    ("apparel-textiles", "Workwear uniforms, durable twill", "ملابس عمل يونيفورم قماش متين", 6m, 11m, 200, "pcs"),
                    ("apparel-textiles", "Kids cotton pajamas set", "بيجامات أطفال قطن", 2.9m, 4.8m, 400, "sets"),
                    ("food-agriculture", "Extra virgin olive oil 5L tin", "زيت زيتون بكر ممتاز 5 لتر", 24m, 34m, 200, "pcs"),
                    ("food-agriculture", "Dried hibiscus (karkade) export grade", "كركديه مجفف درجة تصدير", 1.9m, 2.8m, 1000, "kg"),
                    ("food-agriculture", "Frozen green peas, IQF", "بسلة خضراء مجمدة", 0.8m, 1.1m, 5000, "kg"),
                    ("food-agriculture", "Egyptian white onions, 25kg bags", "بصل أبيض مصري أكياس 25 كجم", 0.25m, 0.4m, 10000, "kg"),
                    ("food-agriculture", "Pure Sidr honey 1kg jars", "عسل سدر طبيعي 1 كجم", 8m, 13m, 300, "pcs"),
                    ("furniture-wood", "Solid wood dining table, 6 seats", "طاولة طعام خشب زان 6 كراسي", 160m, 240m, 20, "sets"),
                    ("furniture-wood", "Upholstered hotel armchair", "كرسي فندقي منجد", 55m, 85m, 50, "pcs"),
                    ("furniture-wood", "Bedroom wardrobe, 3-door MDF", "دولاب غرفة نوم 3 ضلف MDF", 120m, 190m, 30, "pcs"),
                    ("furniture-wood", "Wooden pallet, export standard", "طبليات خشب قياس التصدير", 4m, 6.5m, 500, "pcs"),
                    ("ceramics-stone", "Porcelain floor tiles 60x60 matte", "بلاط بورسلين أرضيات 60×60 مطفي", 6.5m, 9.5m, 500, "m²"),
                    ("ceramics-stone", "Marble Galala beige slabs", "ألواح رخام جلالة بيج", 22m, 34m, 150, "m²"),
                    ("ceramics-stone", "Ceramic wall tiles 30x60 glossy", "سيراميك حوائط 30×60 لامع", 4.2m, 6.2m, 800, "m²"),
                    ("ceramics-stone", "Bathroom sanitary ware set", "طقم أدوات صحية للحمام", 75m, 120m, 50, "sets"),
                    ("leather-bags", "Genuine leather laptop bag", "حقيبة لابتوب جلد طبيعي", 14m, 24m, 100, "pcs"),
                    ("leather-bags", "Leather wallets for men, assorted", "محافظ جلد رجالي متنوعة", 2.8m, 5m, 500, "pcs"),
                    ("leather-bags", "Leather work gloves", "قفازات عمل جلد", 1.6m, 2.8m, 1000, "pairs"),
                    ("leather-bags", "Women handbags, handmade leather", "شنط نسائية جلد صناعة يدوية", 12m, 22m, 100, "pcs"),
                    ("chemicals-plastics", "Industrial cleaning detergent 20L", "منظف صناعي 20 لتر", 9m, 14m, 200, "drums"),
                    ("chemicals-plastics", "PVC pipes 110mm, pressure grade", "مواسير PVC 110 مم ضغط", 3.4m, 5.2m, 500, "m"),
                    ("chemicals-plastics", "Polyethylene film rolls, agricultural", "رولات بولي إيثيلين زراعي", 1.7m, 2.5m, 1000, "kg"),
                    ("chemicals-plastics", "Plastic storage crates, stackable", "صناديق بلاستيك للتخزين", 2.4m, 4m, 500, "pcs"),
                    ("machinery-equipment", "Diesel generator 50kVA, silent", "مولد ديزل 50 ك.ف.أ صامت", 7800m, 11000m, 1, "pcs"),
                    ("machinery-equipment", "Water pump, centrifugal 5HP", "مضخة مياه طاردة مركزية 5 حصان", 260m, 420m, 5, "pcs"),
                    ("machinery-equipment", "Bakery dough mixer, 40L", "عجانة مخابز 40 لتر", 780m, 1200m, 2, "pcs"),
                    ("machinery-equipment", "Solar panel 450W, monocrystalline", "ألواح طاقة شمسية 450 وات", 85m, 120m, 100, "pcs"),
                    ("building-materials", "Rebar steel bars 12mm", "حديد تسليح 12 مم", 620m, 720m, 10, "ton"),
                    ("building-materials", "Portland cement 50kg bags", "أسمنت بورتلاندي 50 كجم", 3.4m, 4.2m, 1000, "bags"),
                    ("building-materials", "Exterior wall paint 18L", "دهان واجهات خارجي 18 لتر", 28m, 42m, 100, "pcs"),
                    ("building-materials", "Aluminium window profiles", "قطاعات ألومنيوم نوافذ", 3.2m, 4.6m, 500, "kg"),
                    ("packaging-printing", "Glass jars with metal lids 500ml", "برطمانات زجاج بأغطية معدنية 500 مل", 0.28m, 0.45m, 5000, "pcs"),
                    ("packaging-printing", "Stretch wrap film rolls", "رولات تغليف شفاف", 2.2m, 3.4m, 500, "rolls"),
                    ("packaging-printing", "Custom printed shopping bags", "أكياس تسوق مطبوعة", 0.15m, 0.35m, 5000, "pcs"),
                    ("packaging-printing", "Labels and stickers, custom print", "ملصقات وليبل بطباعة مخصصة", 0.02m, 0.06m, 20000, "pcs"),
                };
                var k = 0;
                foreach (var m in more)
                {
                    var c = cs.FirstOrDefault(x => x.Slug == m.cat); if (c is null) continue;
                    db.Products.Add(new Product { Supplier = sup[k++ % sup.Count], Category = c, TitleEn = m.en, TitleAr = m.ar, PriceMin = m.a, PriceMax = m.b, Moq = m.moq, MoqUnit = m.unit,
                        DescriptionEn = m.en + ". Factory-direct pricing, custom branding available.", DescriptionAr = m.ar + ". أسعار المصنع مع إمكانية الطباعة بعلامتك.", Sold = Random.Shared.Next(20, 400) });
                }
                await db.SaveChangesAsync();
            }
        }
        var buyer = await db.Users.FirstOrDefaultAsync(u => u.Email == "mona@company.com");
        if (buyer is not null && !await db.Orders.AnyAsync())
        {
            var d1 = await db.Suppliers.OrderBy(x => x.Id).FirstOrDefaultAsync();
            if (d1 is not null)
            {
                (string n, OrderStatus st, decimal t, string? stage)[] os = { ("EN-2041", OrderStatus.Shipped, 5100, "At sea"), ("EN-2038", OrderStatus.InProduction, 3600, null), ("EN-2030", OrderStatus.Delivered, 1260, "Delivered"), ("EN-2044", OrderStatus.Paid, 2150, null) };
                var k = 0;
                var prods = await db.Products.Where(x => x.SupplierId == d1.Id).OrderBy(x => x.Id).Take(4).ToListAsync();
                foreach (var o in os) { var ord = new Order { Number = o.n, BuyerId = buyer.Id, SupplierId = d1.Id, Status = o.st, Total = o.t, TrackingStage = o.stage, TrackingNumber = o.st == OrderStatus.Shipped || o.st == OrderStatus.Delivered ? "ELN" + (7000 + k++) : null, CreatedAt = new DateTime(2026, 11, 20, 9, 0, 0, DateTimeKind.Utc).AddDays(k) }; if (prods.Count > 0) { var pr = prods[k % prods.Count]; ord.Items.Add(new OrderItem { ProductId = pr.Id, Quantity = 100, UnitPrice = pr.PriceMin }); } db.Orders.Add(ord); }
                await db.SaveChangesAsync();
            }
        }
        if (!await db.VerificationRequests.AnyAsync())
        {
            var vs = await db.Suppliers.OrderBy(x => x.Id).Take(4).ToListAsync();
            string[] kinds = { "Verified", "Verified", "Audited", "Plan:Gold" };
            for (var i = 0; i < vs.Count; i++) db.VerificationRequests.Add(new VerificationRequest { SupplierId = vs[i].Id, Kind = kinds[i], Status = VerificationStatus.Pending, CreatedAt = DateTime.UtcNow.AddDays(-i - 1) });
            await db.SaveChangesAsync();
        }
        if (!await db.Disputes.AnyAsync())
        {
            var dos = await db.Orders.OrderBy(x => x.Id).Take(3).ToListAsync();
            string[] rs = { "اختلاف في جودة الشحنة عن العينة المتفق عليها", "تأخر الشحن عن الموعد المتفق", "نقص في الكمية المستلمة" };
            for (var i = 0; i < dos.Count; i++) db.Disputes.Add(new Dispute { OrderId = dos[i].Id, Reason = rs[i], Resolved = i == 2, CreatedAt = DateTime.UtcNow.AddDays(-i - 1) });
            await db.SaveChangesAsync();
        }
        if (!await db.Payouts.AnyAsync())
        {
            var ps = await db.Suppliers.OrderBy(x => x.Id).Take(4).ToListAsync();
            string[] st = { "Scheduled", "Scheduled", "Held", "Paid" }; decimal[] am = { 5100, 3600, 1260, 8400 };
            for (var i = 0; i < ps.Count; i++) db.Payouts.Add(new Payout { SupplierId = ps[i].Id, Amount = am[i], Status = st[i], DueAt = new DateTime(2026, 11, 30, 0, 0, 0, DateTimeKind.Utc).AddDays(i * 2) });
            await db.SaveChangesAsync();
        }
        if (buyer is not null && !await db.Conversations.AnyAsync(c => c.BuyerId == buyer.Id))
        {
            var ss = await db.Suppliers.OrderBy(x => x.Id).Take(4).ToListAsync();
            var t0 = new DateTime(2026, 11, 26, 9, 0, 0, DateTimeKind.Utc);
            for (var i = 0; i < ss.Count; i++)
            {
                var c = new Conversation { BuyerId = buyer.Id, SupplierId = ss[i].Id, UpdatedAt = t0.AddHours(-i * 3) };
                c.Messages.Add(new Message { SenderUserId = buyer.Id, Body = "هل يمكنكم شحن 1000 طقم خلال 15 يومًا؟", SentAt = t0.AddHours(-i * 3 - 2) });
                c.Messages.Add(new Message { SenderUserId = ss[i].UserId, Body = "نعم. 10.20 دولار للطقم مع ضمان التجارة.", SentAt = t0.AddHours(-i * 3 - 1) });
                c.Messages.Add(new Message { SenderUserId = buyer.Id, Body = "من فضلك أرسل عرض السعر.", SentAt = t0.AddHours(-i * 3) });
                db.Conversations.Add(c);
            }
            await db.SaveChangesAsync();
        }
        if (buyer is null || await db.Rfqs.AnyAsync(r => r.BuyerId == buyer.Id && r.Title == "فوط حمام تيري 600 جم")) return;
        var sups = await db.Suppliers.OrderBy(s => s.Id).Take(4).ToListAsync();
        if (sups.Count == 0) return;
        (string t, int q, string u, RfqStatus st, int n, DateTime d)[] rows =
        {
            ("فوط حمام تيري 600 جم", 1000, "", RfqStatus.Quoted, 5, new DateTime(2026, 11, 22, 9, 0, 0, DateTimeKind.Utc)),
            ("بلاط بورسلين 60x60", 2500, "م2", RfqStatus.Quoted, 4, new DateTime(2026, 11, 24, 9, 0, 0, DateTimeKind.Utc)),
            ("طقم ملايات قطن 400 خيط", 500, "", RfqStatus.Quoted, 7, new DateTime(2026, 11, 12, 9, 0, 0, DateTimeKind.Utc)),
            ("حقيبة جلد يدوية", 300, "", RfqStatus.Closed, 3, new DateTime(2026, 11, 2, 9, 0, 0, DateTimeKind.Utc)),
        };
        foreach (var r in rows)
        {
            var rfq = new Rfq { BuyerId = buyer.Id, Title = r.t, Quantity = r.q, Unit = r.u, Status = r.st, CreatedAt = r.d, DestinationCountry = "Germany" };
            for (var k = 0; k < r.n; k++) rfq.Quotes.Add(new RfqQuote { SupplierId = sups[k % sups.Count].Id, UnitPrice = 10 + k * 2, LeadTimeDays = 20 + k * 3, Note = "", CreatedAt = r.d.AddDays(1) });
            db.Rfqs.Add(rfq);
        }
        await db.SaveChangesAsync();
    }
}
