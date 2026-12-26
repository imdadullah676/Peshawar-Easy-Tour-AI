import React, { useLayoutEffect, useRef, useState } from 'react';
import { Building2, Coffee, Compass, Landmark, ShoppingBag, Trees, Users, Utensils } from 'lucide-react';
import type { Language, Place } from '../../shared/types.ts';

const TONE_MAP: Record<Place['accentTone'], { bg: string; iconBg: string; accent: string; sub: string }> = {
  blue: {
    bg: 'from-[#0F2744]/8 via-[#FAF8F4] to-[#0F766E]/12',
    iconBg: 'bg-white text-[#0F2744] ring-1 ring-[#0F2744]/10',
    accent: 'text-[#0F2744]',
    sub: 'text-[#0F766E]',
  },
  green: {
    bg: 'from-[#065F46]/10 via-[#FAF8F4] to-[#0D9488]/12',
    iconBg: 'bg-white text-[#065F46] ring-1 ring-[#065F46]/15',
    accent: 'text-[#065F46]',
    sub: 'text-[#0F766E]',
  },
  slate: {
    bg: 'from-[#0F2744]/10 via-[#F2EDE3] to-[#0F2744]/5',
    iconBg: 'bg-white text-[#0F2744] ring-1 ring-[#0F2744]/12',
    accent: 'text-[#0F2744]',
    sub: 'text-slate-600',
  },
  amber: {
    bg: 'from-[#C89B3C]/16 via-[#FAF8F4] to-[#065F46]/8',
    iconBg: 'bg-white text-[#9C7422] ring-1 ring-[#C89B3C]/25',
    accent: 'text-[#0F2744]',
    sub: 'text-[#9C7422]',
  },
  teal: {
    bg: 'from-[#0F766E]/12 via-[#FAF8F4] to-[#C89B3C]/10',
    iconBg: 'bg-white text-[#0F766E] ring-1 ring-[#0F766E]/20',
    accent: 'text-[#0F2744]',
    sub: 'text-[#0F766E]',
  },
};

function CategoryIcon({ category, className }: { category: Place['category']; className?: string }) {
  switch (category) {
    case 'heritage':
    case 'religious':
      return <Landmark className={className} />;
    case 'museum':
    case 'cultural':
      return <Building2 className={className} />;
    case 'park':
      return <Trees className={className} />;
    case 'shopping':
      return <ShoppingBag className={className} />;
    case 'family':
      return <Users className={className} />;
    case 'restaurant':
      return <Utensils className={className} />;
    case 'cafe':
      return <Coffee className={className} />;
    default:
      return <Compass className={className} />;
  }
}

export function PlaceMedia({
  place,
  lang,
  className = 'aspect-[4/3] w-full',
}: {
  place: Pick<Place, 'nameEn' | 'nameUr' | 'areaEn' | 'areaUr' | 'category' | 'imageUrl' | 'accentTone'>;
  lang: Language;
  className?: string;
  showTitleFallback?: boolean;
}) {
  const imageUrl = place.imageUrl?.trim() || undefined;
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const isLoaded = Boolean(imageUrl) && loadedUrl === imageUrl;
  const isFailed = !imageUrl || failedUrl === imageUrl;

  // Synchronously detect cached or fast-completing images so the skeleton never gets stuck over opacity-0
  useLayoutEffect(() => {
    if (!imageUrl || failedUrl === imageUrl) return;
    const el = imgRef.current;
    if (el && el.complete) {
      if (el.naturalWidth > 0) {
        setLoadedUrl(imageUrl);
      } else {
        setFailedUrl(imageUrl);
      }
    }
  }, [imageUrl, failedUrl]);

  const label = lang === 'ur' ? place.nameUr : place.nameEn;
  const area = lang === 'ur' ? place.areaUr : place.areaEn;
  const tone = TONE_MAP[place.accentTone] ?? TONE_MAP.teal;

  if (imageUrl && !isFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#EDE8DE] ${className}`}>
        {!isLoaded && (
          <div className="image-skeleton absolute inset-0 z-0 pointer-events-none" aria-hidden="true" />
        )}
        <img
          key={imageUrl}
          ref={imgRef}
          src={imageUrl}
          alt={
            lang === 'ur'
              ? `${place.nameUr}، ${place.areaUr} پشاور`
              : `${place.nameEn} in ${place.areaEn}, Peshawar`
          }
          referrerPolicy="no-referrer"
          decoding="async"
          onLoad={() => setLoadedUrl(imageUrl)}
          onError={() => setFailedUrl(imageUrl)}
          className={`relative z-10 h-full w-full object-cover transition-all duration-300 group-hover:scale-105 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${tone.bg} flex flex-col items-center justify-center p-5 ${className}`}
      role="img"
      aria-label={label}
    >
      {/* Subtle architectural archway motif — destination-specific fallback */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.09] text-[#0F2744]"
        viewBox="0 0 240 160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 160 V95 Q60 15 120 95 T240 95 V160 Z" fill="currentColor" />
        <path d="M24 160 V112 Q72 48 120 112 T216 112 V160 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="120" cy="40" r="10" fill="none" stroke="#C89B3C" strokeWidth="1.5" />
      </svg>

      <div className="relative z-10 flex flex-col items-center text-center gap-2 max-w-[85%]">
        <div className={`h-11 w-11 rounded-2xl shadow-sm flex items-center justify-center ${tone.iconBg}`}>
          <CategoryIcon category={place.category} className="h-5 w-5" />
        </div>
        <div className="space-y-0.5">
          <p className={`text-sm font-semibold leading-snug line-clamp-1 ${tone.accent}`}>
            {label}
          </p>
          <p className={`text-[11px] font-medium line-clamp-1 ${tone.sub}`}>
            {area}
          </p>
        </div>
      </div>
    </div>
  );
}
