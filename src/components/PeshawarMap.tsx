import React, { useMemo, useState } from 'react';
import { CloudRain, ExternalLink, MapPin } from 'lucide-react';
import type { ItineraryStop, Language, Place } from '../../shared/types.ts';

interface PeshawarMapProps {
  places: Place[];
  activeStops?: ItineraryStop[];
  secondaryStops?: ItineraryStop[];
  lang: Language;
  rainActive?: boolean;
  onSelectPlace?: (placeId: string) => void;
  title?: string;
}

const BOUNDS = {
  minLat: 33.986,
  maxLat: 34.026,
  minLng: 71.422,
  maxLng: 71.592,
};

function project(lat: number, lng: number, width: number, height: number) {
  const padX = 36;
  const padY = 30;
  const x = padX + ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * (width - padX * 2);
  const y = height - padY - ((lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * (height - padY * 2);
  return { x: Math.max(padX, Math.min(width - padX, x)), y: Math.max(padY, Math.min(height - padY, y)) };
}

export function PeshawarMap({
  places,
  activeStops,
  secondaryStops,
  lang,
  rainActive = false,
  onSelectPlace,
  title,
}: PeshawarMapProps) {
  const width = 760;
  const height = 340;
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const selectedPlace = useMemo(() => {
    if (!hoveredId) return null;
    return places.find((p) => p.id === hoveredId) ?? null;
  }, [hoveredId, places]);

  const activePath = useMemo(() => {
    if (!activeStops || activeStops.length < 2) return '';
    return activeStops
      .map((s) => {
        const pt = project(s.lat, s.lng, width, height);
        return `${pt.x},${pt.y}`;
      })
      .join(' ');
  }, [activeStops]);

  const secondaryPath = useMemo(() => {
    if (!secondaryStops || secondaryStops.length < 2) return '';
    return secondaryStops
      .map((s) => {
        const pt = project(s.lat, s.lng, width, height);
        return `${pt.x},${pt.y}`;
      })
      .join(' ');
  }, [secondaryStops]);

  const activeOrderById = useMemo(() => {
    const map = new Map<string, ItineraryStop>();
    activeStops?.forEach((s) => map.set(s.placeId, s));
    return map;
  }, [activeStops]);

  const districts = [
    { labelEn: 'Hayatabad', labelUr: 'حیات آباد', lat: 33.992, lng: 71.441 },
    { labelEn: 'University Town', labelUr: 'یونیورسٹی ٹاؤن', lat: 34.011, lng: 71.495 },
    { labelEn: 'Saddar / Cantt', labelUr: 'صدر / کینٹ', lat: 33.993, lng: 71.545 },
    { labelEn: 'Old City', labelUr: 'اندرون شہر', lat: 34.018, lng: 71.576 },
  ];

  const mainCorridor = [
    project(33.995, 71.430, width, height),
    project(34.002, 71.485, width, height),
    project(34.004, 71.545, width, height),
    project(34.012, 71.584, width, height),
  ]
    .map((p) => `${p.x},${p.y}`)
    .join(' ');

  return (
    <div className="bg-white border border-[#E5DEC9] rounded-2xl overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-[#EFEAE0]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F2744]">
          <MapPin className="h-4 w-4 text-[#065F46]" />
          <span>{title ?? (lang === 'ur' ? 'پشاور انٹرایکٹو نقشہ' : 'Interactive Peshawar Route Map')}</span>
          {rainActive && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] ms-2">
              <CloudRain className="h-3.5 w-3.5" />
              {lang === 'ur' ? 'بارش کا الرٹ فعال' : 'Rain simulation active'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#065F46] inline-block" />
            {activeStops ? (lang === 'ur' ? 'منتخب روٹ' : 'Active Route') : (lang === 'ur' ? 'انڈور' : 'Indoor / Safe')}
          </span>
          {!activeStops && (
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C89B3C] inline-block" />
              {lang === 'ur' ? 'کھلا مقام' : 'Outdoor / Park'}
            </span>
          )}
          <a
            href="https://www.google.com/maps/search/Peshawar+attractions/@34.0063,71.5529,12z"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#065F46] font-medium hover:underline whitespace-nowrap shrink-0"
          >
            {lang === 'ur' ? 'گوگل میپس' : 'Google Maps'}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      <div className={`relative ${rainActive ? 'bg-[#0F2744]/[0.06]' : 'bg-[#F7F4EC]'}`}>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block" role="img" aria-label="Peshawar route map">
          {[0.2, 0.4, 0.6, 0.8].map((f) => (
            <line key={`h-${f}`} x1={0} x2={width} y1={height * f} y2={height * f} stroke="#E7E0D1" strokeWidth={1} />
          ))}
          {[0.2, 0.4, 0.6, 0.8].map((f) => (
            <line key={`v-${f}`} x1={width * f} x2={width * f} y1={0} y2={height} stroke="#E7E0D1" strokeWidth={1} />
          ))}

          <polyline
            points={mainCorridor}
            fill="none"
            stroke="#D6CEBC"
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={mainCorridor}
            fill="none"
            stroke="#FAF8F4"
            strokeWidth={2.5}
            strokeDasharray="6 6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {rainActive &&
            Array.from({ length: 18 }).map((_, i) => (
              <line
                key={`rain-${i}`}
                x1={40 + i * 42}
                y1={0}
                x2={20 + i * 42}
                y2={height}
                stroke="#0F766E"
                strokeOpacity={0.18}
                strokeWidth={1}
                strokeDasharray="8 16"
              />
            ))}

          {districts.map((d) => {
            const pt = project(d.lat, d.lng, width, height);
            return (
              <text
                key={d.labelEn}
                x={pt.x}
                y={pt.y}
                textAnchor="middle"
                fill="#5A6676"
                fontSize={11}
                fontWeight={600}
              >
                {lang === 'ur' ? d.labelUr : d.labelEn}
              </text>
            );
          })}

          {secondaryPath && (
            <polyline
              points={secondaryPath}
              fill="none"
              stroke="#94A3B8"
              strokeWidth={2}
              strokeDasharray="5 5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {activePath && (
            <polyline
              points={activePath}
              fill="none"
              stroke="#065F46"
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {places.map((p) => {
            const pt = project(p.lat, p.lng, width, height);
            const activeStop = activeOrderById.get(p.id);
            const isHovered = hoveredId === p.id;

            if (activeStop) {
              const fill =
                activeStop.status === 'completed'
                  ? '#065F46'
                  : activeStop.status === 'replaced_added'
                    ? '#0F766E'
                    : '#0F2744';
              return (
                <g
                  key={p.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredId(p.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectPlace?.(p.id)}
                >
                  <circle cx={pt.x} cy={pt.y} r={isHovered ? 15 : 13} fill={fill} stroke="#FAF8F4" strokeWidth={2.5} />
                  <text x={pt.x} y={pt.y + 4} textAnchor="middle" fill="#FAF8F4" fontSize={11} fontWeight={700}>
                    {activeStop.stopOrder}
                  </text>
                </g>
              );
            }

            return (
              <g
                key={p.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(p.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelectPlace?.(p.id)}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 8 : activeStops ? 3.5 : 6}
                  fill={activeStops ? '#C8C1B2' : p.indoor ? '#065F46' : '#C89B3C'}
                  stroke="#FFFFFF"
                  strokeWidth={1.8}
                  opacity={activeStops ? 0.7 : 0.95}
                />
              </g>
            );
          })}
        </svg>

        {selectedPlace && (
          <div className="absolute bottom-3 start-3 max-w-xs bg-white/95 backdrop-blur border border-[#E5DEC9] rounded-xl px-3.5 py-2.5 shadow-md">
            <p className="text-xs font-semibold text-[#0F2744]">
              {lang === 'ur' ? selectedPlace.nameUr : selectedPlace.nameEn}
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {lang === 'ur' ? selectedPlace.areaUr : selectedPlace.areaEn} ·{' '}
              {selectedPlace.indoor
                ? lang === 'ur'
                  ? 'انڈور / بارش میں محفوظ'
                  : 'Indoor / Rain-safe'
                : lang === 'ur'
                  ? 'آؤٹ ڈور'
                  : 'Outdoor'}{' '}
              · {selectedPlace.entryPriceAdultPkr === 0 ? (lang === 'ur' ? 'مفت' : 'Free') : `PKR ${selectedPlace.entryPriceAdultPkr}`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
