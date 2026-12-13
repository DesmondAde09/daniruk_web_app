import { lazy, Suspense } from 'react';
import { Outlet, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { RequireAuth } from '@/components/RequireAuth';
import { RouteEffects } from '@/components/RouteEffects';
import { Loading } from '@/components/ui';
import { AuthProvider } from '@/features/auth/AuthProvider';

const LandingPage = lazy(() => import('@/features/public').then((module) => ({ default: module.LandingPage })));
const ServicesPage = lazy(() => import('@/features/public').then((module) => ({ default: module.ServicesPage })));
const HowItWorksPage = lazy(() => import('@/features/public').then((module) => ({ default: module.HowItWorksPage })));
const TermsPage = lazy(() => import('@/features/public').then((module) => ({ default: module.TermsPage })));
const PrivacyPage = lazy(() => import('@/features/public').then((module) => ({ default: module.PrivacyPage })));
const SupportPage = lazy(() => import('@/features/public').then((module) => ({ default: module.SupportPage })));
const NotFoundPage = lazy(() => import('@/features/public').then((module) => ({ default: module.NotFoundPage })));
const LoginPage = lazy(() => import('@/features/auth').then((module) => ({ default: module.LoginPage })));
const SignupPage = lazy(() => import('@/features/auth').then((module) => ({ default: module.SignupPage })));
const OtpPage = lazy(() => import('@/features/auth').then((module) => ({ default: module.OtpPage })));
const ForgotPasswordPage = lazy(() => import('@/features/auth').then((module) => ({ default: module.ForgotPasswordPage })));
const DashboardPage = lazy(() => import('@/features/dashboard').then((module) => ({ default: module.DashboardPage })));
const TradeBrandsPage = lazy(() => import('@/features/trade').then((module) => ({ default: module.TradeBrandsPage })));
const TradeDetailsPage = lazy(() => import('@/features/trade').then((module) => ({ default: module.TradeDetailsPage })));
const TradeReviewPage = lazy(() => import('@/features/trade').then((module) => ({ default: module.TradeReviewPage })));
const TradeSuccessPage = lazy(() => import('@/features/trade').then((module) => ({ default: module.TradeSuccessPage })));
const KycPage = lazy(() => import('@/features/kyc').then((module) => ({ default: module.KycPage })));
const ServicesIndexPage = lazy(() => import('@/features/services').then((module) => ({ default: module.ServicesIndexPage })));
const AirtimePage = lazy(() => import('@/features/services').then((module) => ({ default: module.AirtimePage })));
const DataPage = lazy(() => import('@/features/services').then((module) => ({ default: module.DataPage })));
const ElectricityPage = lazy(() => import('@/features/services').then((module) => ({ default: module.ElectricityPage })));
const FlightsPage = lazy(() => import('@/features/services').then((module) => ({ default: module.FlightsPage })));
const AddMoneyPage = lazy(() => import('@/features/wallet').then((module) => ({ default: module.AddMoneyPage })));
const BankTransferDepositPage = lazy(() => import('@/features/wallet').then((module) => ({ default: module.BankTransferDepositPage })));
const WithdrawPage = lazy(() => import('@/features/wallet').then((module) => ({ default: module.WithdrawPage })));
const AddBankAccountPage = lazy(() => import('@/features/wallet').then((module) => ({ default: module.AddBankAccountPage })));
const TransferPage = lazy(() => import('@/features/wallet').then((module) => ({ default: module.TransferPage })));
const ReceivePage = lazy(() => import('@/features/wallet').then((module) => ({ default: module.ReceivePage })));
const TransactionsPage = lazy(() => import('@/features/transactions').then((module) => ({ default: module.TransactionsPage })));
const TransactionDetailPage = lazy(() => import('@/features/transactions').then((module) => ({ default: module.TransactionDetailPage })));
const ReferralsPage = lazy(() => import('@/features/referrals').then((module) => ({ default: module.ReferralsPage })));
const NotificationsPage = lazy(() => import('@/features/notifications').then((module) => ({ default: module.NotificationsPage })));
const ProfilePage = lazy(() => import('@/features/profile').then((module) => ({ default: module.ProfilePage })));
const AdminGate = lazy(() => import('@/features/admin').then((module) => ({ default: module.AdminGate })));
const AdminDashboardPage = lazy(() => import('@/features/admin').then((module) => ({ default: module.AdminDashboardPage })));
const AdminTradesPage = lazy(() => import('@/features/admin').then((module) => ({ default: module.AdminTradesPage })));
const AdminTradeDetailPage = lazy(() => import('@/features/admin').then((module) => ({ default: module.AdminTradeDetailPage })));
const AdminKycPage = lazy(() => import('@/features/admin').then((module) => ({ default: module.AdminKycPage })));
const AdminKycDetailPage = lazy(() => import('@/features/admin').then((module) => ({ default: module.AdminKycDetailPage })));
const AdminTransactionsPage = lazy(() => import('@/features/admin').then((module) => ({ default: module.AdminTransactionsPage })));
const AdminUsersPage = lazy(() => import('@/features/admin').then((module) => ({ default: module.AdminUsersPage })));
const AdminGiftCardBrandRatesPage = lazy(() => import('@/features/admin').then((module) => ({ default: module.AdminGiftCardBrandRatesPage })));

export function App() {
  return (
    <AuthProvider>
      <RouteEffects />
      <Suspense fallback={<Loading label="Opening Daniruk…" />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/otp" element={<OtpPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route path="/app" element={<RequireAuth><AppShell /></RequireAuth>}>
            <Route index element={<DashboardPage />} />
            <Route path="trade" element={<TradeBrandsPage />} />
            <Route path="trade/review" element={<TradeReviewPage />} />
            <Route path="trade/success" element={<TradeSuccessPage />} />
            <Route path="trade/:brandId" element={<TradeDetailsPage />} />
            <Route path="kyc" element={<KycPage />} />
            <Route path="services" element={<ServicesIndexPage />} />
            <Route path="services/airtime" element={<AirtimePage />} />
            <Route path="services/data" element={<DataPage />} />
            <Route path="services/electricity" element={<ElectricityPage />} />
            <Route path="services/flights" element={<FlightsPage />} />
            <Route path="wallet/add-money" element={<AddMoneyPage />} />
            <Route path="wallet/bank-transfer" element={<BankTransferDepositPage />} />
            <Route path="wallet/withdraw" element={<WithdrawPage />} />
            <Route path="wallet/add-bank-account" element={<AddBankAccountPage />} />
            <Route path="wallet/transfer" element={<TransferPage />} />
            <Route path="wallet/receive" element={<ReceivePage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="transactions/:id" element={<TransactionDetailPage />} />
            <Route path="referrals" element={<ReferralsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="admin" element={<AdminGate><Outlet /></AdminGate>}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="trades" element={<AdminTradesPage />} />
              <Route path="trade/:id" element={<AdminTradeDetailPage />} />
              <Route path="kyc" element={<AdminKycPage />} />
              <Route path="kyc/:id" element={<AdminKycDetailPage />} />
              <Route path="transactions" element={<AdminTransactionsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="gift-card-rates" element={<AdminGiftCardBrandRatesPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
