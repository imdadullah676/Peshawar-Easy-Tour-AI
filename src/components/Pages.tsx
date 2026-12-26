import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  CloudSun,
  Compass,
  ExternalLink,
  Info,
  MapPin,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Umbrella,
  Users,
  Utensils,
  Wallet,
  Wrench,
} from 'lucide-react';
import type {
  Language,
  LocalOffer,
  Place,
  PlaceCategory,
  PlanningResult,
  ToolExecutionLog,
  TripRequest,
  WeatherInfo,
} from '../../shared/types.ts';
import { STARTING_LOCATIONS, TRANSPORT_RATES_PKR } from '../../shared/data/peshawarData.ts';
import { getText, type NavPage } from '../i18n.ts';
import { PlaceMedia } from './PlaceMedia.tsx';
import { PeshawarMap } from './PeshawarMap.tsx';
import { PlanView } from './PlanView.tsx';

// =========================================================================
// 1. HOME DASHBOARD
// =========================================================================
export function HomePage({
  lang,
  places,
  offers,
  weather,
  onNavigate,
  onRunDemo,
}: {
  lang: Language;
  places: Place[];
  offers: LocalOffer[];
  weather: WeatherInfo;
  onNavigate: (page: NavPage) => void;
  onRunDemo: () => void;
}) {
  const t = getText(lang);
  const indoorCount = places.filter((p) => p.indoor && p.rainSafe).length;
  const featured = [
    'peshawar_museum',
    'qissa_khwani_bazaar',
    'mahabat_khan_mosque',
    'sethi_house',
    'peshawar_zoo',
    'islamia_college',
  ]
    .map((id) => places.find((p) => p.id === id))
    .filter((p): p is Place => Boolean(p));

  return (
    <div className="space-y-10">
      {/* Premium Full-Width Hero with Bala Hisar Fort */}
      <section className="relative rounded-3xl overflow-hidden bg-[#0F2744] shadow-lg min-h-[420px] flex items-end">
        <img
          src="/src/assets/images/peshawar_bala_hisar_1798255497049.jpg"
          alt={lang === 'ur' ? 'قلعہ بالا حصار پشاور' : 'Bala Hisar Fort overlooking Peshawar at golden hour'}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1E35]/95 via-[#0B1E35]/55 to-[#0B1E35]/20" />
        <div className="relative z-10 w-full p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-5">
            <p className="text-xs font-semibold tracking-wide text-[#E6C26E]">
              {t.eventLabel} · {t.categoryLabel}
            </p>
            <h1
              className="text-3xl sm:text-5xl font-bold text-[#FAF8F4] leading-[1.12] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              {t.home.heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-xl">
              {t.home.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                {t.home.heroBtnPrimary}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FAF8F4]/95 hover:bg-white text-[#0F2744] text-sm font-semibold shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="h-4 w-4 text-[#065F46]" />
                {t.home.heroBtnSecondary}
              </button>
            </div>
          </div>

          <div className="shrink-0 bg-[#0F2744]/75 backdrop-blur-md border border-white/15 rounded-2xl px-5 py-4 text-white space-y-1 min-w-[200px]">
            <p className="text-[11px] text-[#E6C26E] font-medium">{t.home.weatherLabel}</p>
            <div className="flex items-center gap-2">
              <CloudSun className="h-5 w-5 text-[#E6C26E]" />
              <span className="text-2xl font-bold font-mono tabular-nums">{weather.tempC}°C</span>
            </div>
            <p className="text-xs text-white/85">
              {lang === 'ur' ? weather.conditionUr : weather.conditionEn}
            </p>
          </div>
        </div>
      </section>

      {/* 4-column overview metric strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">{t.home.quickStats.places}</p>
          <p className="text-3xl font-bold text-[#0F2744] mt-1 font-mono tabular-nums">{places.length}</p>
        </div>
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">{t.home.quickStats.tools}</p>
          <p className="text-3xl font-bold text-[#065F46] mt-1 font-mono tabular-nums">12</p>
        </div>
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">{t.home.quickStats.offers}</p>
          <p className="text-3xl font-bold text-[#9C7422] mt-1 font-mono tabular-nums">{offers.length}</p>
        </div>
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">{t.home.quickStats.indoor}</p>
          <p className="text-3xl font-bold text-[#0F766E] mt-1 font-mono tabular-nums">{indoorCount}</p>
        </div>
      </section>

      {/* Preloaded Demo Scenario Strip */}
      <section className="bg-gradient-to-r from-[#ECFDF5] via-[#FAF8F4] to-[#F3EDE0] border border-[#C7DDD4] rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm">
        <div className="space-y-1.5 max-w-2xl">
          <h2 className="text-xl font-semibold text-[#0F2744]">{t.home.demoCardTitle}</h2>
          <p className="text-sm text-slate-700 leading-relaxed">{t.home.demoCardDesc}</p>
        </div>
        <button
          type="button"
          onClick={onRunDemo}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#065F46] hover:bg-[#044735] text-white text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="h-4 w-4" />
          {t.actions.runDemo}
        </button>
      </section>

      {/* Featured Unique Photography Showcase */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0F2744]">{t.home.featuredTitle}</h2>
            <p className="text-sm text-slate-600 mt-1">{t.home.featuredSub}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#065F46] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'ur' ? 'تمام 24 مقامات دیکھیں' : 'View all 24 destinations'}
            <ArrowRight className={`h-4 w-4 ${lang === 'ur' ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((place) => (
            <button
              key={place.id}
              type="button"
              onClick={() => onNavigate('explore')}
              className="group text-start bg-white border border-[#E5DEC9] rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col"
            >
              <PlaceMedia place={place} lang={lang} className="aspect-[4/3] w-full" />
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#0F766E]">
                    {t.categories[place.category]} · {place.indoor ? t.common.rainSafe : t.common.outdoor}
                  </p>
                  <h3 className="text-lg font-semibold text-[#0F2744]">
                    {lang === 'ur' ? place.nameUr : place.nameEn}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {lang === 'ur' ? place.descriptionUr : place.descriptionEn}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#F1ECE2] flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span className="font-semibold text-[#065F46]">
                    {place.entryPriceAdultPkr === 0 ? t.common.free : `PKR ${place.entryPriceAdultPkr}`}
                  </span>
                  <span>
                    {place.estimatedDurationMin} {t.common.min}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

// =========================================================================
// 2. AI TRIP PLANNER
// =========================================================================
export function PlannerPage({
  lang,
  places,
  request,
  onChangeRequest,
  result,
  loadingMode,
  errorMsg,
  selectedPlanCode,
  onSelectPlanCode,
  onGenerate,
  onRunDemo,
  onApprovePlan,
  onSimulateRain,
  onApproveReplan,
  onInspectActivity,
  replanning,
}: {
  lang: Language;
  places: Place[];
  request: TripRequest;
  onChangeRequest: (next: TripRequest) => void;
  result: PlanningResult | null;
  loadingMode: 'gemini' | 'local' | null;
  errorMsg: string | null;
  selectedPlanCode: 'A' | 'B';
  onSelectPlanCode: (code: 'A' | 'B') => void;
  onGenerate: (mode: 'gemini' | 'local') => void;
  onRunDemo: () => void;
  onApprovePlan: (code: 'A' | 'B') => void;
  onSimulateRain: () => void;
  onApproveReplan: () => void;
  onInspectActivity: () => void;
  replanning: boolean;
}) {
  const t = getText(lang);
  const [validationError, setValidationError] = useState<string | null>(null);

  const prefOptions: PlaceCategory[] = ['heritage', 'museum', 'family', 'shopping', 'restaurant', 'park', 'cultural', 'religious'];

  const togglePref = (cat: PlaceCategory) => {
    const exists = request.preferences.includes(cat);
    const next = exists ? request.preferences.filter((c) => c !== cat) : [...request.preferences, cat];
    onChangeRequest({ ...request, preferences: next.length ? next : [cat] });
  };

  const handleSubmit = (mode: 'gemini' | 'local') => {
    if (request.adults < 1) {
      setValidationError(t.planner.validationVisitors);
      return;
    }
    if (request.totalBudgetPkr < 1000) {
      setValidationError(t.planner.validationBudget);
      return;
    }
    setValidationError(null);
    onGenerate(mode);
  };

  const totalPeople = request.adults + request.children + request.elderly;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0F2744]">{t.planner.title}</h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{t.planner.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onRunDemo}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#C7DDD4] bg-[#ECFDF5] hover:bg-[#D1FAE5] text-sm font-semibold text-[#065F46] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Play className="h-4 w-4" />
          {t.actions.runDemo}
        </button>
      </div>

      {/* Redesigned Form Card */}
      <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 sm:p-7 shadow-sm space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <label className="space-y-1.5 text-xs font-semibold text-[#0F2744]">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#065F46]" />
              {t.planner.startingLocation}
            </span>
            <select
              value={request.startingLocation}
              onChange={(e) => onChangeRequest({ ...request, startingLocation: e.target.value })}
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-normal text-[#0F2744] focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            >
              {STARTING_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {lang === 'ur' ? loc.labelUr : loc.labelEn}
                </option>
              ))}
            </select>
            <span className="block text-[11px] font-normal text-slate-500">
              {lang === 'ur' ? 'مثلاً صدر بازار یا یونیورسٹی ٹاؤن' : 'e.g., Saddar Bazaar or University Town'}
            </span>
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-[#0F2744]">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#065F46]" />
              {t.planner.travelDate}
            </span>
            <input
              type="date"
              value={request.travelDate}
              onChange={(e) => onChangeRequest({ ...request, travelDate: e.target.value })}
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-normal text-[#0F2744] focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            />
            <span className="block text-[11px] font-normal text-slate-500">
              {lang === 'ur' ? 'مقامات کے اوقات اور آفرز جانچے جائیں گے' : 'Checks mock days & valid offers'}
            </span>
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-[#0F2744]">
            <span className="flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-[#065F46]" />
              {t.planner.totalBudget}
            </span>
            <input
              type="number"
              min={500}
              max={500000}
              step={500}
              value={request.totalBudgetPkr}
              onChange={(e) => onChangeRequest({ ...request, totalBudgetPkr: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-mono tabular-nums font-medium text-[#0F2744] focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            />
            <span className="block text-[11px] font-normal text-slate-500">
              {lang === 'ur'
                ? `کل ${totalPeople} افراد کے لیے (مثلاً PKR 8,000)`
                : `For ${totalPeople} total visitors (e.g., 8000)`}
            </span>
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-[#0F2744]">
            <span>{t.planner.transport}</span>
            <select
              value={request.transportMode}
              onChange={(e) =>
                onChangeRequest({ ...request, transportMode: e.target.value as TripRequest['transportMode'] })
              }
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-normal text-[#0F2744] focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            >
              {(Object.keys(TRANSPORT_RATES_PKR) as Array<keyof typeof TRANSPORT_RATES_PKR>).map((k) => (
                <option key={k} value={k}>
                  {lang === 'ur' ? TRANSPORT_RATES_PKR[k].labelUr : TRANSPORT_RATES_PKR[k].labelEn}
                </option>
              ))}
            </select>
            <span className="block text-[11px] font-normal text-slate-500">
              {lang === 'ur' ? 'گروپ کے سائز کے مطابق گاڑیاں' : 'Auto-scales vehicle count for group'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-2 border-t border-[#EFEAE0]">
          <label className="space-y-1.5 text-xs font-semibold text-[#0F2744]">
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-[#0F766E]" />
              {t.planner.adults}
            </span>
            <input
              type="number"
              min={1}
              max={20}
              value={request.adults}
              onChange={(e) => onChangeRequest({ ...request, adults: Math.max(1, Number(e.target.value)) })}
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-[#0F2744]">
            <span>{t.planner.children}</span>
            <input
              type="number"
              min={0}
              max={15}
              value={request.children}
              onChange={(e) => onChangeRequest({ ...request, children: Math.max(0, Number(e.target.value)) })}
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-[#0F2744]">
            <span>{t.planner.elderly}</span>
            <input
              type="number"
              min={0}
              max={10}
              value={request.elderly}
              onChange={(e) => onChangeRequest({ ...request, elderly: Math.max(0, Number(e.target.value)) })}
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-[#0F2744]">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[#0F766E]" />
              {t.planner.hours}
            </span>
            <input
              type="number"
              min={2}
              max={14}
              value={request.availableHours}
              onChange={(e) => onChangeRequest({ ...request, availableHours: Math.max(2, Number(e.target.value)) })}
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-[#0F2744] col-span-2 sm:col-span-1">
            <span>{t.planner.walking}</span>
            <select
              value={request.walkingLimitation}
              onChange={(e) =>
                onChangeRequest({ ...request, walkingLimitation: e.target.value as TripRequest['walkingLimitation'] })
              }
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            >
              <option value="none">{t.planner.walkingNone}</option>
              <option value="minimal">{t.planner.walkingMinimal}</option>
              <option value="wheelchair">{t.planner.walkingWheelchair}</option>
            </select>
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-[#0F2744] col-span-2 sm:col-span-1">
            <span>{t.planner.foodPref}</span>
            <select
              value={request.foodPreference}
              onChange={(e) =>
                onChangeRequest({ ...request, foodPreference: e.target.value as TripRequest['foodPreference'] })
              }
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            >
              <option value="family_mild">{t.planner.foodMild}</option>
              <option value="traditional">{t.planner.foodTraditional}</option>
              <option value="vegetarian">{t.planner.foodVeg}</option>
              <option value="cafe_snacks">{t.planner.foodCafe}</option>
              <option value="any">{t.planner.foodAny}</option>
            </select>
          </label>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#0F2744]">{t.planner.preferences}</p>
          <div className="flex flex-wrap gap-2">
            {prefOptions.map((cat) => {
              const active = request.preferences.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => togglePref(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#065F46] text-white shadow-sm'
                      : 'bg-[#F2EDE3] text-[#0F2744] hover:bg-[#E7E0D1]'
                  }`}
                >
                  {t.categories[cat]}
                </button>
              );
            })}
          </div>
        </div>

        {validationError && (
          <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">
            {validationError}
          </p>
        )}

        {errorMsg && (
          <div className="text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{errorMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => handleSubmit('local')}
              className="text-xs font-semibold text-[#065F46] hover:underline whitespace-nowrap cursor-pointer"
            >
              {t.actions.generateLocal}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={loadingMode !== null}
            onClick={() => handleSubmit('gemini')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#065F46] hover:bg-[#044735] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            {loadingMode === 'gemini' ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {t.actions.generateAi}
          </button>

          <button
            type="button"
            disabled={loadingMode !== null}
            onClick={() => handleSubmit('local')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-[#0F2744]/25 bg-white hover:bg-[#FAF8F4] text-[#0F2744] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {loadingMode === 'local' ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4 text-[#0F766E]" />}
            {t.actions.generateLocal}
          </button>
        </div>

        {loadingMode && (
          <p className="text-xs text-[#0F766E] font-medium">
            {loadingMode === 'gemini' ? t.planner.runningGemini : t.planner.runningLocal}
          </p>
        )}
      </div>

      {result && (
        <PlanView
          result={result}
          places={places}
          lang={lang}
          selectedPlanCode={selectedPlanCode}
          onSelectPlanCode={onSelectPlanCode}
          onApprovePlan={onApprovePlan}
          onSimulateRain={onSimulateRain}
          onApproveReplan={onApproveReplan}
          onInspectActivity={onInspectActivity}
          replanning={replanning}
        />
      )}
    </div>
  );
}

// =========================================================================
// 3. EXPLORE PESHAWAR
// =========================================================================
export function ExplorePage({
  lang,
  places,
  offers,
}: {
  lang: Language;
  places: Place[];
  offers: LocalOffer[];
}) {
  const t = getText(lang);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<PlaceCategory | 'all'>('all');
  const [indoorOnly, setIndoorOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Show destinations with real unique generated photographs first so the top grid shines
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return places
      .filter((p) => {
        if (category !== 'all' && p.category !== category) return false;
        if (indoorOnly && !(p.indoor && p.rainSafe)) return false;
        if (q) {
          return (
            p.nameEn.toLowerCase().includes(q) ||
            p.nameUr.includes(q) ||
            p.areaEn.toLowerCase().includes(q) ||
            p.descriptionEn.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl)));
  }, [places, search, category, indoorOnly]);

  const categories: Array<PlaceCategory | 'all'> = [
    'all',
    'heritage',
    'museum',
    'park',
    'family',
    'restaurant',
    'shopping',
    'cafe',
    'religious',
    'cultural',
  ];

  const selected = places.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744]">{t.explore.title}</h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">{t.explore.subtitle}</p>
        <p className="text-xs text-[#9C7422] mt-1">{t.common.illustrativeNotice}</p>
      </div>

      <PeshawarMap places={filtered} lang={lang} onSelectPlace={setSelectedId} />

      {/* Filter Bar */}
      <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.explore.searchPlaceholder}
              className="w-full rounded-xl border border-[#D9D1C0] bg-[#FAF8F4] ps-10 pe-3.5 py-2.5 text-sm text-[#0F2744] focus:outline-none focus:ring-2 focus:ring-[#065F46]"
            />
          </div>
          <button
            type="button"
            onClick={() => setIndoorOnly((v) => !v)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              indoorOnly
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : 'bg-white text-[#0F2744] border-[#D9D1C0] hover:bg-[#FAF8F4]'
            }`}
          >
            <Umbrella className="h-4 w-4" />
            {t.explore.indoorOnly}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-[#0F2744] text-white shadow-sm'
                  : 'bg-[#F2EDE3] text-[#0F2744] hover:bg-[#E7E0D1]'
              }`}
            >
              {cat === 'all' ? t.explore.all : t.categories[cat]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-12 text-center space-y-3">
          <p className="text-sm text-slate-600">{t.explore.noResults}</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('all');
              setIndoorOnly(false);
            }}
            className="text-sm font-semibold text-[#065F46] hover:underline cursor-pointer"
          >
            {t.actions.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((p) => {
            const linkedOffers = offers.filter((o) => o.placeId === p.id || p.offerIds.includes(o.id));
            return (
              <div
                key={p.id}
                className="group bg-white border border-[#E5DEC9] rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
              >
                <PlaceMedia place={p} lang={lang} className="aspect-[4/3] w-full" />
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#0F766E]">
                      {t.categories[p.category]} · {p.indoor ? t.common.rainSafe : t.common.outdoor} ·{' '}
                      {lang === 'ur' ? p.areaUr : p.areaEn}
                    </p>
                    <h3 className="text-lg font-semibold text-[#0F2744]">
                      {lang === 'ur' ? p.nameUr : p.nameEn}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {lang === 'ur' ? p.descriptionUr : p.descriptionEn}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="pt-3 border-t border-[#F1ECE2] flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span className="font-semibold text-[#065F46]">
                        {p.entryPriceAdultPkr === 0 ? t.common.free : `PKR ${p.entryPriceAdultPkr} est.`}
                      </span>
                      <span>
                        {p.estimatedDurationMin} {t.common.min}
                      </span>
                      {linkedOffers.length > 0 && (
                        <span className="text-[#9C7422] font-semibold">
                          {linkedOffers[0].discountPercent}% off*
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      className="w-full py-2 px-4 rounded-xl bg-[#FAF8F4] hover:bg-[#065F46] text-[#0F2744] hover:text-white border border-[#E5DEC9] hover:border-[#065F46] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {t.actions.viewDetails}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2744]/50 backdrop-blur-[2px]"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#E5DEC9]"
            onClick={(e) => e.stopPropagation()}
          >
            <PlaceMedia place={selected} lang={lang} className="aspect-[16/10] w-full" />
            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-[#0F766E]">
                  {t.categories[selected.category]} · {lang === 'ur' ? selected.areaUr : selected.areaEn} · {t.common.mockEst} · {t.common.illustrativePhoto}
                </p>
                <h2 className="text-2xl font-bold text-[#0F2744] mt-0.5">
                  {lang === 'ur' ? selected.nameUr : selected.nameEn}
                </h2>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {lang === 'ur' ? selected.descriptionUr : selected.descriptionEn}
              </p>
              <dl className="grid grid-cols-2 gap-3 text-xs border-y border-[#EFEAE0] py-3.5">
                <div>
                  <dt className="text-slate-500">{lang === 'ur' ? 'اوقات' : 'Hours'}</dt>
                  <dd className="font-semibold text-[#0F2744] mt-0.5">
                    {lang === 'ur' ? selected.openingHoursLabelUr : selected.openingHoursLabelEn}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{lang === 'ur' ? 'ٹکٹ (بالغ / بچہ)' : 'Entry (Adult / Child)'}</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#065F46] mt-0.5">
                    PKR {selected.entryPriceAdultPkr} / {selected.entryPriceChildPkr}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{t.accessibility.elderlyScoreLabel}</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#0F2744] mt-0.5">
                    {selected.accessibility.elderlyScore}/5 · {selected.accessibility.walkingLevel}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{lang === 'ur' ? 'بارش میں محفوظ' : 'Rain Safe'}</dt>
                  <dd className="font-semibold text-[#0F2744] mt-0.5">
                    {selected.rainSafe ? t.common.yes : t.common.no}
                  </dd>
                </div>
              </dl>
              <p className="text-xs text-slate-600">
                {lang === 'ur' ? selected.accessibility.notesUr : selected.accessibility.notesEn}
              </p>
              <div className="flex items-center justify-between gap-3 pt-1">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${selected.lat},${selected.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#065F46] hover:underline"
                >
                  {t.actions.openMaps}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="px-5 py-2 rounded-xl bg-[#0F2744] hover:bg-[#1a3b64] text-white text-sm font-semibold cursor-pointer"
                >
                  {lang === 'ur' ? 'بند کریں' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 4. RESTAURANTS & LOCAL BUSINESSES
// =========================================================================
export function DiningPage({
  lang,
  places,
  offers,
}: {
  lang: Language;
  places: Place[];
  offers: LocalOffer[];
}) {
  const t = getText(lang);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const dining = places
    .filter((p) => p.category === 'restaurant' || p.category === 'cafe' || p.category === 'shopping')
    .sort((a, b) => Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl)));

  const selected = dining.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744]">{t.dining.title}</h1>
        <p className="text-sm text-slate-600 mt-1">{t.dining.subtitle}</p>
        <p className="text-xs text-[#9C7422] mt-1">{t.common.illustrativeNotice}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {dining.map((item) => {
          const itemOffers = offers.filter((o) => o.placeId === item.id || item.offerIds.includes(o.id));
          return (
            <div
              key={item.id}
              className="group bg-white border border-[#E5DEC9] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row"
            >
              <div className="sm:w-48 sm:min-h-[196px] shrink-0">
                <PlaceMedia place={item} lang={lang} className="aspect-[4/3] sm:aspect-auto sm:h-full w-full" />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#0F766E]">
                    {t.categories[item.category]} · {lang === 'ur' ? item.areaUr : item.areaEn} ·{' '}
                    {item.indoor ? t.common.rainSafe : t.common.outdoor}
                  </p>
                  <h3 className="text-base font-semibold text-[#0F2744]">
                    {lang === 'ur' ? item.nameUr : item.nameEn}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {lang === 'ur' ? item.descriptionUr : item.descriptionEn}
                  </p>
                  {item.averageMealCostPerPersonPkr && (
                    <p className="text-xs font-mono tabular-nums text-[#0F2744] flex items-center gap-1.5 pt-1">
                      <Utensils className="h-3.5 w-3.5 text-[#065F46]" />
                      {t.dining.avgMeal}: PKR {item.averageMealCostPerPersonPkr} ({t.common.mockEst})
                    </p>
                  )}
                  {item.specialtiesEn && (
                    <p className="text-xs text-slate-500">
                      {t.dining.specialties}: {(lang === 'ur' ? item.specialtiesUr : item.specialtiesEn)?.join(' · ')}
                    </p>
                  )}
                  {itemOffers.length > 0 && (
                    <p className="text-xs text-[#9C7422] font-semibold flex items-center gap-1 pt-0.5">
                      <Tag className="h-3 w-3" />
                      {lang === 'ur' ? itemOffers[0].titleUr : itemOffers[0].titleEn}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="w-full py-2 px-4 rounded-xl bg-[#FAF8F4] hover:bg-[#065F46] text-[#0F2744] hover:text-white border border-[#E5DEC9] hover:border-[#065F46] text-xs font-semibold transition-colors cursor-pointer"
                >
                  {t.actions.viewDetails}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Restaurant / Business Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2744]/50 backdrop-blur-[2px]"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#E5DEC9]"
            onClick={(e) => e.stopPropagation()}
          >
            <PlaceMedia place={selected} lang={lang} className="aspect-[16/10] w-full" />
            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-[#0F766E]">
                  {t.categories[selected.category]} · {lang === 'ur' ? selected.areaUr : selected.areaEn} · {t.common.mockEst} · {t.common.illustrativePhoto}
                </p>
                <h2 className="text-2xl font-bold text-[#0F2744] mt-0.5">
                  {lang === 'ur' ? selected.nameUr : selected.nameEn}
                </h2>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {lang === 'ur' ? selected.descriptionUr : selected.descriptionEn}
              </p>
              <dl className="grid grid-cols-2 gap-3 text-xs border-y border-[#EFEAE0] py-3.5">
                <div>
                  <dt className="text-slate-500">{lang === 'ur' ? 'اوقات' : 'Hours'}</dt>
                  <dd className="font-semibold text-[#0F2744] mt-0.5">
                    {lang === 'ur' ? selected.openingHoursLabelUr : selected.openingHoursLabelEn}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">
                    {selected.averageMealCostPerPersonPkr
                      ? t.dining.avgMeal
                      : lang === 'ur' ? 'ٹکٹ (بالغ / بچہ)' : 'Entry (Adult / Child)'}
                  </dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#065F46] mt-0.5">
                    {selected.averageMealCostPerPersonPkr
                      ? `PKR ${selected.averageMealCostPerPersonPkr}`
                      : `PKR ${selected.entryPriceAdultPkr} / ${selected.entryPriceChildPkr}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{t.accessibility.elderlyScoreLabel}</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#0F2744] mt-0.5">
                    {selected.accessibility.elderlyScore}/5 · {selected.accessibility.walkingLevel}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{lang === 'ur' ? 'بارش میں محفوظ' : 'Rain Safe'}</dt>
                  <dd className="font-semibold text-[#0F2744] mt-0.5">
                    {selected.rainSafe ? t.common.yes : t.common.no}
                  </dd>
                </div>
              </dl>
              {selected.specialtiesEn && (
                <p className="text-xs text-slate-600">
                  <span className="font-semibold text-[#0F2744]">{t.dining.specialties}:</span>{' '}
                  {(lang === 'ur' ? selected.specialtiesUr : selected.specialtiesEn)?.join(' · ')}
                </p>
              )}
              <p className="text-xs text-slate-600">
                {lang === 'ur' ? selected.accessibility.notesUr : selected.accessibility.notesEn}
              </p>
              <div className="flex items-center justify-between gap-3 pt-1">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${selected.lat},${selected.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#065F46] hover:underline"
                >
                  {t.actions.openMaps}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="px-5 py-2 rounded-xl bg-[#0F2744] hover:bg-[#1a3b64] text-white text-sm font-semibold cursor-pointer"
                >
                  {lang === 'ur' ? 'بند کریں' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 5. OFFERS & DISCOUNTS
// =========================================================================
export function OffersPage({ lang, offers }: { lang: Language; offers: LocalOffer[] }) {
  const t = getText(lang);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744]">{t.offers.title}</h1>
        <p className="text-sm text-slate-600 mt-1">{t.offers.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {offers.map((offer) => (
          <div key={offer.id} className="bg-white border border-[#E5DEC9] rounded-2xl p-6 shadow-sm space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#0F766E]">
                  {lang === 'ur' ? offer.businessNameUr : offer.businessNameEn} · {t.common.mockEst}
                </p>
                <h3 className="text-lg font-semibold text-[#0F2744] mt-0.5">
                  {lang === 'ur' ? offer.titleUr : offer.titleEn}
                </h3>
              </div>
              <span className="font-mono text-xl font-bold text-[#065F46] tabular-nums shrink-0">
                -{offer.discountPercent}%
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {lang === 'ur' ? offer.descriptionUr : offer.descriptionEn}
            </p>
            <dl className="grid grid-cols-3 gap-2 pt-3 border-t border-[#EFEAE0] text-xs">
              <div>
                <dt className="text-slate-500">{t.offers.minSpend}</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#0F2744]">PKR {offer.minSpendPkr}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{t.offers.maxSaving}</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#065F46]">PKR {offer.maxDiscountPkr}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{t.offers.expiry}</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#0F2744]">{offer.expiryDate}</dd>
              </div>
            </dl>
            <p className="text-[11px] text-slate-500">
              {t.offers.excluded}: {lang === 'ur' ? offer.excludedItemsUr : offer.excludedItemsEn}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// 6. FAMILY & ACCESSIBILITY PLANNER
// =========================================================================
export function AccessibilityPage({ lang, places }: { lang: Language; places: Place[] }) {
  const t = getText(lang);
  const [wheelchair, setWheelchair] = useState(true);
  const [stepFree, setStepFree] = useState(false);
  const [seating, setSeating] = useState(false);
  const [indoor, setIndoor] = useState(false);

  const filtered = places
    .filter((p) => {
      if (wheelchair && !p.accessibility.wheelchairAccessible) return false;
      if (stepFree && !p.accessibility.stepFreeEntry) return false;
      if (seating && !p.accessibility.seatingAvailable) return false;
      if (indoor && !p.accessibility.shadedOrIndoor) return false;
      return true;
    })
    .sort((a, b) => b.accessibility.elderlyScore - a.accessibility.elderlyScore);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744]">{t.accessibility.title}</h1>
        <p className="text-sm text-slate-600 mt-1">{t.accessibility.subtitle}</p>
      </div>

      <div className="bg-white border border-[#E5DEC9] rounded-2xl p-4 shadow-sm flex flex-wrap gap-2">
        {[
          { label: t.accessibility.wheelchairFilter, active: wheelchair, toggle: () => setWheelchair((v) => !v) },
          { label: t.accessibility.stepFreeFilter, active: stepFree, toggle: () => setStepFree((v) => !v) },
          { label: t.accessibility.seatingFilter, active: seating, toggle: () => setSeating((v) => !v) },
          { label: t.accessibility.indoorFilter, active: indoor, toggle: () => setIndoor((v) => !v) },
        ].map((f) => (
          <button
            key={f.label}
            type="button"
            onClick={f.toggle}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              f.active
                ? 'bg-[#065F46] text-white border-[#065F46] shadow-sm'
                : 'bg-[#FAF8F4] text-[#0F2744] border-[#D9D1C0] hover:bg-[#F2EDE3]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E5DEC9] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EFEAE0] bg-[#FAF8F4] text-xs text-slate-600">
                <th className="py-3.5 px-5 text-start font-semibold">{lang === 'ur' ? 'مقام' : 'Venue'}</th>
                <th className="py-3.5 px-3 text-center font-semibold">{t.accessibility.elderlyScoreLabel}</th>
                <th className="py-3.5 px-3 text-center font-semibold">{t.accessibility.walkingLabel}</th>
                <th className="py-3.5 px-3 text-center font-semibold">{lang === 'ur' ? 'انڈور' : 'Indoor'}</th>
                <th className="py-3.5 px-5 text-start font-semibold">{lang === 'ur' ? 'سہولت کا نوٹ' : 'Accessibility Notes'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE2]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAF8F4]/70">
                  <td className="py-3.5 px-5 font-semibold text-[#0F2744]">
                    <div>{lang === 'ur' ? p.nameUr : p.nameEn}</div>
                    <div className="text-xs font-normal text-slate-500">
                      {lang === 'ur' ? p.areaUr : p.areaEn} · {t.categories[p.category]}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono tabular-nums font-bold text-[#065F46]">
                    {p.accessibility.elderlyScore}/5
                  </td>
                  <td className="py-3.5 px-3 text-center text-xs text-slate-700 capitalize">
                    {t.common[p.accessibility.walkingLevel]}
                  </td>
                  <td className="py-3.5 px-3 text-center text-xs text-slate-700">
                    {p.indoor ? t.common.yes : t.common.no}
                  </td>
                  <td className="py-3.5 px-5 text-xs text-slate-600 max-w-md">
                    {lang === 'ur' ? p.accessibility.notesUr : p.accessibility.notesEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 7. MY ITINERARIES
// =========================================================================
export function ItinerariesPage({
  lang,
  saved,
  onOpenPlan,
  onDeletePlan,
  onNavigate,
}: {
  lang: Language;
  saved: PlanningResult[];
  onOpenPlan: (item: PlanningResult) => void;
  onDeletePlan: (id: string) => void;
  onNavigate: (page: NavPage) => void;
}) {
  const t = getText(lang);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744]">{t.itineraries.title}</h1>
        <p className="text-sm text-slate-600 mt-1">{t.itineraries.subtitle}</p>
      </div>

      {saved.length === 0 ? (
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-12 text-center space-y-3 shadow-sm">
          <Calendar className="h-9 w-9 text-[#0F766E] mx-auto" />
          <h3 className="text-base font-semibold text-[#0F2744]">{t.itineraries.emptyTitle}</h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">{t.itineraries.emptyDesc}</p>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#065F46] hover:bg-[#044735] text-white text-sm font-semibold cursor-pointer"
          >
            {t.itineraries.startPlanning}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {saved.map((item) => {
            const activeCode = item.approvedPlanCode ?? item.comparison.recommendedPlanCode;
            const plan = item.replanEvent
              ? item.replanEvent.updatedPlan
              : activeCode === 'A'
                ? item.planA
                : item.planB;
            return (
              <div key={item.id} className="bg-white border border-[#E5DEC9] rounded-2xl p-6 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      {item.approvalStatus === 'approved' ? (
                        <span className="text-[#065F46] font-semibold inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t.actions.approved}
                        </span>
                      ) : (
                        t.planner.pendingApproval
                      )}{' '}
                      · {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                    <h3 className="text-base font-semibold text-[#0F2744] mt-1">
                      {lang === 'ur' ? plan.labelUr : plan.labelEn}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePlan(item.id)}
                    aria-label={t.actions.remove}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {lang === 'ur' ? item.objectiveUr : item.objectiveEn}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-[#EFEAE0] text-xs tabular-nums">
                  <span className="font-mono font-bold text-[#0F2744]">
                    PKR {plan.budget.netTotalPkr.toLocaleString()} ({plan.stops.length} {t.common.stops})
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenPlan(item)}
                    className="text-[#065F46] font-semibold hover:underline cursor-pointer"
                  >
                    {t.itineraries.loadIntoPlanner}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 8. AI AGENT ACTIVITY & TRANSPARENCY
// =========================================================================
export function ActivityPage({
  lang,
  latestResult,
  extraToolLogs,
  onNavigate,
}: {
  lang: Language;
  latestResult: PlanningResult | null;
  extraToolLogs: ToolExecutionLog[];
  onNavigate: (page: NavPage) => void;
}) {
  const t = getText(lang);
  const allLogs = useMemo(() => {
    const base = latestResult?.toolLogs ?? [];
    const replanLogs = latestResult?.replanEvent?.toolLogs ?? [];
    return [...extraToolLogs, ...replanLogs, ...base];
  }, [latestResult, extraToolLogs]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744]">{t.activity.title}</h1>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">{t.activity.subtitle}</p>
      </div>

      {!latestResult && allLogs.length === 0 ? (
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-12 text-center space-y-3 shadow-sm">
          <Wrench className="h-9 w-9 text-[#0F766E] mx-auto" />
          <h3 className="text-base font-semibold text-[#0F2744]">{t.activity.noActivityTitle}</h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">{t.activity.noActivityDesc}</p>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#065F46] text-white text-sm font-semibold cursor-pointer"
          >
            {t.actions.planTrip}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {latestResult && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 shadow-sm space-y-2">
                <h3 className="text-sm font-semibold text-[#0F2744]">{t.activity.objectiveTitle}</h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {lang === 'ur' ? latestResult.objectiveUr : latestResult.objectiveEn}
                </p>
              </div>
              <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 shadow-sm space-y-2">
                <h3 className="text-sm font-semibold text-[#0F2744]">{t.activity.sourcesTitle}</h3>
                <ul className="space-y-1 text-xs text-slate-600 font-mono">
                  {latestResult.dataSourcesQueried.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="bg-white border border-[#E5DEC9] rounded-2xl overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-[#EFEAE0] bg-[#FAF8F4] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F2744]">{t.activity.toolsTitle}</h3>
              <span className="text-xs font-mono tabular-nums text-[#0F766E] font-medium">
                {allLogs.length} executions
              </span>
            </div>
            <div className="divide-y divide-[#F1ECE2]">
              {allLogs.map((log) => (
                <div key={log.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#065F46]">{log.toolName}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 capitalize">{log.source}</span>
                    </div>
                    <p className="text-slate-600 break-words">
                      <strong className="text-[#0F2744]">Input:</strong> {log.inputSummary}
                    </p>
                    <p className="text-slate-800 break-words">
                      <strong className="text-[#0F2744]">Result:</strong> {log.outputSummary}
                    </p>
                    {log.calculationDetail && (
                      <p className="text-[#0F766E] font-mono text-[11px]">{log.calculationDetail}</p>
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-slate-400 shrink-0">{log.durationMs}ms</span>
                </div>
              ))}
            </div>
          </div>

          {latestResult && latestResult.rejectedOptions.length > 0 && (
            <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 shadow-sm space-y-2">
              <h3 className="text-sm font-semibold text-[#0F2744]">{t.activity.rejectedTitle}</h3>
              <ul className="divide-y divide-[#F1ECE2] text-xs">
                {latestResult.rejectedOptions.map((r) => (
                  <li key={r.placeId} className="py-2.5 flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-[#0F2744]">{lang === 'ur' ? r.nameUr : r.nameEn}</span>
                    <span className="text-slate-600">{lang === 'ur' ? r.reasonUr : r.reasonEn}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 9. ABOUT THE PROJECT
// =========================================================================
export function AboutPage({ lang }: { lang: Language }) {
  const t = getText(lang);
  const toolsList = [
    { name: 'search_local_places()', descEn: 'Filters attractions by category, indoor rain safety, keywords, and ticket price.' },
    { name: 'search_restaurants()', descEn: 'Ranks family restaurants and cafes by cuisine preference, cost, and accessibility.' },
    { name: 'find_family_activities()', descEn: 'Selects kid-friendly and senior-suitable experiences.' },
    { name: 'check_opening_hours()', descEn: 'Validates arrival and departure windows against mock day schedules.' },
    { name: 'get_local_offers()', descEn: 'Checks eligible mock discounts by day, minimum spend, and place ID.' },
    { name: 'calculate_trip_budget()', descEn: 'Computes transparent PKR transport, entry, food, shopping, savings, and per-person totals.' },
    { name: 'estimate_travel_time()', descEn: 'Calculates road distance, vehicle count, duration, and rain-adjusted travel fees.' },
    { name: 'compare_trip_plans()', descEn: 'Evaluates Plan A (budget) vs. Plan B (comfort) with quantitative trade-offs.' },
    { name: 'check_accessibility()', descEn: 'Checks wheelchair ramps, walking effort, elderly comfort, and rain exposure.' },
    { name: 'generate_daily_itinerary()', descEn: 'Produces dual complete multi-stop itineraries linked to real dataset IDs.' },
    { name: 'replan_trip()', descEn: 'Preserves completed stops, drops closed outdoor venues, and substitutes indoor options.' },
    { name: 'explain_recommendation()', descEn: 'Generates clear justification linked to accessibility and offer calculations.' },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs font-semibold text-[#9C7422]">{t.eventLabel}</p>
        <h1 className="text-3xl font-bold text-[#0F2744] mt-1">{t.about.title}</h1>
        <p className="text-sm text-slate-600 mt-1">{t.about.subtitle}</p>
      </div>

      <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 shadow-sm space-y-3">
        <h2 className="text-base font-semibold text-[#0F2744] flex items-center gap-2">
          <Info className="h-4 w-4 text-[#065F46]" />
          {t.about.missionTitle}
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">{t.about.missionBody}</p>
      </div>

      <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-[#0F2744]">{t.about.toolsHeading}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {toolsList.map((tool) => (
            <div key={tool.name} className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#EAE3D5]">
              <p className="font-mono text-xs font-bold text-[#065F46]">{tool.name}</p>
              <p className="text-xs text-slate-600 mt-1">{tool.descEn}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
