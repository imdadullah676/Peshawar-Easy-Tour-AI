import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  Activity,
  BookmarkCheck,
  Compass,
  Home,
  Info,
  Menu,
  MessageSquare,
  Sparkles,
  Tag,
  Utensils,
  X,
} from 'lucide-react';
import type {
  Language,
  LocalOffer,
  Place,
  PlanningResult,
  ToolExecutionLog,
  TripRequest,
  WeatherInfo,
} from '../shared/types.ts';
import {
  DEFAULT_DEMO_REQUEST,
  LOCAL_OFFERS,
  MOCK_WEATHER_FALLBACK,
  PESHAWAR_PLACES,
} from '../shared/data/peshawarData.ts';
import { getText, type NavPage } from './i18n.ts';
import {
  AboutPage,
  AccessibilityPage,
  ActivityPage,
  DiningPage,
  ExplorePage,
  HomePage,
  ItinerariesPage,
  OffersPage,
  PlannerPage,
} from './components/Pages.tsx';
import { AgentChatDrawer } from './components/AgentChatDrawer.tsx';

const STORAGE_KEYS = {
  lang: 'peshawar_easytour_lang',
  saved: 'peshawar_easytour_saved_itineraries',
  latest: 'peshawar_easytour_latest_result',
};

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.lang);
      return stored === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });

  const [page, setPage] = useState<NavPage>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const [places, setPlaces] = useState<Place[]>(PESHAWAR_PLACES);
  const [offers, setOffers] = useState<LocalOffer[]>(LOCAL_OFFERS);
  const [weather, setWeather] = useState<WeatherInfo>(MOCK_WEATHER_FALLBACK);

  const [request, setRequest] = useState<TripRequest>({ ...DEFAULT_DEMO_REQUEST, language: lang });
  const [latestResult, setLatestResult] = useState<PlanningResult | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.latest);
      return raw ? (JSON.parse(raw) as PlanningResult) : null;
    } catch {
      return null;
    }
  });
  const [savedItineraries, setSavedItineraries] = useState<PlanningResult[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.saved);
      return raw ? (JSON.parse(raw) as PlanningResult[]) : [];
    } catch {
      return [];
    }
  });
  const [extraToolLogs, setExtraToolLogs] = useState<ToolExecutionLog[]>([]);
  const [selectedPlanCode, setSelectedPlanCode] = useState<'A' | 'B'>('B');
  const [loadingMode, setLoadingMode] = useState<'gemini' | 'local' | null>(null);
  const [replanning, setReplanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const t = getText(lang);

  useEffect(() => {
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEYS.lang, lang);
    } catch {
      // Ignore storage quota errors
    }
    setRequest((prev) => ({ ...prev, language: lang }));
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedItineraries));
    } catch {
      // Ignore
    }
  }, [savedItineraries]);

  useEffect(() => {
    try {
      if (latestResult) {
        localStorage.setItem(STORAGE_KEYS.latest, JSON.stringify(latestResult));
      }
    } catch {
      // Ignore
    }
  }, [latestResult]);

  useEffect(() => {
    fetch('/api/data')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { places?: Place[]; offers?: LocalOffer[] } | null) => {
        if (d?.places?.length) setPlaces(d.places);
        if (d?.offers?.length) setOffers(d.offers);
      })
      .catch(() => {
        // Keep bundled fallback
      });

    fetch('/api/weather')
      .then((r) => (r.ok ? r.json() : null))
      .then((w: WeatherInfo | null) => {
        if (w) setWeather(w);
      })
      .catch(() => {
        // Keep seasonal mock fallback
      });
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const navigate = (target: NavPage) => {
    setPage(target);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const generateTrip = async (mode: 'gemini' | 'local', customReq?: TripRequest) => {
    const reqToSend = { ...(customReq ?? request), language: lang };
    setLoadingMode(mode);
    setErrorMsg(null);
    try {
      const endpoint = mode === 'gemini' ? '/api/agent/plan' : '/api/tools/plan';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqToSend),
      });
      const data = await resp.json() as PlanningResult & { error?: string };
      if (!resp.ok) {
        throw new Error(data.error ?? 'Failed to generate itinerary.');
      }
      setLatestResult(data);
      setSelectedPlanCode(data.comparison.recommendedPlanCode);
      setPage('planner');
      showToast(
        mode === 'gemini'
          ? lang === 'ur'
            ? 'جیمنائی اے آئی ایجنٹ نے دو سفرنامے تیار کر لیے۔'
            : 'Gemini AI Agent generated Plan A and Plan B.'
          : lang === 'ur'
            ? 'ٹول انجن نے 12 ٹولز چلا کر دو سفرنامے تیار کر لیے۔'
            : 'Tool Engine executed 12 tools and built Plan A & B.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.planner.geminiFallbackNotice);
    } finally {
      setLoadingMode(null);
    }
  };

  const handleRunDemo = () => {
    const demoReq: TripRequest = { ...DEFAULT_DEMO_REQUEST, language: lang };
    setRequest(demoReq);
    setPage('planner');
    void generateTrip('local', demoReq);
  };

  const handleSimulateRain = async () => {
    if (!latestResult) return;
    setReplanning(true);
    setErrorMsg(null);
    const activePlan = selectedPlanCode === 'A' ? latestResult.planA : latestResult.planB;
    const payload = {
      activePlan,
      request: { ...latestResult.request, language: lang },
      reducedRemainingHours: 3.5,
    };
    try {
      const endpoint = latestResult.engine === 'gemini-agent' ? '/api/agent/replan' : '/api/tools/replan';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) {
        const fallbackResp = await fetch('/api/tools/replan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!fallbackResp.ok) throw new Error('Replanning failed.');
        const replanData = await fallbackResp.json();
        setLatestResult({ ...latestResult, replanEvent: replanData });
      } else {
        const replanData = await resp.json();
        setLatestResult({ ...latestResult, replanEvent: replanData });
      }
      showToast(
        lang === 'ur'
          ? 'بارش اور بندش کے مطابق نیا انڈور پلان تیار ہو گیا۔'
          : 'Dynamic replan complete: switched to indoor rain-safe stops.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to simulate replanning.');
    } finally {
      setReplanning(false);
    }
  };

  const saveOrUpdateItinerary = (updated: PlanningResult) => {
    setLatestResult(updated);
    setSavedItineraries((prev) => {
      const exists = prev.some((i) => i.id === updated.id);
      if (exists) return prev.map((i) => (i.id === updated.id ? updated : i));
      return [updated, ...prev].slice(0, 12);
    });
  };

  const handleApprovePlan = (code: 'A' | 'B') => {
    if (!latestResult) return;
    const updated: PlanningResult = {
      ...latestResult,
      approvalStatus: 'approved',
      approvedPlanCode: code,
      approvedAt: new Date().toISOString(),
    };
    saveOrUpdateItinerary(updated);
    showToast(
      lang === 'ur'
        ? `پلان ${code} منظور کر کے محفوظ کر لیا گیا۔`
        : `Plan ${code} approved and saved to My Itineraries.`
    );
  };

  const handleApproveReplan = () => {
    if (!latestResult || !latestResult.replanEvent) return;
    const updated: PlanningResult = {
      ...latestResult,
      approvalStatus: 'approved',
      approvedPlanCode: selectedPlanCode,
      approvedAt: new Date().toISOString(),
      replanEvent: {
        ...latestResult.replanEvent,
        approvalStatus: 'approved',
      },
    };
    saveOrUpdateItinerary(updated);
    showToast(
      lang === 'ur'
        ? 'تبدیل شدہ سفرنامہ منظور اور محفوظ ہو گیا۔'
        : 'Revised rain-safe itinerary approved and saved.'
    );
  };

  const navItems: Array<{ id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'planner', label: t.nav.planner, icon: Sparkles },
    { id: 'explore', label: t.nav.explore, icon: Compass },
    { id: 'dining', label: t.nav.dining, icon: Utensils },
    { id: 'offers', label: t.nav.offers, icon: Tag },
    { id: 'accessibility', label: t.nav.accessibility, icon: Accessibility },
    { id: 'itineraries', label: t.nav.itineraries, icon: BookmarkCheck },
    { id: 'activity', label: t.nav.activity, icon: Activity },
    { id: 'about', label: t.nav.about, icon: Info },
  ];

  const activeNavLabel = navItems.find((n) => n.id === page)?.label ?? t.brand;

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#0F2744] flex">
      {/* Desktop Navy Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#0F2744] text-white sticky top-0 h-screen">
        <div className="px-5 py-6 border-b border-white/10">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-start cursor-pointer"
          >
            <span className="block text-base font-bold tracking-tight text-[#FAF8F4] whitespace-nowrap">
              {t.brand}
            </span>
            <span className="block text-xs text-[#E6C26E] mt-1">{t.tagline}</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer text-start ${
                  active
                    ? 'bg-[#065F46] text-white shadow-sm'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#E6C26E]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-medium text-[#FAF8F4] transition-colors cursor-pointer"
          >
            <MessageSquare className="h-4 w-4 text-[#E6C26E]" />
            <span>{t.actions.askAgent}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#0F2744]/50 backdrop-blur-[2px]"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-[#0F2744] text-white h-full shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <span className="text-base font-bold text-[#FAF8F4]">{t.brand}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-white/80 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer text-start ${
                      active ? 'bg-[#065F46] text-white' : 'text-white/80 hover:bg-white/10'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#E6C26E]' : ''}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#FAF8F4]/95 backdrop-blur border-b border-[#E5DEC9] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-[#0F2744] hover:bg-[#EFEAE0] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-[#0F2744] truncate whitespace-nowrap">
              {activeNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center p-0.5 bg-[#EFEAE0] rounded-xl border border-[#DFD7C5]">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'en' ? 'bg-white text-[#0F2744] shadow-sm' : 'text-slate-600 hover:text-[#0F2744]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('ur')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'ur' ? 'bg-white text-[#0F2744] shadow-sm' : 'text-slate-600 hover:text-[#0F2744]'
                }`}
              >
                اردو
              </button>
            </div>

            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#065F46] hover:bg-[#044735] text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {t.actions.askAgent}
            </button>
          </div>
        </header>

        {/* Transparent Mock Estimate Notice */}
        <div className="bg-[#F2EDE3] border-b border-[#E5DEC9] px-4 sm:px-6 lg:px-8 py-2 text-[11px] text-[#0F2744]/80">
          {t.mockBanner}
        </div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-7 max-w-6xl w-full mx-auto">
          {page === 'home' && (
            <HomePage
              lang={lang}
              places={places}
              offers={offers}
              weather={weather}
              onNavigate={navigate}
              onRunDemo={handleRunDemo}
            />
          )}
          {page === 'planner' && (
            <PlannerPage
              lang={lang}
              places={places}
              request={request}
              onChangeRequest={setRequest}
              result={latestResult}
              loadingMode={loadingMode}
              errorMsg={errorMsg}
              selectedPlanCode={selectedPlanCode}
              onSelectPlanCode={setSelectedPlanCode}
              onGenerate={(m) => void generateTrip(m)}
              onRunDemo={handleRunDemo}
              onApprovePlan={handleApprovePlan}
              onSimulateRain={() => void handleSimulateRain()}
              onApproveReplan={handleApproveReplan}
              onInspectActivity={() => navigate('activity')}
              replanning={replanning}
            />
          )}
          {page === 'explore' && <ExplorePage lang={lang} places={places} offers={offers} />}
          {page === 'dining' && <DiningPage lang={lang} places={places} offers={offers} />}
          {page === 'offers' && <OffersPage lang={lang} offers={offers} />}
          {page === 'accessibility' && <AccessibilityPage lang={lang} places={places} />}
          {page === 'itineraries' && (
            <ItinerariesPage
              lang={lang}
              saved={savedItineraries}
              onOpenPlan={(item) => {
                setLatestResult(item);
                setRequest(item.request);
                setSelectedPlanCode(item.approvedPlanCode ?? item.comparison.recommendedPlanCode);
                navigate('planner');
              }}
              onDeletePlan={(id) => {
                setSavedItineraries((prev) => prev.filter((p) => p.id !== id));
              }}
              onNavigate={navigate}
            />
          )}
          {page === 'activity' && (
            <ActivityPage
              lang={lang}
              latestResult={latestResult}
              extraToolLogs={extraToolLogs}
              onNavigate={navigate}
            />
          )}
          {page === 'about' && <AboutPage lang={lang} />}
        </main>

        <footer className="border-t border-[#E5DEC9] bg-white px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[#0F2744]">{t.brand} · {t.tagline}</span>
          <span className="text-[#9C7422] font-medium">{t.eventLabel}</span>
        </footer>
      </div>

      <AgentChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        lang={lang}
        tripContext={request}
        onNewToolLogs={(logs) => setExtraToolLogs((prev) => [...logs, ...prev].slice(0, 40))}
      />

      {toast && (
        <div className="fixed bottom-5 end-5 z-50 bg-[#0F2744] text-[#FAF8F4] border border-[#C89B3C]/40 text-xs font-medium px-4 py-3 rounded-xl shadow-xl max-w-sm">
          {toast}
        </div>
      )}
    </div>
  );
}
