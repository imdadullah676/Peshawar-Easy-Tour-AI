export type Language = 'en' | 'ur';

export type PlaceCategory =
  | 'heritage'
  | 'museum'
  | 'religious'
  | 'park'
  | 'shopping'
  | 'family'
  | 'restaurant'
  | 'cafe'
  | 'cultural';

export interface AccessibilityInfo {
  wheelchairAccessible: boolean;
  stepFreeEntry: boolean;
  seatingAvailable: boolean;
  shadedOrIndoor: boolean;
  walkingLevel: 'low' | 'moderate' | 'high';
  elderlyScore: number; // 1-5 internal structured rating
  notesEn: string;
  notesUr: string;
}

export interface Place {
  id: string;
  nameEn: string;
  nameUr: string;
  category: PlaceCategory;
  descriptionEn: string;
  descriptionUr: string;
  areaEn: string;
  areaUr: string;
  lat: number;
  lng: number;
  indoor: boolean;
  rainSafe: boolean;
  entryPriceAdultPkr: number;
  entryPriceChildPkr: number;
  entryPriceSeniorPkr: number;
  openingHour: number; // 24h decimal e.g. 9 for 09:00
  closingHour: number; // 24h decimal e.g. 17.5 for 17:30
  openingHoursLabelEn: string;
  openingHoursLabelUr: string;
  closedDays: string[]; // e.g. ['Monday']
  estimatedDurationMin: number;
  familySuitability: 'excellent' | 'good' | 'moderate';
  kidsFriendly: boolean;
  accessibility: AccessibilityInfo;
  imageUrl?: string;
  accentTone: 'blue' | 'green' | 'slate' | 'amber' | 'teal';
  offerIds: string[];
  verificationStatus: 'mock_estimate';
  averageMealCostPerPersonPkr?: number;
  cuisineEn?: string;
  cuisineUr?: string;
  specialtiesEn?: string[];
  specialtiesUr?: string[];
  priceTier?: 'budget' | 'moderate' | 'comfort';
  recommendedTimeEn?: string;
  recommendedTimeUr?: string;
}

export interface LocalOffer {
  id: string;
  placeId: string;
  businessNameEn: string;
  businessNameUr: string;
  titleEn: string;
  titleUr: string;
  descriptionEn: string;
  descriptionUr: string;
  discountPercent: number;
  maxDiscountPkr: number;
  minSpendPkr: number;
  validDays: string[];
  expiryDate: string;
  excludedItemsEn: string;
  excludedItemsUr: string;
  verificationStatus: 'mock_estimate';
  category: 'food' | 'attraction' | 'shopping' | 'family';
}

export interface TripRequest {
  startingLocation: string;
  preferences: PlaceCategory[];
  travelDate: string;
  adults: number;
  children: number;
  elderly: number;
  totalBudgetPkr: number;
  walkingLimitation: 'none' | 'minimal' | 'wheelchair';
  foodPreference: 'traditional' | 'family_mild' | 'vegetarian' | 'cafe_snacks' | 'any';
  availableHours: number;
  startHour: number;
  transportMode: 'auto_rickshaw' | 'car_ride' | 'brt_combo' | 'private_van';
  language: Language;
  customGoal?: string;
}

export interface ItineraryStop {
  stopOrder: number;
  placeId: string;
  placeNameEn: string;
  placeNameUr: string;
  category: PlaceCategory;
  indoor: boolean;
  arrivalTime: string;
  departureTime: string;
  travelTimeMin: number;
  travelDistanceKm: number;
  transportCostPkr: number;
  entryCostPkr: number;
  foodCostPkr: number;
  discountSavedPkr: number;
  appliedOfferId?: string;
  totalStopCostPkr: number;
  visitDurationMin: number;
  reasonEn: string;
  reasonUr: string;
  accessibilityNoteEn: string;
  accessibilityNoteUr: string;
  status: 'planned' | 'completed' | 'removed' | 'replaced_added';
  lat: number;
  lng: number;
  imageUrl?: string;
}

export interface BudgetBreakdown {
  transportPkr: number;
  entryTicketsPkr: number;
  foodPkr: number;
  shoppingAllowancePkr: number;
  miscBufferPkr: number;
  grossTotalPkr: number;
  offerSavingsPkr: number;
  netTotalPkr: number;
  budgetLimitPkr: number;
  remainingPkr: number;
  costPerPersonPkr: number;
  exceedsBudget: boolean;
  eligibleOffersApplied: Array<{
    offerId: string;
    businessNameEn: string;
    businessNameUr: string;
    savedPkr: number;
  }>;
}

export interface TripPlan {
  id: string;
  planCode: 'A' | 'B';
  labelEn: string;
  labelUr: string;
  styleEn: string;
  styleUr: string;
  transportMode: TripRequest['transportMode'];
  stops: ItineraryStop[];
  budget: BudgetBreakdown;
  totalTravelMinutes: number;
  totalDurationMinutes: number;
  totalDistanceKm: number;
  indoorStopsCount: number;
  accessibilitySummaryEn: string;
  accessibilitySummaryUr: string;
  foodSummaryEn: string;
  foodSummaryUr: string;
  convenienceScore: number; // 1-10 calculated from travel & accessibility
  highlightsEn: string[];
  highlightsUr: string[];
}

export interface ToolExecutionLog {
  id: string;
  stepNumber: number;
  toolName: string;
  inputSummary: string;
  outputSummary: string;
  calculationDetail?: string;
  timestamp: string;
  source: 'dataset' | 'calculator' | 'gemini';
  durationMs: number;
}

export interface PlanComparison {
  recommendedPlanCode: 'A' | 'B';
  reasonEn: string;
  reasonUr: string;
  costDifferencePkr: number;
  timeDifferenceMin: number;
  rows: Array<{
    metricEn: string;
    metricUr: string;
    planAValue: string;
    planBValue: string;
    advantage: 'A' | 'B' | 'tie';
  }>;
}

export interface RejectedOption {
  placeId: string;
  nameEn: string;
  nameUr: string;
  reasonEn: string;
  reasonUr: string;
}

export interface PlanningResult {
  id: string;
  createdAt: string;
  engine: 'gemini-agent' | 'local-tool-engine';
  modelUsed?: string;
  objectiveEn: string;
  objectiveUr: string;
  request: TripRequest;
  planA: TripPlan;
  planB: TripPlan;
  comparison: PlanComparison;
  toolLogs: ToolExecutionLog[];
  rejectedOptions: RejectedOption[];
  dataSourcesQueried: string[];
  agentNarrativeEn: string;
  agentNarrativeUr: string;
  approvalStatus: 'pending' | 'approved';
  approvedPlanCode?: 'A' | 'B';
  approvedAt?: string;
  replanEvent?: ReplanResult;
}

export interface ReplanResult {
  triggeredAt: string;
  scenarioEn: string;
  scenarioUr: string;
  weatherConditionEn: string;
  weatherConditionUr: string;
  closedVenueId: string;
  closedVenueNameEn: string;
  closedVenueNameUr: string;
  preservedStopIds: string[];
  removedStopIds: string[];
  addedStopIds: string[];
  remainingHoursAvailable: number;
  previousNetCostPkr: number;
  newNetCostPkr: number;
  budgetRemainingAfterReplanPkr: number;
  updatedPlan: TripPlan;
  explanationEn: string;
  explanationUr: string;
  toolLogs: ToolExecutionLog[];
  approvalStatus: 'pending' | 'approved';
}

export interface WeatherInfo {
  tempC: number;
  conditionEn: string;
  conditionUr: string;
  humidityPercent: number;
  windKmh: number;
  rainChancePercent: number;
  isLive: boolean;
  sourceLabel: string;
}
