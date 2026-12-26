import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CloudRain,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  Umbrella,
  Wallet,
} from 'lucide-react';
import type { Language, Place, PlanningResult, ReplanResult, TripPlan } from '../../shared/types.ts';
import { getText } from '../i18n.ts';
import { PeshawarMap } from './PeshawarMap.tsx';

interface PlanViewProps {
  result: PlanningResult;
  places: Place[];
  lang: Language;
  selectedPlanCode: 'A' | 'B';
  onSelectPlanCode: (code: 'A' | 'B') => void;
  onApprovePlan: (code: 'A' | 'B') => void;
  onSimulateRain: () => void;
  onApproveReplan: () => void;
  onInspectActivity: () => void;
  replanning: boolean;
}

function PlanStopTimeline({
  plan,
  lang,
  replanEvent,
}: {
  plan: TripPlan;
  lang: Language;
  replanEvent?: ReplanResult;
}) {
  const t = getText(lang);

  return (
    <div className="space-y-4">
      {plan.stops.map((stop) => {
        const statusText =
          stop.status === 'completed'
            ? t.planner.replanCompleted
            : stop.status === 'replaced_added'
              ? t.planner.replanAdded
              : stop.status === 'removed'
                ? t.planner.replanRemoved
                : null;

        return (
          <div
            key={`${plan.id}-${stop.stopOrder}-${stop.placeId}`}
            className="rounded-xl bg-[#FAF8F4] border border-[#EAE3D5] p-4 flex flex-col sm:flex-row gap-4 transition-shadow hover:shadow-sm"
          >
            <div className="flex sm:flex-col items-center sm:items-start gap-2.5 sm:w-28 shrink-0">
              <div
                className={`h-8 w-8 rounded-xl text-xs font-bold flex items-center justify-center tabular-nums shadow-sm ${
                  stop.status === 'completed'
                    ? 'bg-[#065F46] text-white'
                    : stop.status === 'replaced_added'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#0F2744] text-white'
                }`}
              >
                {stop.stopOrder}
              </div>
              <div className="font-mono text-xs font-medium text-[#0F2744] tabular-nums">
                {stop.arrivalTime} – {stop.departureTime}
              </div>
              {statusText && (
                <span
                  className={`text-[11px] font-semibold ${
                    stop.status === 'completed'
                      ? 'text-[#065F46]'
                      : stop.status === 'replaced_added'
                        ? 'text-[#0F766E]'
                        : 'text-rose-700'
                  }`}
                >
                  {statusText}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-base font-semibold text-[#0F2744]">
                  {lang === 'ur' ? stop.placeNameUr : stop.placeNameEn}
                </h4>
                <span className="font-mono text-sm font-bold text-[#065F46] tabular-nums">
                  PKR {stop.totalStopCostPkr.toLocaleString()}
                </span>
              </div>

              <p className="text-xs text-slate-600">
                {t.categories[stop.category]} · {stop.indoor ? t.common.indoor : t.common.outdoor} ·{' '}
                {t.common.travelTime}: {stop.travelTimeMin} {t.common.min} ({stop.travelDistanceKm} {t.common.km}) ·{' '}
                {t.common.visitDuration}: {stop.visitDurationMin} {t.common.min}
              </p>

              <p className="text-sm text-slate-700 leading-relaxed">
                {lang === 'ur' ? stop.reasonUr : stop.reasonEn}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-600 tabular-nums">
                <span>
                  {lang === 'ur' ? 'سواری' : 'Transport'}: PKR {stop.transportCostPkr.toLocaleString()}
                </span>
                <span>
                  {lang === 'ur' ? 'ٹکٹ' : 'Entry'}: {stop.entryCostPkr === 0 ? t.common.free : `PKR ${stop.entryCostPkr.toLocaleString()}`}
                </span>
                {stop.foodCostPkr > 0 && (
                  <span>
                    {lang === 'ur' ? 'کھانا' : 'Food'}: PKR {stop.foodCostPkr.toLocaleString()}
                  </span>
                )}
                {stop.discountSavedPkr > 0 && (
                  <span className="text-[#065F46] font-semibold inline-flex items-center gap-1">
                    <Tag className="h-3 w-3" />
                    -{`PKR ${stop.discountSavedPkr.toLocaleString()}`}
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-500">
                {lang === 'ur' ? stop.accessibilityNoteUr : stop.accessibilityNoteEn}
              </p>
            </div>
          </div>
        );
      })}

      {replanEvent && replanEvent.removedStopIds.length > 0 && (
        <div className="pt-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            {lang === 'ur'
              ? `ہٹائے گئے مقامات: ${replanEvent.closedVenueNameUr} (بند اور بارش کے باعث)`
              : `Removed from schedule: ${replanEvent.closedVenueNameEn} (closed & exposed during heavy rain)`}
          </span>
        </div>
      )}
    </div>
  );
}

export function PlanView({
  result,
  places,
  lang,
  selectedPlanCode,
  onSelectPlanCode,
  onApprovePlan,
  onSimulateRain,
  onApproveReplan,
  onInspectActivity,
  replanning,
}: PlanViewProps) {
  const t = getText(lang);
  const activeBasePlan = selectedPlanCode === 'A' ? result.planA : result.planB;
  const displayedPlan = result.replanEvent ? result.replanEvent.updatedPlan : activeBasePlan;
  const isApproved = result.replanEvent
    ? result.replanEvent.approvalStatus === 'approved'
    : result.approvalStatus === 'approved' && result.approvedPlanCode === selectedPlanCode;

  return (
    <div className="space-y-6">
      {/* Objective & Engine Summary */}
      <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-3xl">
            <p className="text-xs font-medium text-[#0F766E]">
              {result.engine === 'gemini-agent'
                ? `Gemini AI Agent (${result.modelUsed ?? 'gemini-helium'}) · ${result.toolLogs.length} tool steps`
                : `Structured Tool Engine · ${result.toolLogs.length} tool steps`}
            </p>
            <h3 className="text-lg font-semibold text-[#0F2744]">
              {lang === 'ur' ? result.objectiveUr : result.objectiveEn}
            </h3>
          </div>
          <button
            type="button"
            onClick={onInspectActivity}
            className="text-xs font-semibold text-[#065F46] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.actions.viewActivity}
          </button>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed border-t border-[#EFEAE0] pt-3">
          {lang === 'ur' ? result.agentNarrativeUr : result.agentNarrativeEn}
        </p>
      </div>

      {/* Prominent Cost Highlight Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#0F2744] text-white rounded-2xl p-5 shadow-sm">
          <p className="text-xs text-white/75">{t.planner.netTotal}</p>
          <p className="text-2xl font-bold font-mono tabular-nums mt-1">
            PKR {displayedPlan.budget.netTotalPkr.toLocaleString()}
          </p>
          <p className="text-[11px] text-[#E6C26E] mt-1">
            {lang === 'ur' ? displayedPlan.labelUr : displayedPlan.labelEn}
          </p>
        </div>
        <div
          className={`rounded-2xl p-5 border shadow-sm ${
            displayedPlan.budget.remainingPkr < 0
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-[#ECFDF5] border-[#065F46]/20 text-[#065F46]'
          }`}
        >
          <p className="text-xs opacity-80">{t.planner.remaining}</p>
          <p className="text-2xl font-bold font-mono tabular-nums mt-1">
            PKR {displayedPlan.budget.remainingPkr.toLocaleString()}
          </p>
          <p className="text-[11px] mt-1 font-medium">
            {displayedPlan.budget.exceedsBudget ? t.planner.overBudgetWarning : t.planner.underBudgetGood}
          </p>
        </div>
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 shadow-sm">
          <p className="text-xs text-slate-500">{t.planner.offerSavings}</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F766E] mt-1">
            PKR {displayedPlan.budget.offerSavingsPkr.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {t.planner.perPerson}: PKR {displayedPlan.budget.costPerPersonPkr.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Plan A vs Plan B Comparison Table */}
      <div className="bg-white border border-[#E5DEC9] rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#0F2744]">{t.planner.planComparisonTitle}</h3>
            <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
              {lang === 'ur' ? result.comparison.reasonUr : result.comparison.reasonEn}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F2EDE3] rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => onSelectPlanCode('A')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedPlanCode === 'A'
                  ? 'bg-[#065F46] text-white shadow-sm'
                  : 'text-[#0F2744] hover:bg-white/60'
              }`}
            >
              {lang === 'ur' ? 'پلان اے (کفایتی)' : 'Budget-Friendly (A)'}
            </button>
            <button
              type="button"
              onClick={() => onSelectPlanCode('B')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedPlanCode === 'B'
                  ? 'bg-[#0F2744] text-white shadow-sm'
                  : 'text-[#0F2744] hover:bg-white/60'
              }`}
            >
              {lang === 'ur' ? 'پلان بی (آرام دہ)' : 'Comfortable (B)'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EFEAE0] text-xs text-slate-600 bg-[#FAF8F4]">
                <th className="py-3 px-5 text-start font-semibold">{lang === 'ur' ? 'پیمانہ' : 'Criteria'}</th>
                <th className="py-3 px-4 text-end font-semibold text-[#065F46]">
                  {lang === 'ur' ? 'پلان اے: کفایتی' : 'Plan A: Budget-Friendly'}
                  {result.comparison.recommendedPlanCode === 'A' ? ' ★' : ''}
                </th>
                <th className="py-3 px-5 text-end font-semibold text-[#0F2744]">
                  {lang === 'ur' ? 'پلان بی: آرام دہ' : 'Plan B: Comfortable'}
                  {result.comparison.recommendedPlanCode === 'B' ? ' ★' : ''}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE2]">
              {result.comparison.rows.map((row) => (
                <tr key={row.metricEn} className="hover:bg-[#FAF8F4]/70">
                  <td className="py-2.5 px-5 text-slate-700">
                    {lang === 'ur' ? row.metricUr : row.metricEn}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-end font-mono tabular-nums ${
                      row.advantage === 'A' ? 'text-[#065F46] font-semibold' : 'text-slate-700'
                    }`}
                  >
                    {row.planAValue}
                  </td>
                  <td
                    className={`py-2.5 px-5 text-end font-mono tabular-nums ${
                      row.advantage === 'B' ? 'text-[#0F2744] font-semibold' : 'text-slate-700'
                    }`}
                  >
                    {row.planBValue}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dynamic Rain & Venue Closure Simulation Callout */}
      <div className="bg-gradient-to-r from-[#0F2744] to-[#0F4C5C] text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#E6C26E]">
            <CloudRain className="h-4 w-4" />
            <span>{t.planner.replanTitle}</span>
          </div>
          <p className="text-xs text-white/90 leading-relaxed">
            {result.replanEvent
              ? lang === 'ur'
                ? result.replanEvent.explanationUr
                : result.replanEvent.explanationEn
              : t.planner.replanSub}
          </p>
          {result.replanEvent && (
            <p className="text-xs font-mono text-[#A7F3D0] tabular-nums pt-1">
              {lang === 'ur' ? 'پچھلا خرچ' : 'Previous'}: PKR {result.replanEvent.previousNetCostPkr.toLocaleString()} →{' '}
              {lang === 'ur' ? 'نیا خرچ' : 'Revised'}: PKR {result.replanEvent.newNetCostPkr.toLocaleString()} ·{' '}
              {lang === 'ur' ? 'باقی وقت' : 'Time window'}: {result.replanEvent.remainingHoursAvailable} {t.common.hrs}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onSimulateRain}
          disabled={replanning}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#FAF8F4] text-[#0F2744] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 shadow-sm"
        >
          {replanning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Umbrella className="h-4 w-4 text-[#065F46]" />}
          {t.actions.simulateRain}
        </button>
      </div>

      {/* Main Itinerary + Map + Budget Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <PeshawarMap
            places={places}
            activeStops={displayedPlan.stops}
            secondaryStops={result.replanEvent ? activeBasePlan.stops : undefined}
            lang={lang}
            rainActive={Boolean(result.replanEvent)}
            title={lang === 'ur' ? displayedPlan.labelUr : displayedPlan.labelEn}
          />

          <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFEAE0]">
              <div>
                <h3 className="text-base font-semibold text-[#0F2744]">
                  {lang === 'ur' ? displayedPlan.labelUr : displayedPlan.labelEn}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'ur' ? displayedPlan.styleUr : displayedPlan.styleEn}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#065F46]" />
                  {Math.round((displayedPlan.totalDurationMinutes / 60) * 10) / 10} {t.common.hrs}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#065F46]" />
                  {displayedPlan.stops.length} {t.common.stops}
                </span>
              </div>
            </div>

            <PlanStopTimeline plan={displayedPlan} lang={lang} replanEvent={result.replanEvent} />
          </div>
        </div>

        {/* Budget Ledger + Human Approval */}
        <div className="space-y-5">
          <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#0F2744] flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[#065F46]" />
                {t.planner.budgetLedgerTitle}
              </h3>
              <span
                className={`text-xs font-semibold ${
                  displayedPlan.budget.exceedsBudget ? 'text-rose-700' : 'text-[#065F46]'
                }`}
              >
                {displayedPlan.budget.exceedsBudget ? (lang === 'ur' ? 'حد سے زیادہ' : 'Over Limit') : t.planner.underBudgetGood}
              </span>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">{t.planner.transportCost}</dt>
                <dd className="font-mono tabular-nums text-[#0F2744]">
                  PKR {displayedPlan.budget.transportPkr.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">{t.planner.entryCost}</dt>
                <dd className="font-mono tabular-nums text-[#0F2744]">
                  PKR {displayedPlan.budget.entryTicketsPkr.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">{t.planner.foodCost}</dt>
                <dd className="font-mono tabular-nums text-[#0F2744]">
                  PKR {displayedPlan.budget.foodPkr.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">{t.planner.shoppingCost}</dt>
                <dd className="font-mono tabular-nums text-[#0F2744]">
                  PKR {displayedPlan.budget.shoppingAllowancePkr.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">{t.planner.miscCost}</dt>
                <dd className="font-mono tabular-nums text-[#0F2744]">
                  PKR {displayedPlan.budget.miscBufferPkr.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#EFEAE0]">
                <dt className="text-slate-600">{t.planner.grossTotal}</dt>
                <dd className="font-mono tabular-nums text-slate-700">
                  PKR {displayedPlan.budget.grossTotalPkr.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between text-[#065F46]">
                <dt>{t.planner.offerSavings}</dt>
                <dd className="font-mono tabular-nums font-medium">
                  -PKR {displayedPlan.budget.offerSavingsPkr.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-[#DDD4C1] text-base font-bold text-[#0F2744]">
                <dt>{t.planner.netTotal}</dt>
                <dd className="font-mono tabular-nums">
                  PKR {displayedPlan.budget.netTotalPkr.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <dt>{t.planner.remaining}</dt>
                <dd
                  className={`font-mono tabular-nums font-semibold ${
                    displayedPlan.budget.remainingPkr < 0 ? 'text-rose-700' : 'text-[#065F46]'
                  }`}
                >
                  PKR {displayedPlan.budget.remainingPkr.toLocaleString()}
                </dd>
              </div>
            </dl>

            {displayedPlan.budget.eligibleOffersApplied.length > 0 && (
              <div className="pt-3 border-t border-[#EFEAE0] space-y-1">
                <p className="text-xs font-semibold text-[#0F2744]">
                  {lang === 'ur' ? 'شامل کردہ تخمینی آفرز:' : 'Applied mock offers:'}
                </p>
                {displayedPlan.budget.eligibleOffersApplied.map((o) => (
                  <p key={o.offerId} className="text-xs text-[#065F46] flex justify-between gap-2">
                    <span className="truncate">{lang === 'ur' ? o.businessNameUr : o.businessNameEn}</span>
                    <span className="font-mono tabular-nums shrink-0">-PKR {o.savedPkr}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Human Approval Gate */}
          <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F2744]">
              {isApproved ? (
                <CheckCircle2 className="h-4 w-4 text-[#065F46]" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-[#C89B3C]" />
              )}
              <span>{isApproved ? t.actions.approved : t.planner.pendingApproval}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{t.planner.approvalNote}</p>
            <button
              type="button"
              onClick={() => (result.replanEvent ? onApproveReplan() : onApprovePlan(selectedPlanCode))}
              disabled={isApproved}
              className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                isApproved
                  ? 'bg-[#ECFDF5] text-[#065F46] border border-[#065F46]/25 cursor-default'
                  : 'bg-[#065F46] hover:bg-[#044735] text-white shadow-sm'
              }`}
            >
              {isApproved ? <CheckCircle2 className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              {isApproved
                ? t.actions.approved
                : result.replanEvent
                  ? t.actions.approveReplan
                  : `${t.actions.approvePlan} (${selectedPlanCode})`}
            </button>
          </div>

          {result.rejectedOptions.length > 0 && (
            <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 shadow-sm space-y-2.5">
              <h4 className="text-xs font-semibold text-[#0F2744]">{t.planner.rejectedTitle}</h4>
              <ul className="space-y-2">
                {result.rejectedOptions.map((opt) => (
                  <li key={opt.placeId} className="text-xs text-slate-600">
                    <span className="font-semibold text-[#0F2744]">
                      {lang === 'ur' ? opt.nameUr : opt.nameEn}:
                    </span>{' '}
                    {lang === 'ur' ? opt.reasonUr : opt.reasonEn}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
