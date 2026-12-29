/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Clock,
  Home,
  Moon,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { AddMoneySheet } from './components/AddMoneySheet';
import { BillQrModal } from './components/BillQrModal';
import { CashCheckView } from './components/CashCheckView';
import { DuesView } from './components/DuesView';
import { HomeView } from './components/HomeView';
import { NewOrderSheet } from './components/NewOrderSheet';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OrdersView } from './components/OrdersView';
import { PeopleView } from './components/PeopleView';
import { PinLockScreen } from './components/PinLockScreen';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { useApnaFlow } from './hooks/useApnaFlow';
import { t } from './lib/i18n';
import { AppRoute, Order, PaymentDirection, Person } from './types/apnaFlow';

const LOGO_GIF =
  '/assets/aistudio/file_00000000b41c92118d21bbdbcec8fbb6_1adc304b.gif';

export default function App() {
  const {
    snap,
    lastCancelledId,
    clearLastCancelled,
    updateBusiness,
    addPerson,
    updatePerson,
    addPayment,
    cancelPayment,
    restorePayment,
    toggleSeenInBank,
    addOrder,
    updateOrderStatus,
    logReminder,
    saveDayCheck,
    exportBackup,
    restoreBackup,
    resetToDemo,
  } = useApnaFlow();

  const [route, setRoute] = useState<AppRoute>('home');
  const [unlocked, setUnlocked] = useState(false);

  const [moneySheet, setMoneySheet] = useState<{
    open: boolean;
    direction: PaymentDirection;
    presetPersonId?: string;
    presetOrderId?: string;
  }>({ open: false, direction: 'in' });

  const [orderSheetOpen, setOrderSheetOpen] = useState(false);
  const [billOrder, setBillOrder] = useState<Order | null>(null);

  const theme = snap.business?.theme ?? 'light';
  const lang = snap.business?.language ?? 'en';

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  if (!snap.ready || !snap.business) {
    return (
      <div className="min-h-screen relative flex items-center justify-center p-6">
        <div className="mint-sky-fog" aria-hidden="true" />
        <div className="relative z-10 glass-card rounded-3xl px-8 py-6 text-center space-y-3">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-black overflow-hidden">
            <img src={LOGO_GIF} alt="Apna Flow" className="h-full w-full object-cover" />
          </div>
          <p className="text-sm font-extrabold text-[#24202E] dark:text-[#F5F3FA]">
            Loading Apna Flow...
          </p>
        </div>
      </div>
    );
  }

  if (snap.business.pinCode && !unlocked) {
    return (
      <PinLockScreen
        lang={lang}
        businessName={snap.business.name}
        expectedPin={snap.business.pinCode}
        onUnlock={() => setUnlocked(true)}
      />
    );
  }

  const desktopNav: Array<{ id: AppRoute; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'home', label: t(lang, 'navHome'), icon: Home },
    { id: 'orders', label: t(lang, 'navOrders'), icon: ShoppingBag },
    { id: 'dues', label: t(lang, 'navDues'), icon: Clock },
    { id: 'people', label: t(lang, 'navPeople'), icon: Users },
    { id: 'cash', label: t(lang, 'navCash'), icon: Wallet },
    { id: 'reports', label: t(lang, 'navReports'), icon: BarChart3 },
    { id: 'settings', label: t(lang, 'navSettings'), icon: Settings },
  ];

  // Phone-first bottom bar matches UI-DESIGN.md: Home | Orders | Dues | People
  const mobileBottomNav: Array<{
    id: AppRoute;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'home', label: t(lang, 'navHome'), icon: Home },
    { id: 'orders', label: t(lang, 'navOrders'), icon: ShoppingBag },
    { id: 'dues', label: t(lang, 'navDues'), icon: Clock },
    { id: 'people', label: t(lang, 'navPeople'), icon: Users },
  ];

  const openTakePayment = (order: Order) => {
    setMoneySheet({
      open: true,
      direction: 'in',
      presetPersonId: order.personId,
      presetOrderId: order.id,
    });
  };

  const openAddExpense = (order: Order) => {
    const tailor = snap.people.find((p) => p.type === 'tailor') ?? snap.people.find((p) => p.type === 'supplier');
    setMoneySheet({
      open: true,
      direction: 'out',
      presetPersonId: tailor?.id,
      presetOrderId: order.id,
    });
  };

  const openPayVendor = (person: Person) => {
    setMoneySheet({
      open: true,
      direction: 'out',
      presetPersonId: person.id,
    });
  };

  return (
    <div className="min-h-screen relative flex text-[#24202E] dark:text-[#F5F3FA]">
      {/* Soft mint & sky atmospheric fog */}
      <div className="mint-sky-fog" aria-hidden="true" />

      {/* Desktop Glass Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 relative z-20 p-4 lg:sticky lg:top-0 lg:h-screen">
        <div className="glass-card flex-1 rounded-3xl p-4 flex flex-col">
          {/* Animated Logo Medallion + Brand */}
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="flex items-center gap-3 p-2 rounded-2xl text-left cursor-pointer"
          >
            <div className="h-11 w-11 rounded-2xl bg-black overflow-hidden shrink-0 shadow-sm border border-white/20">
              <img src={LOGO_GIF} alt="Apna Flow" className="h-full w-full object-cover" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-[#24202E] dark:text-[#F5F3FA] truncate">
              Apna Flow
            </span>
          </button>

          <nav className="mt-5 flex-1 space-y-1" aria-label="Primary navigation">
            {desktopNav.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRoute(item.id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-2xl flex items-center gap-3 text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'clay-mint'
                      : 'text-[#24202E]/75 dark:text-[#F5F3FA]/75 hover:bg-white/60 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 space-y-2 border-t border-[#24202E]/10 dark:border-white/10">
            <PWAInstallButton />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateBusiness({ language: lang === 'en' ? 'hinglish' : 'en' })}
                className="clay-neutral min-h-[40px] rounded-xl text-xs font-extrabold cursor-pointer"
              >
                {lang === 'en' ? 'EN / हिं' : 'हिं / EN'}
              </button>
              <button
                type="button"
                onClick={() => updateBusiness({ theme: theme === 'light' ? 'dark' : 'light' })}
                aria-label="Toggle theme"
                className="clay-neutral min-h-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between gap-3 bg-[#E8F6F4]/85 dark:bg-[#0F2029]/85 backdrop-blur-md border-b border-white/60 dark:border-white/10">
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="flex items-center gap-2.5 cursor-pointer shrink-0"
          >
            <div className="h-9 w-9 rounded-xl bg-black overflow-hidden shrink-0 border border-white/20">
              <img src={LOGO_GIF} alt="Apna Flow" className="h-full w-full object-cover" />
            </div>
            <span className="text-base font-extrabold tracking-tight whitespace-nowrap">
              Apna Flow
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setRoute('cash')}
              aria-label={t(lang, 'navCash')}
              className={`h-10 w-10 rounded-xl flex items-center justify-center cursor-pointer ${
                route === 'cash' ? 'clay-sky' : 'clay-neutral'
              }`}
            >
              <Wallet className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setRoute('reports')}
              aria-label={t(lang, 'navReports')}
              className={`h-10 w-10 rounded-xl flex items-center justify-center cursor-pointer ${
                route === 'reports' ? 'clay-sky' : 'clay-neutral'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setRoute('settings')}
              aria-label={t(lang, 'navSettings')}
              className={`h-10 w-10 rounded-xl flex items-center justify-center cursor-pointer ${
                route === 'settings' ? 'clay-sky' : 'clay-neutral'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8 pb-24 lg:pb-10">
          {route === 'home' && (
            <HomeView
              lang={lang}
              people={snap.people}
              orders={snap.orders}
              payments={snap.payments}
              photos={snap.photos}
              onAddMoney={(direction) => setMoneySheet({ open: true, direction })}
              onNewOrder={() => setOrderSheetOpen(true)}
              onNavigate={setRoute}
              onToggleSeenInBank={toggleSeenInBank}
              onCancelPayment={cancelPayment}
              onRestorePayment={restorePayment}
            />
          )}

          {route === 'orders' && (
            <OrdersView
              lang={lang}
              people={snap.people}
              orders={snap.orders}
              payments={snap.payments}
              reminders={snap.reminders}
              onNewOrder={() => setOrderSheetOpen(true)}
              onUpdateStatus={updateOrderStatus}
              onTakePayment={openTakePayment}
              onAddExpense={openAddExpense}
              onOpenBill={(order) => setBillOrder(order)}
              onLogReminder={logReminder}
            />
          )}

          {route === 'dues' && (
            <DuesView
              lang={lang}
              people={snap.people}
              orders={snap.orders}
              payments={snap.payments}
              reminders={snap.reminders}
              onTakePayment={openTakePayment}
              onPayVendor={openPayVendor}
              onLogReminder={logReminder}
            />
          )}

          {route === 'people' && (
            <PeopleView
              lang={lang}
              people={snap.people}
              orders={snap.orders}
              payments={snap.payments}
              onAddPerson={addPerson}
              onUpdatePerson={updatePerson}
            />
          )}

          {route === 'cash' && (
            <CashCheckView
              lang={lang}
              defaultOpeningCashPaise={snap.business.defaultOpeningCashPaise}
              people={snap.people}
              payments={snap.payments}
              dayChecks={snap.dayChecks}
              onToggleSeenInBank={toggleSeenInBank}
              onSaveDayCheck={saveDayCheck}
            />
          )}

          {route === 'reports' && (
            <ReportsView
              lang={lang}
              people={snap.people}
              payments={snap.payments}
            />
          )}

          {route === 'settings' && (
            <SettingsView
              business={snap.business}
              onUpdateBusiness={updateBusiness}
              onExportBackup={exportBackup}
              onRestoreBackup={restoreBackup}
              onResetDemo={resetToDemo}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation: Home | Orders | Dues | People */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-[#E8F6F4]/92 dark:bg-[#0F2029]/92 backdrop-blur-lg border-t border-white/70 dark:border-white/10"
      >
        <div className="grid grid-cols-4 h-16 px-2 gap-1 items-center">
          {mobileBottomNav.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#A8E6CF] text-[#24202E]'
                    : 'text-[#24202E]/70 dark:text-[#F5F3FA]/70'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-extrabold leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Undo Cancel Toast */}
      {lastCancelledId && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 glass-card rounded-2xl px-4 py-3 flex items-center gap-3 shadow-lg">
          <span className="text-xs font-extrabold">{t(lang, 'cancelled')}</span>
          <button
            type="button"
            onClick={() => restorePayment(lastCancelledId)}
            className="clay-mint min-h-[36px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t(lang, 'undo')}</span>
          </button>
          <button
            type="button"
            onClick={clearLastCancelled}
            className="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
          >
            Hide
          </button>
        </div>
      )}

      {/* Sheets & Modals */}
      {moneySheet.open && (
        <AddMoneySheet
          lang={lang}
          direction={moneySheet.direction}
          people={snap.people}
          orders={snap.orders}
          presetPersonId={moneySheet.presetPersonId}
          presetOrderId={moneySheet.presetOrderId}
          onClose={() => setMoneySheet({ open: false, direction: 'in' })}
          onQuickAddPerson={addPerson}
          onSave={async (input) => {
            await addPayment(input);
          }}
        />
      )}

      {orderSheetOpen && (
        <NewOrderSheet
          lang={lang}
          people={snap.people}
          onClose={() => setOrderSheetOpen(false)}
          onQuickAddPerson={addPerson}
          onSave={async (input) => {
            await addOrder(input);
          }}
        />
      )}

      {billOrder && (
        <BillQrModal
          business={snap.business}
          order={billOrder}
          person={snap.people.find((p) => p.id === billOrder.personId)}
          payments={snap.payments}
          onClose={() => setBillOrder(null)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
