import { useState } from 'react';
import { BecomeSupplierPage } from './site/BecomeSupplier';
import { SupportPage } from './site/SupportPage';
import { HeaderFav } from './site/favs';
import { UserBell, HeaderBell } from './site/UserBell';
import { PasswordEyes } from './site/PasswordEyes';
import { FavoritesPage } from './site/Favorites';
import { ProductPage, CheckoutPage, OrderCompletePage, OrdersToolsPage, MessengerPage, SupplierProfilePage, HelpCenterPage, SellPlansPage, Toaster, CartBadges } from './site/Shop';
import { RegionSuppliersPage } from './site/RegionSuppliers';
import AdminConsole from './site/AdminConsole';
import { AiModePage } from './site/AiMode';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { getSession } from './lib/api';
function AdminOnlyMessages() { const { lang } = useParams(); return getSession()?.user.role === 'Admin' ? <Navigate to={`/${lang === 'en' ? 'en' : 'ar'}/admin-console/messages`} replace /> : <Navigate to={`/${lang === 'en' ? 'en' : 'ar'}/sign-in`} replace />; }
import { CartPage } from './site/CartPage';
import DesignPage from './pages/DesignPage';
import { ResetPasswordPage } from './site/AuthExtras';
import { DevCredit } from './site/DevCredit';
import { SupplierWelcomePage, SupplierHome, RegisteredNotice } from './site/SupplierExtras';
import { SupplierRfqInbox, SupplierStoreSettings } from './site/SupplierPages';
import RfqPage from './site/RfqPage';
import HomeRoute from './site/NativeHome';
import Gateway from './site/Gateway';
import AdminApprovals from './site/AdminApprovals';
import { SupportChatWidget, AdminInbox } from './site/SupportChat';
import { AboutPage, ContactPage, CategoriesPage, ListingPage, PolicyPage } from './site/pages';
import { ArticlesPage, ArticlePage, CustomPageView, PageGate } from './site/Articles';
import { ImageSearchPage } from './site/ImageSearch';

export default function App() {
  const [gw, setGw] = useState(() => !sessionStorage.getItem('exeu.entry') && !/^\/(?:[a-z]{2}\/)?(admin|supplier-dashboard|supplier-welcome|reset-password|welcome)|^\/$/.test(window.location.pathname));
  return (
    <>
    {gw && <div style={{ position: 'fixed', inset: 0, zIndex: 99990, overflow: 'auto', background: '#fff' }}><Gateway onDone={() => setGw(false)} /></div>}
    <Toaster /><SupportChatWidget /><CartBadges /><HeaderFav /><UserBell /><HeaderBell /><PasswordEyes />
    <Routes>
      <Route path="/" element={<Gateway />} />
      <Route path="/:lang/welcome" element={<Gateway force />} />
      {['login', 'signin', 'sign_in', 'log-in'].map((x) => <Route key={x} path={`/:lang/${x}`} element={<Navigate to="/ar/sign-in" replace />} />)}
      {['login', 'signin'].map((x) => <Route key={`r${x}`} path={`/${x}`} element={<Navigate to="/ar/sign-in" replace />} />)}
      <Route path="/admin" element={<Navigate to="/ar/admin-dashboard" replace />} />
      <Route path="/:lang/admin" element={<Navigate to="/ar/admin-dashboard" replace />} />
      {["suppliers", "buyers", "settings", "payouts"].map((x) => <Route key={`ad${x}`} path={`/admin/${x}`} element={<Navigate to={`/ar/admin-${x}`} replace />} />)}
      <Route path="/:lang/reset-password" element={<ResetPasswordPage />} />
      <Route path="/:lang/supplier-dashboard" element={<SupplierHome />} />
      <Route path="/:lang/supplier-welcome" element={<SupplierWelcomePage />} />
      <Route path="/:lang/about" element={<PageGate slug="about"><AboutPage /></PageGate>} />
      <Route path="/:lang/support" element={<PageGate slug="support"><SupportPage /></PageGate>} />
      <Route path="/:lang/contact" element={<PageGate slug="contact"><ContactPage /></PageGate>} />
      <Route path="/:lang/report-abuse" element={<PageGate slug="report-abuse"><ContactPage abuse /></PageGate>} />
      {['returns', 'privacy', 'terms', 'shipping', 'verification'].map((k) => <Route key={k} path={`/:lang/${k}`} element={<PageGate slug={k}><PolicyPage kind={k} /></PageGate>} />)}
      <Route path="/:lang/articles" element={<PageGate slug="articles"><ArticlesPage /></PageGate>} />
      <Route path="/:lang/articles/:slug" element={<ArticlePage />} />
      <Route path="/:lang/page/:slug" element={<CustomPageView />} />
      <Route path="/:lang/category/:slug" element={<ListingPage mode="category" />} />
      <Route path="/:lang/categories" element={<PageGate slug="categories"><CategoriesPage /></PageGate>} />
      <Route path="/:lang/products" element={<PageGate slug="products"><ListingPage mode="all" /></PageGate>} />
      <Route path="/:lang/favorites" element={<FavRoute />} />
      <Route path="/:lang/product-detail" element={<ProductPage />} />
      <Route path="/:lang/help-center" element={<PageGate slug="help-center"><HelpCenterPage /></PageGate>} />
      <Route path="/:lang/become-supplier" element={<PageGate slug="become-supplier"><BecomeSupplierPage /></PageGate>} />
      <Route path="/:lang/sell-plans" element={<PageGate slug="sell-plans"><SellPlansPage /></PageGate>} />
      <Route path="/:lang/shopping-cart" element={<CartPage />} />
      <Route path="/:lang/checkout" element={<CheckoutPage />} />
      <Route path="/:lang/order-complete" element={<OrderCompletePage />} />
      <Route path="/:lang/orders-details" element={<OrdersToolsPage />} />
      <Route path="/:lang/supplier-profile" element={<SupplierProfilePage />} />
      <Route path="/:lang/region-suppliers" element={<PageGate slug="region-suppliers"><RegionSuppliersPage /></PageGate>} />
      <Route path="/:lang/messenger" element={<MessengerPage />} />
      <Route path="/:lang/admin-approvals" element={<AdminApprovals />} />
      <Route path="/:lang/admin-inbox" element={<AdminInbox />} />
      <Route path="/:lang/admin-console" element={<AdminConsole />} />
      <Route path="/:lang/admin-console/:tab" element={<AdminConsole />} />
      <Route path="/:lang/admin-messages" element={<AdminOnlyMessages />} />
      <Route path="/:lang/ai-mode" element={<PageGate slug="ai-mode"><AiModePage /></PageGate>} />
      <Route path="/:lang/image-search" element={<PageGate slug="image-search"><ImageSearchPage /></PageGate>} />
      <Route path="/:lang/rfq" element={<PageGate slug="rfq"><RfqPage /></PageGate>} />
      <Route path="/:lang/supplier-rfq-inbox" element={<SupplierRfqInbox />} />
      <Route path="/:lang/supplier-store-settings" element={<SupplierStoreSettings />} />
      <Route path="/:lang/:slug" element={<DesignPage />} />
      <Route path="*" element={<Navigate to="/ar/home" replace />} />
    </Routes>
    <DevCredit />
    <RegisteredNotice />
    </>
  );
}

function FavRoute() { const { lang } = useParams(); return <FavoritesPage lang={lang === 'en' ? 'en' : 'ar'} />; }
