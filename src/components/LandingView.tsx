import { useState } from 'react';
import { ArrowRight, BarChart3, Receipt, Wallet } from 'lucide-react';

interface LandingViewProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
}

const HERO_IMAGE = '/src/assets/images/bakery_hero_counter_1798525185567.jpg';
const DETAIL_IMAGE = '/src/assets/images/bakery_ledger_detail_1798525186173.jpg';

export function LandingView({ onSignIn, signingIn, authError }: LandingViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);
  const [detailFailed, setDetailFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#FBF6F3] text-[#3B2621] flex flex-col">
      {/* Zone 1 / 2 / 3 Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FFFDFB]/95 backdrop-blur-sm border-b border-[#E8D8D0]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-semibold tracking-tight text-[#3B2621] whitespace-nowrap shrink-0"
          >
            Flour &amp; Ledger
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6E544C]">
            <a
              href="#features"
              className="hover:text-[#A6523A] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#categories"
              className="hover:text-[#A6523A] transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <a
              href="#reports"
              className="hover:text-[#A6523A] transition-colors whitespace-nowrap shrink-0"
            >
              Reports
            </a>
          </nav>

          <button
            type="button"
            onClick={onSignIn}
            disabled={signingIn}
            className="px-4 py-2 text-sm font-medium text-[#FFFDFB] bg-[#A6523A] rounded-lg hover:bg-[#8E432E] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {signingIn ? 'Signing in...' : 'Sign in'}
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-6xl mx-auto px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-normal text-[#8C6F65] mb-4">
                Bakery bookkeeping · Income &amp; expenses in INR
              </p>
              <h1
                className="font-display font-semibold text-[#3B2621] leading-[1.08] tracking-tight mb-5"
                style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.6rem)', textWrap: 'balance' }}
              >
                Clear daily books for your bakery.
              </h1>
              <p className="text-base text-[#6E544C] leading-relaxed max-w-lg mb-8">
                Record counter sales, custom cake orders, flour deliveries, and payroll in one calm
                ledger. Track profit margins in rupees, watch monthly category budgets, and export
                statements whenever you need them.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={signingIn}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium text-[#FFFDFB] bg-[#A6523A] rounded-lg hover:bg-[#8E432E] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{signingIn ? 'Signing in with Google...' : 'Continue with Google'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-xs text-[#8C6F65]">
                  Private cloud ledger synced to your account
                </span>
              </div>

              {authError && (
                <div className="mt-5 max-w-md border border-[#E6B8AD] bg-[#FBF0ED] rounded-lg px-4 py-3 text-sm text-[#8F3727]">
                  {authError}
                </div>
              )}

              <div className="mt-10 pt-6 border-t border-[#E8D8D0] grid grid-cols-3 gap-6 max-w-md">
                <div>
                  <div className="font-mono text-lg font-medium text-[#3B2621] tabular-nums">7</div>
                  <div className="text-xs text-[#8C6F65] mt-0.5">Income channels</div>
                </div>
                <div>
                  <div className="font-mono text-lg font-medium text-[#3B2621] tabular-nums">9</div>
                  <div className="text-xs text-[#8C6F65] mt-0.5">Expense categories</div>
                </div>
                <div>
                  <div className="font-mono text-lg font-medium text-[#3B2621] tabular-nums">₹ INR</div>
                  <div className="text-xs text-[#8C6F65] mt-0.5">Rupee formatting</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[340px] lg:min-h-[460px] rounded-xl overflow-hidden bg-[#F5EBE5] border border-[#E8D8D0]">
                {heroFailed ? (
                  <div className="h-full w-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-[#F5EBE5] to-[#EBD8CE] text-[#6E544C]">
                    <Receipt className="w-10 h-10 mb-3 text-[#A6523A]" />
                    <p className="font-display text-lg text-[#3B2621]">Flour &amp; Ledger</p>
                  </div>
                ) : (
                  <img
                    src={HERO_IMAGE}
                    alt="Artisanal bakery counter with croissants and sourdough loaves in morning daylight"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroFailed(true)}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Feature Overview Strip */}
        <section id="features" className="border-t border-[#E8D8D0] bg-[#F5EBE5]/65">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <div className="max-w-xl mb-10">
              <h2
                className="font-display text-2xl sm:text-3xl font-semibold text-[#3B2621] tracking-tight mb-2"
                style={{ textWrap: 'balance' }}
              >
                Built around how a bakery actually runs.
              </h2>
              <p className="text-sm text-[#6E544C] leading-relaxed">
                Separate walk-in register totals from custom orders and wholesale invoices, while
                keeping flour, butter, packaging, and staff costs under control.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-[#E8D8D0] pt-8">
              <div>
                <Receipt className="w-5 h-5 text-[#A6523A] mb-3" />
                <h3 className="text-base font-semibold text-[#3B2621] mb-1.5">
                  Daily income &amp; expense ledger
                </h3>
                <p className="text-sm text-[#6E544C] leading-relaxed">
                  Log entries in seconds with payment method, settlement status, vendor or customer
                  name, and invoice notes. Filter and sort any time period.
                </p>
              </div>
              <div id="categories">
                <Wallet className="w-5 h-5 text-[#A6523A] mb-3" />
                <h3 className="text-base font-semibold text-[#3B2621] mb-1.5">
                  Monthly category budgets
                </h3>
                <p className="text-sm text-[#6E544C] leading-relaxed">
                  Set spending targets for flour, dairy, packaging, wages, and utilities. Spot cost
                  increases early before they erode your margin.
                </p>
              </div>
              <div id="reports">
                <BarChart3 className="w-5 h-5 text-[#A6523A] mb-3" />
                <h3 className="text-base font-semibold text-[#3B2621] mb-1.5">
                  Profit &amp; loss statements
                </h3>
                <p className="text-sm text-[#6E544C] leading-relaxed">
                  Review revenue versus cost breakdowns by month, quarter, or all time. Print clean
                  reports or download your ledger as CSV for your accountant.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Editorial Split */}
        <section className="border-t border-[#E8D8D0] bg-[#FFFDFB]">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 rounded-xl overflow-hidden border border-[#E8D8D0] bg-[#F5EBE5] aspect-[16/9]">
                {detailFailed ? (
                  <div className="w-full h-full flex items-center justify-center bg-[#F5EBE5] text-[#A6523A]">
                    <BarChart3 className="w-8 h-8" />
                  </div>
                ) : (
                  <img
                    src={DETAIL_IMAGE}
                    alt="Sliced sourdough loaf on an oak board with cultured butter on a stone counter"
                    referrerPolicy="no-referrer"
                    onError={() => setDetailFailed(true)}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="lg:col-span-5">
                <h2
                  className="font-display text-2xl font-semibold text-[#3B2621] tracking-tight mb-3"
                  style={{ textWrap: 'balance' }}
                >
                  Know what stays after the ovens cool.
                </h2>
                <p className="text-sm text-[#6E544C] leading-relaxed mb-6">
                  Start with an empty ledger or load ten realistic sample bakery entries in rupees
                  to explore the charts, category budgets, and profit statement immediately.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={signingIn}
                  className="px-5 py-2.5 text-sm font-medium text-[#FFFDFB] bg-[#A6523A] rounded-lg hover:bg-[#8E432E] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {signingIn ? 'Signing in...' : 'Open your ledger'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E8D8D0] bg-[#FFFDFB]">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8C6F65]">
          <span className="font-display text-sm font-medium text-[#3B2621]">Flour &amp; Ledger</span>
          <span>Bakery income, expense tracking, and profit reporting</span>
        </div>
      </footer>
    </div>
  );
}
