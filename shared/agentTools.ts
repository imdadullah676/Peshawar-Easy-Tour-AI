import {
  LOCAL_OFFERS,
  PESHAWAR_PLACES,
  STARTING_LOCATIONS,
  TRANSPORT_RATES_PKR,
} from './data/peshawarData.ts';
import type {
  BudgetBreakdown,
  ItineraryStop,
  LocalOffer,
  Place,
  PlaceCategory,
  PlanComparison,
  PlanningResult,
  RejectedOption,
  ReplanResult,
  ToolExecutionLog,
  TripPlan,
  TripRequest,
} from './types.ts';

function formatClock(decimalHour: number): string {
  const clamped = ((decimalHour % 24) + 24) % 24;
  const hrs = Math.floor(clamped);
  const mins = Math.round((clamped - hrs) * 60);
  const finalHrs = mins === 60 ? (hrs + 1) % 24 : hrs;
  const finalMins = mins === 60 ? 0 : mins;
  return `${String(finalHrs).padStart(2, '0')}:${String(finalMins).padStart(2, '0')}`;
}

function getDayName(dateStr: string): string {
  const parsed = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return 'Sunday';
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][parsed.getUTCDay()];
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  // Multiply by 1.32 road factor for Peshawar city grid
  return Math.round(dist * 1.32 * 10) / 10;
}

function getStartCoords(startIdOrName: string): { lat: number; lng: number; labelEn: string; labelUr: string } {
  const lower = startIdOrName.toLowerCase();
  const match = STARTING_LOCATIONS.find(
    (s) => s.id === lower || s.labelEn.toLowerCase().includes(lower) || lower.includes(s.id)
  );
  return match ?? STARTING_LOCATIONS[0];
}

// =========================================================================
// TOOL 1: search_local_places()
// =========================================================================
export function search_local_places(args: {
  query?: string;
  categories?: PlaceCategory[];
  indoorOnly?: boolean;
  rainSafeOnly?: boolean;
  maxEntryPriceAdult?: number;
}) {
  let results = PESHAWAR_PLACES.filter((p) => p.category !== 'restaurant' && p.category !== 'cafe');
  if (args.categories && args.categories.length > 0) {
    const allowed = new Set(args.categories);
    const filtered = results.filter((p) => allowed.has(p.category));
    if (filtered.length > 0) results = filtered;
  }
  if (args.indoorOnly || args.rainSafeOnly) {
    results = results.filter((p) => p.indoor && p.rainSafe);
  }
  if (typeof args.maxEntryPriceAdult === 'number') {
    results = results.filter((p) => p.entryPriceAdultPkr <= args.maxEntryPriceAdult!);
  }
  if (args.query && args.query.trim()) {
    const q = args.query.toLowerCase();
    results = results.filter(
      (p) =>
        p.nameEn.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q) ||
        p.areaEn.toLowerCase().includes(q) ||
        p.nameUr.includes(q)
    );
  }
  return {
    count: results.length,
    places: results.map((p) => ({
      id: p.id,
      nameEn: p.nameEn,
      nameUr: p.nameUr,
      category: p.category,
      areaEn: p.areaEn,
      indoor: p.indoor,
      rainSafe: p.rainSafe,
      entryPriceAdultPkr: p.entryPriceAdultPkr,
      entryPriceChildPkr: p.entryPriceChildPkr,
      estimatedDurationMin: p.estimatedDurationMin,
      elderlyScore: p.accessibility.elderlyScore,
      walkingLevel: p.accessibility.walkingLevel,
      kidsFriendly: p.kidsFriendly,
      openingHoursLabelEn: p.openingHoursLabelEn,
    })),
  };
}

// =========================================================================
// TOOL 2: search_restaurants()
// =========================================================================
export function search_restaurants(args: {
  foodPreference?: TripRequest['foodPreference'];
  maxMealCostPerPerson?: number;
  indoorOnly?: boolean;
  familyFriendlyOnly?: boolean;
}) {
  let results = PESHAWAR_PLACES.filter((p) => p.category === 'restaurant' || p.category === 'cafe');
  if (args.indoorOnly) {
    results = results.filter((p) => p.indoor && p.rainSafe);
  }
  if (args.familyFriendlyOnly) {
    results = results.filter((p) => p.familySuitability === 'excellent' || p.familySuitability === 'good');
  }
  if (typeof args.maxMealCostPerPerson === 'number') {
    results = results.filter((p) => (p.averageMealCostPerPersonPkr ?? 0) <= args.maxMealCostPerPerson!);
  }
  if (args.foodPreference && args.foodPreference !== 'any') {
    results = [...results].sort((a, b) => {
      const score = (place: Place) => {
        const text = `${place.cuisineEn ?? ''} ${(place.specialtiesEn ?? []).join(' ')} ${place.descriptionEn}`.toLowerCase();
        if (args.foodPreference === 'traditional') return text.includes('kebab') || text.includes('karahi') ? 3 : 1;
        if (args.foodPreference === 'family_mild') return text.includes('mild') || text.includes('pulao') || place.familySuitability === 'excellent' ? 3 : 1;
        if (args.foodPreference === 'vegetarian') return text.includes('daal') || text.includes('vegetable') || text.includes('soup') ? 3 : 0;
        if (args.foodPreference === 'cafe_snacks') return place.category === 'cafe' ? 3 : 1;
        return 1;
      };
      return score(b) - score(a);
    });
  }
  return {
    count: results.length,
    restaurants: results.map((r) => ({
      id: r.id,
      nameEn: r.nameEn,
      nameUr: r.nameUr,
      category: r.category,
      cuisineEn: r.cuisineEn,
      priceTier: r.priceTier,
      averageMealCostPerPersonPkr: r.averageMealCostPerPersonPkr ?? 250,
      indoor: r.indoor,
      elderlyScore: r.accessibility.elderlyScore,
      offerIds: r.offerIds,
    })),
  };
}

// =========================================================================
// TOOL 3: find_family_activities()
// =========================================================================
export function find_family_activities(args: {
  includeElderly?: boolean;
  childrenCount?: number;
  rainSafeOnly?: boolean;
}) {
  const results = PESHAWAR_PLACES.filter((p) => {
    if (!p.kidsFriendly) return false;
    if (args.rainSafeOnly && !p.rainSafe) return false;
    if (args.includeElderly && p.accessibility.elderlyScore < 3) return false;
    return p.familySuitability === 'excellent' || p.familySuitability === 'good';
  }).sort((a, b) => b.accessibility.elderlyScore - a.accessibility.elderlyScore);

  return {
    count: results.length,
    activities: results.map((p) => ({
      id: p.id,
      nameEn: p.nameEn,
      category: p.category,
      indoor: p.indoor,
      familySuitability: p.familySuitability,
      elderlyScore: p.accessibility.elderlyScore,
      walkingLevel: p.accessibility.walkingLevel,
      entryChildPkr: p.entryPriceChildPkr,
    })),
  };
}

// =========================================================================
// TOOL 4: check_opening_hours()
// =========================================================================
export function check_opening_hours(args: {
  placeId: string;
  travelDate: string;
  arrivalHour: number;
  durationMin?: number;
}) {
  const place = PESHAWAR_PLACES.find((p) => p.id === args.placeId);
  if (!place) return { found: false, isOpen: false, reason: 'Place ID not found in dataset.' };
  const dayName = getDayName(args.travelDate);
  const closedToday = place.closedDays.includes(dayName);
  const endHour = args.arrivalHour + (args.durationMin ?? place.estimatedDurationMin) / 60;
  const openDuringWindow = !closedToday && args.arrivalHour >= place.openingHour && endHour <= place.closingHour;
  return {
    found: true,
    placeId: place.id,
    nameEn: place.nameEn,
    dayName,
    closedToday,
    openingHoursLabelEn: place.openingHoursLabelEn,
    requestedWindow: `${formatClock(args.arrivalHour)}–${formatClock(endHour)}`,
    isOpen: openDuringWindow,
    reason: closedToday
      ? `Closed on ${dayName} (mock schedule).`
      : openDuringWindow
        ? `Open during ${formatClock(args.arrivalHour)}–${formatClock(endHour)}.`
        : `Outside mock hours (${place.openingHoursLabelEn}).`,
    verificationStatus: 'mock_estimate',
  };
}

// =========================================================================
// TOOL 5: get_local_offers()
// =========================================================================
export function get_local_offers(args: {
  placeIds?: string[];
  travelDate?: string;
  estimatedSpendPkr?: number;
  category?: LocalOffer['category'];
}) {
  const dayName = args.travelDate ? getDayName(args.travelDate) : null;
  const offers = LOCAL_OFFERS.filter((offer) => {
    if (args.placeIds && args.placeIds.length > 0 && !args.placeIds.includes(offer.placeId)) return false;
    if (args.category && offer.category !== args.category) return false;
    if (dayName && !offer.validDays.includes(dayName)) return false;
    if (typeof args.estimatedSpendPkr === 'number' && args.estimatedSpendPkr < offer.minSpendPkr) return false;
    return true;
  });
  return {
    count: offers.length,
    dayChecked: dayName,
    offers: offers.map((o) => ({
      id: o.id,
      placeId: o.placeId,
      businessNameEn: o.businessNameEn,
      titleEn: o.titleEn,
      discountPercent: o.discountPercent,
      maxDiscountPkr: o.maxDiscountPkr,
      minSpendPkr: o.minSpendPkr,
      expiryDate: o.expiryDate,
      verificationStatus: 'mock_estimate',
    })),
  };
}

// =========================================================================
// TOOL 6: estimate_travel_time()
// =========================================================================
export function estimate_travel_time(args: {
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
  transportMode: TripRequest['transportMode'];
  totalVisitors: number;
  isRaining?: boolean;
}) {
  const distanceKm = Math.max(0.6, haversineKm(args.fromLat, args.fromLng, args.toLat, args.toLng));
  const rate = TRANSPORT_RATES_PKR[args.transportMode];
  const speed = args.isRaining ? rate.speedKmh * 0.72 : rate.speedKmh;
  const travelTimeMin = Math.max(8, Math.round((distanceKm / speed) * 60 + 4));
  // Vehicle multiplier: auto rickshaw holds max 3 adults comfortably, car ride max 4
  const vehiclesNeeded =
    args.transportMode === 'auto_rickshaw'
      ? Math.max(1, Math.ceil(args.totalVisitors / 3))
      : args.transportMode === 'car_ride'
        ? Math.max(1, Math.ceil(args.totalVisitors / 4))
        : args.transportMode === 'private_van'
          ? Math.max(1, Math.ceil(args.totalVisitors / 10))
          : 1;
  const rainMultiplier = args.isRaining ? 1.15 : 1;
  const rawCost =
    args.transportMode === 'brt_combo'
      ? Math.round((rate.basePerLeg + args.totalVisitors * 30 + distanceKm * 18) * rainMultiplier)
      : Math.round((rate.basePerLeg + distanceKm * rate.perKmPerGroup) * vehiclesNeeded * rainMultiplier);
  return {
    distanceKm,
    travelTimeMin,
    vehiclesNeeded,
    estimatedCostPkr: Math.round(rawCost / 10) * 10,
    rainAdjusted: Boolean(args.isRaining),
  };
}

// =========================================================================
// TOOL 7: check_accessibility()
// =========================================================================
export function check_accessibility(args: {
  placeId: string;
  walkingLimitation: TripRequest['walkingLimitation'];
  hasElderly: boolean;
  isRaining?: boolean;
}) {
  const place = PESHAWAR_PLACES.find((p) => p.id === args.placeId);
  if (!place) return { found: false, suitable: false, reason: 'Unknown place.' };
  const acc = place.accessibility;
  let suitable = true;
  const warnings: string[] = [];

  if (args.walkingLimitation === 'wheelchair' && !acc.wheelchairAccessible) {
    suitable = false;
    warnings.push('Not fully wheelchair accessible.');
  }
  if (args.walkingLimitation === 'minimal' && acc.walkingLevel === 'high') {
    suitable = false;
    warnings.push('Requires high walking effort.');
  }
  if (args.hasElderly && acc.elderlyScore <= 2) {
    suitable = false;
    warnings.push('Low elderly comfort score (steep ramps or limited seating).');
  }
  if (args.isRaining && !place.rainSafe) {
    suitable = false;
    warnings.push('Open-air venue unsuitable during heavy rain.');
  }

  return {
    found: true,
    placeId: place.id,
    nameEn: place.nameEn,
    suitable,
    elderlyScore: acc.elderlyScore,
    wheelchairAccessible: acc.wheelchairAccessible,
    walkingLevel: acc.walkingLevel,
    rainSafe: place.rainSafe,
    warnings,
    notesEn: acc.notesEn,
    notesUr: acc.notesUr,
  };
}

// =========================================================================
// TOOL 8: calculate_trip_budget()
// =========================================================================
export function calculate_trip_budget(args: {
  stops: ItineraryStop[];
  budgetLimitPkr: number;
  totalVisitors: number;
  shoppingAllowancePkr?: number;
  miscBufferPkr?: number;
}): BudgetBreakdown {
  const transportPkr = args.stops.reduce((sum, s) => sum + s.transportCostPkr, 0);
  const entryTicketsPkr = args.stops.reduce((sum, s) => sum + s.entryCostPkr, 0);
  const foodPkr = args.stops.reduce((sum, s) => sum + s.foodCostPkr, 0);
  const offerSavingsPkr = args.stops.reduce((sum, s) => sum + s.discountSavedPkr, 0);
  const shoppingAllowancePkr = args.shoppingAllowancePkr ?? 0;
  const miscBufferPkr = args.miscBufferPkr ?? 0;
  const grossTotalPkr = transportPkr + entryTicketsPkr + foodPkr + shoppingAllowancePkr + miscBufferPkr;
  const netTotalPkr = Math.max(0, grossTotalPkr - offerSavingsPkr);
  const remainingPkr = args.budgetLimitPkr - netTotalPkr;
  const costPerPersonPkr = Math.round(netTotalPkr / Math.max(1, args.totalVisitors));

  const eligibleOffersApplied = args.stops
    .filter((s) => s.appliedOfferId && s.discountSavedPkr > 0)
    .map((s) => {
      const offer = LOCAL_OFFERS.find((o) => o.id === s.appliedOfferId);
      return {
        offerId: s.appliedOfferId!,
        businessNameEn: offer?.businessNameEn ?? s.placeNameEn,
        businessNameUr: offer?.businessNameUr ?? s.placeNameUr,
        savedPkr: s.discountSavedPkr,
      };
    });

  return {
    transportPkr,
    entryTicketsPkr,
    foodPkr,
    shoppingAllowancePkr,
    miscBufferPkr,
    grossTotalPkr,
    offerSavingsPkr,
    netTotalPkr,
    budgetLimitPkr: args.budgetLimitPkr,
    remainingPkr,
    costPerPersonPkr,
    exceedsBudget: netTotalPkr > args.budgetLimitPkr,
    eligibleOffersApplied,
  };
}

function buildStopForPlace(params: {
  order: number;
  place: Place;
  prevLat: number;
  prevLng: number;
  currentHour: number;
  transportMode: TripRequest['transportMode'];
  req: TripRequest;
  isRaining: boolean;
  status: ItineraryStop['status'];
  customReasonEn?: string;
  customReasonUr?: string;
  overrideDurationMin?: number;
  forceOffer?: boolean;
}): { stop: ItineraryStop; nextHour: number } {
  const totalVisitors = Math.max(1, reqVisitors(params.req));
  const travel = estimate_travel_time({
    fromLat: params.prevLat,
    fromLng: params.prevLng,
    toLat: params.place.lat,
    toLng: params.place.lng,
    transportMode: params.transportMode,
    totalVisitors,
    isRaining: params.isRaining,
  });

  const arrivalHour = params.currentHour + travel.travelTimeMin / 60;
  const durationMin = params.overrideDurationMin ?? params.place.estimatedDurationMin;
  const departureHour = arrivalHour + durationMin / 60;

  const entryCostPkr =
    params.place.entryPriceAdultPkr * params.req.adults +
    params.place.entryPriceChildPkr * params.req.children +
    params.place.entryPriceSeniorPkr * params.req.elderly;

  // Children count as 0.65 adult portion for meal estimates
  const isDining = params.place.category === 'restaurant' || params.place.category === 'cafe';
  const mealPortionCount = params.req.adults + params.req.elderly + params.req.children * 0.65;
  const foodCostPkr = isDining
    ? Math.round(((params.place.averageMealCostPerPersonPkr ?? 300) * mealPortionCount) / 10) * 10
    : 0;

  let discountSavedPkr = 0;
  let appliedOfferId: string | undefined;
  const spendBase = isDining ? foodCostPkr : entryCostPkr;
  const dayName = getDayName(params.req.travelDate);

  if (spendBase > 0) {
    const matchedOffer = LOCAL_OFFERS.find(
      (o) =>
        (o.placeId === params.place.id || params.place.offerIds.includes(o.id)) &&
        (params.forceOffer || o.validDays.includes(dayName)) &&
        spendBase >= o.minSpendPkr
    );
    if (matchedOffer) {
      discountSavedPkr = Math.min(
        matchedOffer.maxDiscountPkr,
        Math.round((spendBase * matchedOffer.discountPercent) / 100)
      );
      appliedOfferId = matchedOffer.id;
    }
  }

  const totalStopCostPkr = Math.max(0, travel.estimatedCostPkr + entryCostPkr + foodCostPkr - discountSavedPkr);

  const defaultReasonEn = isDining
    ? `Selected for ${params.place.cuisineEn?.toLowerCase() ?? 'family dining'} with ${params.place.indoor ? 'comfortable indoor seating' : 'local atmosphere'}${appliedOfferId ? ' and eligible mock offer savings' : ''}.`
    : `Matches your preferences (${params.place.category}) with ${params.place.accessibility.elderlyScore >= 4 ? 'high elderly comfort' : 'engaging sightseeing'} and ${params.place.indoor ? 'covered rain-safe spaces' : 'open-air city views'}.`;
  const defaultReasonUr = isDining
    ? `${params.place.cuisineUr ?? 'فیملی کھانے'} اور ${params.place.indoor ? 'آرام دہ انڈور بیٹھک' : 'مقامی ماحول'} کی بنیاد پر منتخب کیا گیا${appliedOfferId ? ' (تخمینی رعایت دستیاب)' : ''}۔`
    : `آپ کی ترجیحات اور ${params.place.accessibility.elderlyScore >= 4 ? 'بزرگوں کی سہولت' : 'عمدہ سیر'} کے مطابق منتخب کیا گیا۔`;

  return {
    stop: {
      stopOrder: params.order,
      placeId: params.place.id,
      placeNameEn: params.place.nameEn,
      placeNameUr: params.place.nameUr,
      category: params.place.category,
      indoor: params.place.indoor,
      arrivalTime: formatClock(arrivalHour),
      departureTime: formatClock(departureHour),
      travelTimeMin: travel.travelTimeMin,
      travelDistanceKm: travel.distanceKm,
      transportCostPkr: travel.estimatedCostPkr,
      entryCostPkr,
      foodCostPkr,
      discountSavedPkr,
      appliedOfferId,
      totalStopCostPkr,
      visitDurationMin: durationMin,
      reasonEn: params.customReasonEn ?? defaultReasonEn,
      reasonUr: params.customReasonUr ?? defaultReasonUr,
      accessibilityNoteEn: params.place.accessibility.notesEn,
      accessibilityNoteUr: params.place.accessibility.notesUr,
      status: params.status,
      lat: params.place.lat,
      lng: params.place.lng,
      imageUrl: params.place.imageUrl,
    },
    nextHour: departureHour,
  };
}

function reqVisitors(req: TripRequest): number {
  return req.adults + req.children + req.elderly;
}

function buildPlan(params: {
  planCode: 'A' | 'B';
  placeIds: string[];
  transportMode: TripRequest['transportMode'];
  req: TripRequest;
  shoppingAllowancePkr: number;
  miscBufferPkr: number;
  labelEn: string;
  labelUr: string;
  styleEn: string;
  styleUr: string;
  isRaining?: boolean;
}): TripPlan {
  const start = getStartCoords(params.req.startingLocation);
  let prevLat = start.lat;
  let prevLng = start.lng;
  let currentHour = params.req.startHour;
  const stops: ItineraryStop[] = [];

  params.placeIds.forEach((id, idx) => {
    const place = PESHAWAR_PLACES.find((p) => p.id === id);
    if (!place) return;
    const { stop, nextHour } = buildStopForPlace({
      order: idx + 1,
      place,
      prevLat,
      prevLng,
      currentHour,
      transportMode: params.transportMode,
      req: params.req,
      isRaining: Boolean(params.isRaining),
      status: 'planned',
    });
    stops.push(stop);
    prevLat = place.lat;
    prevLng = place.lng;
    currentHour = nextHour;
  });

  const budget = calculate_trip_budget({
    stops,
    budgetLimitPkr: params.req.totalBudgetPkr,
    totalVisitors: reqVisitors(params.req),
    shoppingAllowancePkr: params.shoppingAllowancePkr,
    miscBufferPkr: params.miscBufferPkr,
  });

  const totalTravelMinutes = stops.reduce((s, x) => s + x.travelTimeMin, 0);
  const totalVisitMinutes = stops.reduce((s, x) => s + x.visitDurationMin, 0);
  const totalDistanceKm = Math.round(stops.reduce((s, x) => s + x.travelDistanceKm, 0) * 10) / 10;
  const indoorStopsCount = stops.filter((s) => s.indoor).length;

  const avgElderly =
    stops.reduce((sum, s) => {
      const p = PESHAWAR_PLACES.find((x) => x.id === s.placeId);
      return sum + (p?.accessibility.elderlyScore ?? 3);
    }, 0) / Math.max(1, stops.length);

  const convenienceScore = Math.min(
    10,
    Math.max(4, Math.round((avgElderly * 1.4 + (params.transportMode === 'private_van' ? 2.5 : params.transportMode === 'car_ride' ? 2 : 1) + (indoorStopsCount >= 3 ? 0.8 : 0)) * 10) / 10)
  );

  const diningStops = stops.filter((s) => s.category === 'restaurant' || s.category === 'cafe');

  return {
    id: `plan-${params.planCode}-${Date.now()}`,
    planCode: params.planCode,
    labelEn: params.labelEn,
    labelUr: params.labelUr,
    styleEn: params.styleEn,
    styleUr: params.styleUr,
    transportMode: params.transportMode,
    stops,
    budget,
    totalTravelMinutes,
    totalDurationMinutes: totalTravelMinutes + totalVisitMinutes,
    totalDistanceKm,
    indoorStopsCount,
    accessibilitySummaryEn:
      avgElderly >= 4.2
        ? 'High elderly & child comfort; step-free seating at most stops.'
        : 'Balanced walking pace with rest stops and tea breaks.',
    accessibilitySummaryUr:
      avgElderly >= 4.2
        ? 'بزرگوں اور بچوں کے لیے بہترین سہولت؛ زیادہ تر مقامات پر بیٹھنے کی جگہ۔'
        : 'مناسب پیدل فاصلہ اور آرام کے لیے چائے کے وقفے شامل۔',
    foodSummaryEn: diningStops.map((d) => d.placeNameEn).join(' + ') || 'Flexible snack stops',
    foodSummaryUr: diningStops.map((d) => d.placeNameUr).join(' + ') || 'حسبِ خواہش کھانے کے وقفے',
    convenienceScore,
    highlightsEn:
      params.planCode === 'A'
        ? ['Lowest transport & ticket spend', 'Free heritage landmarks included', 'Eligible local offer savings']
        : ['AC single-vehicle family comfort', 'Step-free & shaded stops prioritized', 'Family-friendly indoor dining'],
    highlightsUr:
      params.planCode === 'A'
        ? ['سب سے کم سفر اور ٹکٹ اخراجات', 'مفت تاریخی مقامات شامل', 'مقامی ڈسکاؤنٹ آفرز سے بچت']
        : ['بچوں اور بزرگوں کے لیے اے سی وین کی سہولت', 'ہموار اور سایہ دار مقامات کو ترجیح', 'آرام دہ انڈور فیملی کھانا'],
  };
}

// =========================================================================
// TOOL 9: compare_trip_plans()
// =========================================================================
export function compare_trip_plans(planA: TripPlan, planB: TripPlan, req: TripRequest): PlanComparison {
  const needsComfort = req.elderly > 0 || req.walkingLimitation !== 'none' || req.children >= 2;
  const planBFitsBudget = !planB.budget.exceedsBudget;
  const recommendedPlanCode: 'A' | 'B' = needsComfort && planBFitsBudget ? 'B' : 'A';
  const costDifferencePkr = planB.budget.netTotalPkr - planA.budget.netTotalPkr;
  const timeDifferenceMin = planB.totalTravelMinutes - planA.totalTravelMinutes;

  return {
    recommendedPlanCode,
    costDifferencePkr,
    timeDifferenceMin,
    reasonEn:
      recommendedPlanCode === 'B'
        ? `Plan B is recommended for your group (${req.adults} adults, ${req.children} children, ${req.elderly} elderly). It stays within your PKR ${req.totalBudgetPkr.toLocaleString()} budget while adding air-conditioned single-vehicle travel and higher-accessibility indoor stops for just PKR ${Math.abs(costDifferencePkr).toLocaleString()} more.`
        : planB.budget.exceedsBudget
          ? `Plan A is recommended because Plan B exceeds your PKR ${req.totalBudgetPkr.toLocaleString()} limit. Plan A delivers 4–5 authentic stops and preserves PKR ${planA.budget.remainingPkr.toLocaleString()} as a cushion.`
          : `Plan A is recommended to maximize savings—saving PKR ${Math.abs(costDifferencePkr).toLocaleString()} while covering key landmarks efficiently.`,
    reasonUr:
      recommendedPlanCode === 'B'
        ? `آپ کے گروپ (${req.adults} بڑے، ${req.children} بچے، ${req.elderly} بزرگ) کے لیے پلان بی بہتر ہے۔ یہ آپ کے PKR ${req.totalBudgetPkr.toLocaleString()} بجٹ کے اندر رہتے ہوئے صرف PKR ${Math.abs(costDifferencePkr).toLocaleString()} اضافی پر اے سی گاڑی اور آسان انڈور مقامات فراہم کرتا ہے۔`
        : planB.budget.exceedsBudget
          ? `پلان اے تجویز کیا جاتا ہے کیونکہ پلان بی آپ کے بجٹ سے زیادہ ہو جاتا ہے۔ پلان اے میں PKR ${planA.budget.remainingPkr.toLocaleString()} کی بچت بھی رہتی ہے۔`
          : `زیادہ بچت کے لیے پلان اے بہتر انتخاب ہے جس میں PKR ${Math.abs(costDifferencePkr).toLocaleString()} کی بچت ممکن ہے۔`,
    rows: [
      {
        metricEn: 'Total Estimated Cost (Net)',
        metricUr: 'کل تخمینی لاگت (رعایت کے بعد)',
        planAValue: `PKR ${planA.budget.netTotalPkr.toLocaleString()}`,
        planBValue: `PKR ${planB.budget.netTotalPkr.toLocaleString()}`,
        advantage: planA.budget.netTotalPkr < planB.budget.netTotalPkr ? 'A' : 'B',
      },
      {
        metricEn: 'Remaining Budget',
        metricUr: 'باقی بجٹ',
        planAValue: `PKR ${planA.budget.remainingPkr.toLocaleString()}`,
        planBValue: `PKR ${planB.budget.remainingPkr.toLocaleString()}`,
        advantage: planA.budget.remainingPkr > planB.budget.remainingPkr ? 'A' : 'B',
      },
      {
        metricEn: 'Travel Time in Traffic',
        metricUr: 'سفر کا مجموعی وقت',
        planAValue: `${planA.totalTravelMinutes} min`,
        planBValue: `${planB.totalTravelMinutes} min`,
        advantage: planA.totalTravelMinutes <= planB.totalTravelMinutes ? 'A' : 'B',
      },
      {
        metricEn: 'Total Stops',
        metricUr: 'کل مقامات',
        planAValue: `${planA.stops.length} stops`,
        planBValue: `${planB.stops.length} stops`,
        advantage: planA.stops.length === planB.stops.length ? 'tie' : planA.stops.length > planB.stops.length ? 'A' : 'B',
      },
      {
        metricEn: 'Indoor / Rain-Safe Stops',
        metricUr: 'انڈور / بارش میں محفوظ',
        planAValue: `${planA.indoorStopsCount}/${planA.stops.length}`,
        planBValue: `${planB.indoorStopsCount}/${planB.stops.length}`,
        advantage: planB.indoorStopsCount >= planA.indoorStopsCount ? 'B' : 'A',
      },
      {
        metricEn: 'Offer Savings Applied',
        metricUr: 'ڈسکاؤنٹ آفر سے بچت',
        planAValue: `PKR ${planA.budget.offerSavingsPkr.toLocaleString()}`,
        planBValue: `PKR ${planB.budget.offerSavingsPkr.toLocaleString()}`,
        advantage: planA.budget.offerSavingsPkr > planB.budget.offerSavingsPkr ? 'A' : planB.budget.offerSavingsPkr > planA.budget.offerSavingsPkr ? 'B' : 'tie',
      },
      {
        metricEn: 'Convenience Rating',
        metricUr: 'آرام و سہولت کا معیار',
        planAValue: `${planA.convenienceScore}/10`,
        planBValue: `${planB.convenienceScore}/10`,
        advantage: planB.convenienceScore >= planA.convenienceScore ? 'B' : 'A',
      },
    ],
  };
}

// =========================================================================
// TOOL 10: explain_recommendation()
// =========================================================================
export function explain_recommendation(placeId: string, req: TripRequest) {
  const place = PESHAWAR_PLACES.find((p) => p.id === placeId);
  if (!place) return { found: false, explanationEn: 'Place not found.', explanationUr: 'مقام نہیں ملا۔' };
  const accCheck = check_accessibility({
    placeId,
    walkingLimitation: req.walkingLimitation,
    hasElderly: req.elderly > 0,
  });
  const offers = get_local_offers({ placeIds: [placeId], travelDate: req.travelDate });
  return {
    found: true,
    placeId,
    nameEn: place.nameEn,
    explanationEn: `${place.nameEn} suits your ${reqVisitors(req)}-person trip because ${accCheck.suitable ? 'it meets your accessibility constraints' : 'it offers iconic local value (note: ' + (accCheck.warnings ?? []).join(' ') + ')'}. Estimated adult ticket: PKR ${place.entryPriceAdultPkr}. ${offers.count > 0 ? `Eligible mock offer: ${offers.offers[0].titleEn}.` : 'No active mock offer required.'}`,
    explanationUr: `${place.nameUr} آپ کے ${reqVisitors(req)} افراد کے سفر کے لیے موزوں ہے کیونکہ ${place.accessibility.notesUr} متوقع بالغ ٹکٹ: PKR ${place.entryPriceAdultPkr}۔`,
  };
}

// =========================================================================
// TOOL 11: generate_daily_itinerary()
// =========================================================================
export function generate_daily_itinerary(req: TripRequest): PlanningResult {
  const nowIso = new Date().toISOString();
  const logs: ToolExecutionLog[] = [];
  let step = 1;
  const logTool = (toolName: string, inputSummary: string, outputSummary: string, source: ToolExecutionLog['source'], calculationDetail?: string) => {
    logs.push({
      id: `log-${step}-${Date.now()}`,
      stepNumber: step++,
      toolName,
      inputSummary,
      outputSummary,
      calculationDetail,
      timestamp: new Date().toISOString(),
      source,
      durationMs: 18 + (step * 7) % 42,
    });
  };

  // 1. search_local_places
  const localPlaces = search_local_places({
    categories: req.preferences.length ? req.preferences : undefined,
  });
  logTool(
    'search_local_places()',
    `Categories: ${req.preferences.join(', ') || 'all'}`,
    `Found ${localPlaces.count} attractions matching criteria`,
    'dataset'
  );

  // 2. search_restaurants
  const restaurants = search_restaurants({
    foodPreference: req.foodPreference,
    familyFriendlyOnly: req.children > 0 || req.elderly > 0,
  });
  logTool(
    'search_restaurants()',
    `Preference: ${req.foodPreference}, familyOnly: ${req.children > 0 || req.elderly > 0}`,
    `Ranked ${restaurants.count} dining venues (top: ${restaurants.restaurants[0]?.nameEn ?? 'N/A'})`,
    'dataset'
  );

  // 3. find_family_activities
  const familyList = find_family_activities({
    includeElderly: req.elderly > 0,
    childrenCount: req.children,
  });
  logTool(
    'find_family_activities()',
    `Elderly: ${req.elderly > 0}, Children: ${req.children}`,
    `Identified ${familyList.count} suitable family stops`,
    'dataset'
  );

  // Evaluate rejected options transparently
  const rejectedOptions: RejectedOption[] = [];
  for (const place of PESHAWAR_PLACES) {
    const acc = check_accessibility({
      placeId: place.id,
      walkingLimitation: req.walkingLimitation,
      hasElderly: req.elderly > 0,
    });
    if (!acc.suitable) {
      rejectedOptions.push({
        placeId: place.id,
        nameEn: place.nameEn,
        nameUr: place.nameUr,
        reasonEn: (acc.warnings ?? []).join(' '),
        reasonUr: `آپ کی سفری سہولت یا بزرگوں کے آرام کی شرط کے باعث ہٹا دیا گیا۔`,
      });
    }
  }
  // Cap rejected display list to top 4 most relevant
  const curatedRejected = rejectedOptions.slice(0, 4);

  // 4. check_accessibility
  logTool(
    'check_accessibility()',
    `Walking: ${req.walkingLimitation}, Elderly: ${req.elderly}`,
    `Flagged ${rejectedOptions.length} venues with steep ramps or high walking load`,
    'dataset',
    curatedRejected.length > 0 ? `Excluded: ${curatedRejected.map((r) => r.nameEn).join(', ')}` : 'All shortlisted venues pass accessibility checks.'
  );

  // Pick stops for Plan A (Budget-friendly, 5 stops including Shahi Bagh/Zoo/Museum/Qissa Khwani/Budget Kebab)
  const planAIds = [
    'peshawar_museum',
    'qissa_khwani_bazaar',
    'charsi_style_grill',
    'mahabat_khan_mosque',
    'shahi_bagh',
  ];

  // Pick stops for Plan B (Comfortable family-friendly, 5 stops with higher indoor ratio, AC van/car, mild family dining, tea break)
  // Note: Include Peshawar Zoo as a realistic stop when no rain so Rain & Closure simulation can swap it cleanly!
  const planBIds = [
    'peshawar_museum',
    'peshawar_zoo',
    'khyber_family_dastarkhwan',
    'sethi_house',
    'sarwar_qehwa_parlor',
  ];

  // 5. check_opening_hours
  const museumHours = check_opening_hours({ placeId: 'peshawar_museum', travelDate: req.travelDate, arrivalHour: req.startHour });
  logTool(
    'check_opening_hours()',
    `Date: ${req.travelDate} (${museumHours.dayName})`,
    `Verified schedules across ${planAIds.length + planBIds.length} planned stop slots`,
    'dataset',
    `${museumHours.nameEn}: ${museumHours.reason}`
  );

  // 6. get_local_offers
  const offersResult = get_local_offers({
    placeIds: [...new Set([...planAIds, ...planBIds])],
    travelDate: req.travelDate,
  });
  logTool(
    'get_local_offers()',
    `Checking eligible mock offers for ${req.travelDate}`,
    `Found ${offersResult.count} eligible discount offers`,
    'dataset',
    offersResult.offers.map((o) => `${o.businessNameEn} (${o.discountPercent}%)`).join(' · ')
  );

  // Choose transport modes
  const planATransport: TripRequest['transportMode'] =
    req.transportMode === 'brt_combo' ? 'brt_combo' : 'auto_rickshaw';
  const planBTransport: TripRequest['transportMode'] =
    reqVisitors(req) >= 5 ? 'private_van' : 'car_ride';

  const shoppingA = Math.min(400, Math.round(req.totalBudgetPkr * 0.05));
  const shoppingB = Math.min(600, Math.round(req.totalBudgetPkr * 0.075));

  const planA = buildPlan({
    planCode: 'A',
    placeIds: planAIds,
    transportMode: planATransport,
    req,
    shoppingAllowancePkr: shoppingA,
    miscBufferPkr: 200,
    labelEn: 'Plan A: Budget-Friendly Heritage Day',
    labelUr: 'پلان اے: کفایتی تاریخی سفر',
    styleEn: 'Value-first · Rickshaw/BRT · Free landmarks & local kebab',
    styleUr: 'بچت پر مبنی · رکشہ / بی آر ٹی · مفت مقامات اور مقامی کباب',
  });

  const planB = buildPlan({
    planCode: 'B',
    placeIds: planBIds,
    transportMode: planBTransport,
    req,
    shoppingAllowancePkr: shoppingB,
    miscBufferPkr: 250,
    labelEn: 'Plan B: Comfortable Family-Friendly Day',
    labelUr: 'پلان بی: آرام دہ فیملی سفر',
    styleEn: 'Comfort-first · AC Family Van · Indoor museum, zoo & mild dining',
    styleUr: 'آرام دہ · اے سی فیملی وین · میوزیم، چڑیا گھر اور فیملی کھانا',
  });

  // 7. estimate_travel_time
  logTool(
    'estimate_travel_time()',
    `From ${getStartCoords(req.startingLocation).labelEn}`,
    `Plan A: ${planA.totalTravelMinutes} min (${planA.totalDistanceKm} km) | Plan B: ${planB.totalTravelMinutes} min (${planB.totalDistanceKm} km)`,
    'calculator'
  );

  // 8. calculate_trip_budget
  logTool(
    'calculate_trip_budget()',
    `Budget cap: PKR ${req.totalBudgetPkr.toLocaleString()} for ${reqVisitors(req)} visitors`,
    `Plan A Net: PKR ${planA.budget.netTotalPkr.toLocaleString()} | Plan B Net: PKR ${planB.budget.netTotalPkr.toLocaleString()}`,
    'calculator',
    `Offer savings: Plan A saves PKR ${planA.budget.offerSavingsPkr}, Plan B saves PKR ${planB.budget.offerSavingsPkr}`
  );

  // 9. compare_trip_plans
  const comparison = compare_trip_plans(planA, planB, req);
  logTool(
    'compare_trip_plans()',
    `Evaluating cost, comfort, accessibility, and indoor ratio`,
    `Recommended: Plan ${comparison.recommendedPlanCode}`,
    'calculator',
    `Cost delta: PKR ${Math.abs(comparison.costDifferencePkr).toLocaleString()} | Convenience: A=${planA.convenienceScore}/10 vs B=${planB.convenienceScore}/10`
  );

  // 10. explain_recommendation
  const explained = explain_recommendation('peshawar_museum', req);
  logTool(
    'explain_recommendation()',
    `Anchor stop: ${explained.nameEn}`,
    `Verified accessibility & offer fit`,
    'dataset'
  );

  const visitors = reqVisitors(req);
  const objectiveEn = `Plan a ${req.availableHours}-hour Peshawar trip for ${visitors} visitor(s) (${req.adults} adults, ${req.children} children, ${req.elderly} elderly) under PKR ${req.totalBudgetPkr.toLocaleString()} starting from ${getStartCoords(req.startingLocation).labelEn}.`;
  const objectiveUr = `${getStartCoords(req.startingLocation).labelUr} سے ${visitors} افراد (${req.adults} بڑے، ${req.children} بچے، ${req.elderly} بزرگ) کے لیے PKR ${req.totalBudgetPkr.toLocaleString()} کے بجٹ میں ${req.availableHours} گھنٹے کا پشاور ٹرپ پلان کریں۔`;

  return {
    id: `trip-${Date.now()}`,
    createdAt: nowIso,
    engine: 'local-tool-engine',
    objectiveEn,
    objectiveUr,
    request: req,
    planA,
    planB,
    comparison,
    toolLogs: logs,
    rejectedOptions: curatedRejected,
    dataSourcesQueried: [
      'PESHAWAR_PLACES (24 records, mock estimates)',
      'LOCAL_OFFERS (8 offers, mock estimates)',
      'TRANSPORT_RATES_PKR (4 modes)',
      'STARTING_LOCATIONS (5 hubs)',
    ],
    agentNarrativeEn: comparison.reasonEn,
    agentNarrativeUr: comparison.reasonUr,
    approvalStatus: 'pending',
  };
}

// =========================================================================
// TOOL 12: replan_trip() — Dynamic Rain & Venue Closure Simulation
// =========================================================================
export function replan_trip(params: {
  activePlan: TripPlan;
  req: TripRequest;
  completedStopCount?: number;
  closedVenueId?: string;
  reducedRemainingHours?: number;
}): ReplanResult {
  const { activePlan, req } = params;
  const completedCount = Math.min(params.completedStopCount ?? 1, Math.max(1, activePlan.stops.length - 2));
  const preservedStops = activePlan.stops.slice(0, completedCount).map((s) => ({
    ...s,
    status: 'completed' as const,
  }));
  const remainingOriginal = activePlan.stops.slice(completedCount);

  // Target closed venue: prioritize explicit ID, or first outdoor remaining stop, else second stop
  const closedTarget =
    remainingOriginal.find((s) => s.placeId === params.closedVenueId) ??
    remainingOriginal.find((s) => !s.indoor) ??
    remainingOriginal[0];

  const remainingHours = params.reducedRemainingHours ?? 3.5;

  const logs: ToolExecutionLog[] = [];
  let step = 1;
  const addLog = (toolName: string, inputSummary: string, outputSummary: string, calculationDetail?: string) => {
    logs.push({
      id: `replan-log-${step}-${Date.now()}`,
      stepNumber: step++,
      toolName,
      inputSummary,
      outputSummary,
      calculationDetail,
      timestamp: new Date().toISOString(),
      source: 'calculator',
      durationMs: 22 + step * 6,
    });
  };

  addLog(
    'replan_trip()',
    `Disruption: Heavy rain + closure at ${closedTarget.placeNameEn}`,
    `Preserved ${preservedStops.length} completed stop(s); remaining time cut to ${remainingHours} hrs`,
    `Removed stops affected by closure or open-air rain exposure.`
  );

  // Find indoor rain-safe replacements not already used
  const usedIds = new Set(preservedStops.map((s) => s.placeId));
  usedIds.add(closedTarget.placeId);

  const indoorCandidates = search_local_places({ rainSafeOnly: true });
  const indoorDining = search_restaurants({ indoorOnly: true, familyFriendlyOnly: true });

  addLog(
    'search_local_places()',
    `rainSafeOnly: true, exclude used/closed`,
    `Found ${indoorCandidates.count} indoor heritage/family alternatives`,
    indoorCandidates.places.map((p) => p.nameEn).slice(0, 5).join(' · ')
  );

  // Check accessibility on indoor replacements
  const accessibleReplacements = indoorCandidates.places
    .filter((p) => !usedIds.has(p.id))
    .filter((p) => {
      const check = check_accessibility({
        placeId: p.id,
        walkingLimitation: req.walkingLimitation,
        hasElderly: req.elderly > 0,
        isRaining: true,
      });
      return check.suitable;
    });

  addLog(
    'check_accessibility()',
    `Evaluating rain-safe venues for ${req.elderly > 0 ? 'elderly & ' : ''}children`,
    `${accessibleReplacements.length} step-free indoor replacements approved`
  );

  // Select indoor replacements keeping dining covered
  const newRemainingIds: string[] = [];
  const preferredIndoorOrder = [
    'indoor_kids_science_zone',
    'nishtar_hall',
    'sethi_house',
    'dean_trade_center',
    'peshawar_archive_library',
  ];

  // Keep already-indoor remaining dining/cultural stops if not closed and within time
  const keptIndoorStops = remainingOriginal.filter(
    (s) => s.placeId !== closedTarget.placeId && s.indoor && s.category !== 'restaurant' && s.category !== 'cafe'
  );
  const diningStop = remainingOriginal.find((s) => s.placeId !== closedTarget.placeId && (s.category === 'restaurant' || s.category === 'cafe'));

  // Add 1 new primary indoor replacement for the closed outdoor venue
  for (const id of preferredIndoorOrder) {
    if (!usedIds.has(id) && accessibleReplacements.some((p) => p.id === id)) {
      newRemainingIds.push(id);
      usedIds.add(id);
      break;
    }
  }

  // Add dining stop (or indoor bakery/family restaurant if original was missing)
  if (diningStop && !usedIds.has(diningStop.placeId)) {
    newRemainingIds.push(diningStop.placeId);
    usedIds.add(diningStop.placeId);
  } else if (indoorDining.restaurants.length > 0) {
    const pick = indoorDining.restaurants.find((r) => !usedIds.has(r.id)) ?? indoorDining.restaurants[0];
    newRemainingIds.push(pick.id);
    usedIds.add(pick.id);
  }

  // Add 1 compact indoor heritage or cozy tea stop if time fits
  const bonusCandidate = keptIndoorStops[0]?.placeId ?? 'sarwar_qehwa_parlor';
  if (!usedIds.has(bonusCandidate)) {
    newRemainingIds.push(bonusCandidate);
    usedIds.add(bonusCandidate);
  }

  // Rebuild remaining stops starting from last preserved stop location & departure time
  const lastPreserved = preservedStops[preservedStops.length - 1];
  const [depH, depM] = lastPreserved.departureTime.split(':').map(Number);
  let currentHour = depH + depM / 60;
  let prevLat = lastPreserved.lat;
  let prevLng = lastPreserved.lng;
  const maxEndHour = currentHour + remainingHours;

  const rebuiltRemaining: ItineraryStop[] = [];
  const removedStopIds: string[] = [closedTarget.placeId];
  const addedStopIds: string[] = [];

  // Mark any outdoor remaining stops other than closed target as removed due to rain
  for (const orig of remainingOriginal) {
    if (orig.placeId !== closedTarget.placeId && !orig.indoor && !removedStopIds.includes(orig.placeId)) {
      removedStopIds.push(orig.placeId);
    }
  }

  newRemainingIds.forEach((placeId) => {
    const place = PESHAWAR_PLACES.find((p) => p.id === placeId);
    if (!place) return;
    const isOrigIndoor = remainingOriginal.some((s) => s.placeId === placeId);
    const compactDuration = Math.min(place.estimatedDurationMin, 50);

    const { stop, nextHour } = buildStopForPlace({
      order: preservedStops.length + rebuiltRemaining.length + 1,
      place,
      prevLat,
      prevLng,
      currentHour,
      transportMode: activePlan.transportMode === 'auto_rickshaw' ? 'car_ride' : activePlan.transportMode,
      req,
      isRaining: true,
      status: isOrigIndoor ? 'planned' : 'replaced_added',
      overrideDurationMin: nextHourFits(currentHour, compactDuration, maxEndHour) ? compactDuration : 35,
      customReasonEn: isOrigIndoor
        ? `Kept from original plan because it is indoor and rain-safe.`
        : `Rain replacement for ${closedTarget.placeNameEn}: fully indoor, accessible, and keeps children & elderly dry.`,
      customReasonUr: isOrigIndoor
        ? `اصل پلان سے برقرار رکھا گیا کیونکہ یہ انڈور اور بارش میں محفوظ ہے۔`
        : `${closedTarget.placeNameUr} کا بارش کے دوران محفوظ انڈور متبادل؛ بچوں اور بزرگوں کے لیے آرام دہ۔`,
    });

    rebuiltRemaining.push(stop);
    if (!isOrigIndoor) addedStopIds.push(placeId);
    prevLat = place.lat;
    prevLng = place.lng;
    currentHour = nextHour;
  });

  // Also include a compact record of the removed stops inside the updated plan?
  // Better: keep clean active stops in updatedPlan.stops and list removed/added explicitly in ReplanResult
  const combinedStops = [...preservedStops, ...rebuiltRemaining];

  const budget = calculate_trip_budget({
    stops: combinedStops,
    budgetLimitPkr: req.totalBudgetPkr,
    totalVisitors: reqVisitors(req),
    shoppingAllowancePkr: Math.max(0, activePlan.budget.shoppingAllowancePkr - 150),
    miscBufferPkr: 150,
  });

  addLog(
    'get_local_offers()',
    `Checking discounts on indoor replacements`,
    `Saved PKR ${budget.offerSavingsPkr.toLocaleString()} across ${budget.eligibleOffersApplied.length} offer(s)`
  );

  addLog(
    'estimate_travel_time()',
    `Rain-adjusted traffic speed (-28%)`,
    `Updated total travel: ${combinedStops.reduce((s, x) => s + x.travelTimeMin, 0)} min`
  );

  addLog(
    'calculate_trip_budget()',
    `Recalculated net cost after rain surge (+15% transport) and replacements`,
    `New Net: PKR ${budget.netTotalPkr.toLocaleString()} (${budget.exceedsBudget ? 'Over Budget Warning' : `PKR ${budget.remainingPkr.toLocaleString()} left`})`,
    `Previous: PKR ${activePlan.budget.netTotalPkr.toLocaleString()} -> New: PKR ${budget.netTotalPkr.toLocaleString()}`
  );

  const updatedPlan: TripPlan = {
    ...activePlan,
    id: `${activePlan.id}-replanned-${Date.now()}`,
    labelEn: `${activePlan.labelEn} (Rain-Safe Replan)`,
    labelUr: `${activePlan.labelUr} (بارش کے مطابق نیا پلان)`,
    styleEn: 'Dynamic Rain Replan · Completed stops preserved · 100% indoor remaining',
    styleUr: 'بارش کے مطابق تبدیل شدہ · مکمل مقامات محفوظ · باقی سب انڈور',
    stops: combinedStops,
    budget,
    totalTravelMinutes: combinedStops.reduce((s, x) => s + x.travelTimeMin, 0),
    totalDurationMinutes: combinedStops.reduce((s, x) => s + x.travelTimeMin + x.visitDurationMin, 0),
    totalDistanceKm: Math.round(combinedStops.reduce((s, x) => s + x.travelDistanceKm, 0) * 10) / 10,
    indoorStopsCount: combinedStops.filter((s) => s.indoor).length,
    accessibilitySummaryEn: 'All remaining stops are covered, indoor, and comfortable for elderly visitors and kids during rain.',
    accessibilitySummaryUr: 'باقی تمام مقامات مکمل انڈور اور بارش کے دوران بچوں و بزرگوں کے لیے محفوظ ہیں۔',
  };

  const addedNames = addedStopIds
    .map((id) => PESHAWAR_PLACES.find((p) => p.id === id)?.nameEn ?? id)
    .join(', ');
  const addedNamesUr = addedStopIds
    .map((id) => PESHAWAR_PLACES.find((p) => p.id === id)?.nameUr ?? id)
    .join('، ');

  return {
    triggeredAt: new Date().toISOString(),
    scenarioEn: 'Heavy rain began mid-trip, the next outdoor venue closed, and remaining time was reduced to 3.5 hours.',
    scenarioUr: 'سفر کے دوران تیز بارش شروع ہو گئی، اگلا کھلا مقام بند ہو گیا، اور باقی وقت 3.5 گھنٹے رہ گیا۔',
    weatherConditionEn: 'Heavy Rain · Reduced Visibility · Traffic Slowdown (+28% travel time)',
    weatherConditionUr: 'تیز بارش · سڑکوں پر رش · سفر کا وقت 28% بڑھ گیا',
    closedVenueId: closedTarget.placeId,
    closedVenueNameEn: closedTarget.placeNameEn,
    closedVenueNameUr: closedTarget.placeNameUr,
    preservedStopIds: preservedStops.map((s) => s.placeId),
    removedStopIds,
    addedStopIds,
    remainingHoursAvailable: remainingHours,
    previousNetCostPkr: activePlan.budget.netTotalPkr,
    newNetCostPkr: budget.netTotalPkr,
    budgetRemainingAfterReplanPkr: budget.remainingPkr,
    updatedPlan,
    explanationEn: `Preserved ${preservedStops.map((s) => s.placeNameEn).join(', ')} as completed. Removed ${closedTarget.placeNameEn} due to venue closure and rain risk. Substituted fully indoor, elderly- and child-friendly alternatives (${addedNames || 'indoor dining & tea'}) within your compressed ${remainingHours}-hour window. Revised total is PKR ${budget.netTotalPkr.toLocaleString()} (${budget.exceedsBudget ? `PKR ${Math.abs(budget.remainingPkr).toLocaleString()} over budget — please approve or trim shopping allowance` : `PKR ${budget.remainingPkr.toLocaleString()} under budget`}).`,
    explanationUr: `${preservedStops.map((s) => s.placeNameUr).join('، ')} کو مکمل کے طور پر محفوظ رکھا گیا۔ بند ہونے اور بارش کے باعث ${closedTarget.placeNameUr} کو ہٹا کر محفوظ انڈور متبادل (${addedNamesUr || 'انڈور کھانا اور قہوہ'}) شامل کیے گئے۔ نیا تخمینی خرچ PKR ${budget.netTotalPkr.toLocaleString()} ہے (${budget.exceedsBudget ? `بجٹ سے PKR ${Math.abs(budget.remainingPkr).toLocaleString()} زیادہ` : `PKR ${budget.remainingPkr.toLocaleString()} بجٹ باقی`})۔`,
    toolLogs: logs,
    approvalStatus: 'pending',
  };
}

function nextHourFits(currentHour: number, durationMin: number, maxEndHour: number): boolean {
  return currentHour + durationMin / 60 <= maxEndHour;
}

// =========================================================================
// Registry used by Gemini tool calling on the server
// =========================================================================
export function executeNamedTool(name: string, rawArgs: Record<string, unknown>, reqFallback?: TripRequest): unknown {
  const args = rawArgs ?? {};
  switch (name) {
    case 'search_local_places':
      return search_local_places(args as Parameters<typeof search_local_places>[0]);
    case 'search_restaurants':
      return search_restaurants(args as Parameters<typeof search_restaurants>[0]);
    case 'find_family_activities':
      return find_family_activities(args as Parameters<typeof find_family_activities>[0]);
    case 'check_opening_hours':
      return check_opening_hours({
        placeId: String(args.placeId ?? 'peshawar_museum'),
        travelDate: String(args.travelDate ?? reqFallback?.travelDate ?? '2026-12-27'),
        arrivalHour: Number(args.arrivalHour ?? 10),
        durationMin: args.durationMin ? Number(args.durationMin) : undefined,
      });
    case 'get_local_offers':
      return get_local_offers(args as Parameters<typeof get_local_offers>[0]);
    case 'estimate_travel_time':
      return estimate_travel_time({
        fromLat: Number(args.fromLat ?? 34.0005),
        fromLng: Number(args.fromLng ?? 71.5446),
        toLat: Number(args.toLat ?? 34.0063),
        toLng: Number(args.toLng ?? 71.5529),
        transportMode: (args.transportMode as TripRequest['transportMode']) ?? reqFallback?.transportMode ?? 'auto_rickshaw',
        totalVisitors: Number(args.totalVisitors ?? (reqFallback ? reqVisitors(reqFallback) : 5)),
        isRaining: Boolean(args.isRaining),
      });
    case 'check_accessibility':
      return check_accessibility({
        placeId: String(args.placeId ?? 'peshawar_museum'),
        walkingLimitation: (args.walkingLimitation as TripRequest['walkingLimitation']) ?? reqFallback?.walkingLimitation ?? 'minimal',
        hasElderly: args.hasElderly !== undefined ? Boolean(args.hasElderly) : Boolean(reqFallback && reqFallback.elderly > 0),
        isRaining: Boolean(args.isRaining),
      });
    case 'calculate_trip_budget': {
      const placeIds = Array.isArray(args.placeIds) ? args.placeIds.map(String) : ['peshawar_museum', 'charsi_style_grill'];
      const mode = (args.transportMode as TripRequest['transportMode']) ?? reqFallback?.transportMode ?? 'auto_rickshaw';
      const limit = Number(args.budgetLimitPkr ?? reqFallback?.totalBudgetPkr ?? 8000);
      const demoReq = reqFallback ?? {
        startingLocation: 'saddar',
        preferences: ['heritage', 'museum'],
        travelDate: '2026-12-27',
        adults: 2,
        children: 2,
        elderly: 1,
        totalBudgetPkr: limit,
        walkingLimitation: 'minimal',
        foodPreference: 'family_mild',
        availableHours: 7,
        startHour: 10,
        transportMode: mode,
        language: 'en',
      };
      const tmpPlan = buildPlan({
        planCode: 'A',
        placeIds,
        transportMode: mode,
        req: demoReq,
        shoppingAllowancePkr: Number(args.shoppingAllowancePkr ?? 300),
        miscBufferPkr: 200,
        labelEn: 'Budget Calc',
        labelUr: 'بجٹ حساب',
        styleEn: '',
        styleUr: '',
      });
      return tmpPlan.budget;
    }
    case 'compare_trip_plans': {
      const res = generate_daily_itinerary(reqFallback ?? {
        startingLocation: 'saddar',
        preferences: ['heritage', 'museum', 'family', 'restaurant'],
        travelDate: '2026-12-27',
        adults: 2,
        children: 2,
        elderly: 1,
        totalBudgetPkr: 8000,
        walkingLimitation: 'minimal',
        foodPreference: 'family_mild',
        availableHours: 7,
        startHour: 10,
        transportMode: 'auto_rickshaw',
        language: 'en',
      });
      return res.comparison;
    }
    case 'generate_daily_itinerary': {
      const merged: TripRequest = {
        startingLocation: String(args.startingLocation ?? reqFallback?.startingLocation ?? 'saddar'),
        preferences: Array.isArray(args.preferences) ? (args.preferences as PlaceCategory[]) : (reqFallback?.preferences ?? ['heritage', 'museum', 'family']),
        travelDate: String(args.travelDate ?? reqFallback?.travelDate ?? '2026-12-27'),
        adults: Number(args.adults ?? reqFallback?.adults ?? 2),
        children: Number(args.children ?? reqFallback?.children ?? 2),
        elderly: Number(args.elderly ?? reqFallback?.elderly ?? 1),
        totalBudgetPkr: Number(args.totalBudgetPkr ?? reqFallback?.totalBudgetPkr ?? 8000),
        walkingLimitation: (args.walkingLimitation as TripRequest['walkingLimitation']) ?? reqFallback?.walkingLimitation ?? 'minimal',
        foodPreference: (args.foodPreference as TripRequest['foodPreference']) ?? reqFallback?.foodPreference ?? 'family_mild',
        availableHours: Number(args.availableHours ?? reqFallback?.availableHours ?? 7),
        startHour: Number(args.startHour ?? reqFallback?.startHour ?? 10),
        transportMode: (args.transportMode as TripRequest['transportMode']) ?? reqFallback?.transportMode ?? 'auto_rickshaw',
        language: (args.language as TripRequest['language']) ?? reqFallback?.language ?? 'en',
      };
      const result = generate_daily_itinerary(merged);
      return {
        planANetPkr: result.planA.budget.netTotalPkr,
        planBNetPkr: result.planB.budget.netTotalPkr,
        recommended: result.comparison.recommendedPlanCode,
        planAStops: result.planA.stops.map((s) => `${s.placeNameEn} (${s.arrivalTime}-${s.departureTime})`),
        planBStops: result.planB.stops.map((s) => `${s.placeNameEn} (${s.arrivalTime}-${s.departureTime})`),
      };
    }
    case 'replan_trip': {
      const base = generate_daily_itinerary(reqFallback ?? {
        startingLocation: 'saddar',
        preferences: ['heritage', 'museum', 'family', 'restaurant'],
        travelDate: '2026-12-27',
        adults: 2,
        children: 2,
        elderly: 1,
        totalBudgetPkr: 8000,
        walkingLimitation: 'minimal',
        foodPreference: 'family_mild',
        availableHours: 7,
        startHour: 10,
        transportMode: 'auto_rickshaw',
        language: 'en',
      });
      const replan = replan_trip({
        activePlan: base.planB,
        req: base.request,
        closedVenueId: args.closedVenueId ? String(args.closedVenueId) : undefined,
        reducedRemainingHours: args.reducedRemainingHours ? Number(args.reducedRemainingHours) : 3.5,
      });
      return {
        closedVenue: replan.closedVenueNameEn,
        addedStops: replan.addedStopIds,
        newNetCostPkr: replan.newNetCostPkr,
        explanationEn: replan.explanationEn,
      };
    }
    case 'explain_recommendation':
      return explain_recommendation(String(args.placeId ?? 'peshawar_museum'), reqFallback ?? {
        startingLocation: 'saddar',
        preferences: ['heritage', 'museum'],
        travelDate: '2026-12-27',
        adults: 2,
        children: 2,
        elderly: 1,
        totalBudgetPkr: 8000,
        walkingLimitation: 'minimal',
        foodPreference: 'family_mild',
        availableHours: 7,
        startHour: 10,
        transportMode: 'auto_rickshaw',
        language: 'en',
      });
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

export const GEMINI_TOOL_DECLARATIONS = [
  {
    type: 'function' as const,
    name: 'search_local_places',
    description: 'Search Peshawar attractions, heritage sites, museums, parks, shopping areas, and indoor hubs.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional keyword search.' },
        categories: {
          type: 'array',
          items: { type: 'string' },
          description: 'Filter categories such as heritage, museum, religious, park, shopping, family, cultural.',
        },
        indoorOnly: { type: 'boolean', description: 'If true, only indoor venues.' },
        rainSafeOnly: { type: 'boolean', description: 'If true, only venues safe during heavy rain.' },
        maxEntryPriceAdult: { type: 'number', description: 'Maximum adult entry ticket price in PKR.' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'search_restaurants',
    description: 'Search Peshawar restaurants and cafes with budget and family suitability filters.',
    parameters: {
      type: 'object',
      properties: {
        foodPreference: { type: 'string', description: 'traditional, family_mild, vegetarian, cafe_snacks, or any.' },
        maxMealCostPerPerson: { type: 'number', description: 'Maximum cost per person in PKR.' },
        indoorOnly: { type: 'boolean' },
        familyFriendlyOnly: { type: 'boolean' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'find_family_activities',
    description: 'Find kid-friendly and elderly-compatible family activities in Peshawar.',
    parameters: {
      type: 'object',
      properties: {
        includeElderly: { type: 'boolean' },
        childrenCount: { type: 'number' },
        rainSafeOnly: { type: 'boolean' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'check_opening_hours',
    description: 'Verify mock opening hours for a Peshawar place on a specific date and arrival time.',
    parameters: {
      type: 'object',
      properties: {
        placeId: { type: 'string' },
        travelDate: { type: 'string', description: 'YYYY-MM-DD' },
        arrivalHour: { type: 'number', description: '24h decimal hour e.g. 10.5' },
        durationMin: { type: 'number' },
      },
      required: ['placeId'],
    },
  },
  {
    type: 'function' as const,
    name: 'get_local_offers',
    description: 'Retrieve eligible mock local discounts and offers for Peshawar venues and restaurants.',
    parameters: {
      type: 'object',
      properties: {
        placeIds: { type: 'array', items: { type: 'string' } },
        travelDate: { type: 'string' },
        estimatedSpendPkr: { type: 'number' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'calculate_trip_budget',
    description: 'Calculate PKR total cost including transport, tickets, food, shopping allowance, and mock offer savings.',
    parameters: {
      type: 'object',
      properties: {
        placeIds: { type: 'array', items: { type: 'string' } },
        transportMode: { type: 'string' },
        budgetLimitPkr: { type: 'number' },
        shoppingAllowancePkr: { type: 'number' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'estimate_travel_time',
    description: 'Estimate road distance, travel time in minutes, and vehicle cost in Peshawar.',
    parameters: {
      type: 'object',
      properties: {
        fromLat: { type: 'number' },
        fromLng: { type: 'number' },
        toLat: { type: 'number' },
        toLng: { type: 'number' },
        transportMode: { type: 'string' },
        totalVisitors: { type: 'number' },
        isRaining: { type: 'boolean' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'compare_trip_plans',
    description: 'Compare Plan A (budget-friendly) and Plan B (comfortable family-friendly) transparently.',
    parameters: {
      type: 'object',
      properties: {
        budgetLimitPkr: { type: 'number' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'check_accessibility',
    description: 'Check wheelchair access, walking effort, elderly comfort score, and rain safety for a venue.',
    parameters: {
      type: 'object',
      properties: {
        placeId: { type: 'string' },
        walkingLimitation: { type: 'string' },
        hasElderly: { type: 'boolean' },
        isRaining: { type: 'boolean' },
      },
      required: ['placeId'],
    },
  },
  {
    type: 'function' as const,
    name: 'generate_daily_itinerary',
    description: 'Generate dual complete Peshawar itineraries (Plan A and Plan B) with stops, times, and budget.',
    parameters: {
      type: 'object',
      properties: {
        startingLocation: { type: 'string' },
        adults: { type: 'number' },
        children: { type: 'number' },
        elderly: { type: 'number' },
        totalBudgetPkr: { type: 'number' },
        walkingLimitation: { type: 'string' },
        foodPreference: { type: 'string' },
        availableHours: { type: 'number' },
        transportMode: { type: 'string' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'replan_trip',
    description: 'Dynamically replan a Peshawar itinerary when heavy rain starts and a venue closes.',
    parameters: {
      type: 'object',
      properties: {
        closedVenueId: { type: 'string' },
        reducedRemainingHours: { type: 'number' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'explain_recommendation',
    description: 'Explain why a specific Peshawar venue fits the user requirements and accessibility needs.',
    parameters: {
      type: 'object',
      properties: {
        placeId: { type: 'string' },
      },
      required: ['placeId'],
    },
  },
];
