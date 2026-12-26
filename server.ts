import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  DEFAULT_DEMO_REQUEST,
  LOCAL_OFFERS,
  MOCK_WEATHER_FALLBACK,
  PESHAWAR_PLACES,
  STARTING_LOCATIONS,
  TRANSPORT_RATES_PKR,
} from './shared/data/peshawarData.ts';
import {
  GEMINI_TOOL_DECLARATIONS,
  executeNamedTool,
  generate_daily_itinerary,
  replan_trip,
} from './shared/agentTools.ts';
import type { ToolExecutionLog, TripPlan, TripRequest, WeatherInfo } from './shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function validateTripRequest(raw: unknown): TripRequest {
  const body = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<TripRequest>;
  const adults = Math.min(20, Math.max(1, Number(body.adults ?? DEFAULT_DEMO_REQUEST.adults)));
  const children = Math.min(15, Math.max(0, Number(body.children ?? DEFAULT_DEMO_REQUEST.children)));
  const elderly = Math.min(10, Math.max(0, Number(body.elderly ?? DEFAULT_DEMO_REQUEST.elderly)));
  const totalBudgetPkr = Math.min(500000, Math.max(500, Number(body.totalBudgetPkr ?? DEFAULT_DEMO_REQUEST.totalBudgetPkr)));
  const availableHours = Math.min(14, Math.max(2, Number(body.availableHours ?? DEFAULT_DEMO_REQUEST.availableHours)));
  const startHour = Math.min(18, Math.max(6, Number(body.startHour ?? DEFAULT_DEMO_REQUEST.startHour)));
  const validModes = ['auto_rickshaw', 'car_ride', 'brt_combo', 'private_van'] as const;
  const transportMode = validModes.includes(body.transportMode as typeof validModes[number])
    ? (body.transportMode as TripRequest['transportMode'])
    : 'auto_rickshaw';
  const validWalk = ['none', 'minimal', 'wheelchair'] as const;
  const walkingLimitation = validWalk.includes(body.walkingLimitation as typeof validWalk[number])
    ? (body.walkingLimitation as TripRequest['walkingLimitation'])
    : 'minimal';
  const validFood = ['traditional', 'family_mild', 'vegetarian', 'cafe_snacks', 'any'] as const;
  const foodPreference = validFood.includes(body.foodPreference as typeof validFood[number])
    ? (body.foodPreference as TripRequest['foodPreference'])
    : 'family_mild';

  return {
    startingLocation: String(body.startingLocation ?? 'saddar').slice(0, 80),
    preferences: Array.isArray(body.preferences) && body.preferences.length > 0
      ? body.preferences.slice(0, 8)
      : DEFAULT_DEMO_REQUEST.preferences,
    travelDate: typeof body.travelDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.travelDate)
      ? body.travelDate
      : DEFAULT_DEMO_REQUEST.travelDate,
    adults,
    children,
    elderly,
    totalBudgetPkr,
    walkingLimitation,
    foodPreference,
    availableHours,
    startHour,
    transportMode,
    language: body.language === 'ur' ? 'ur' : 'en',
    customGoal: typeof body.customGoal === 'string' ? body.customGoal.slice(0, 400) : undefined,
  };
}

function mapWmoWeather(code: number): { en: string; ur: string; rainChance: number } {
  if (code === 0) return { en: 'Clear Sky', ur: 'صاف آسمان', rainChance: 5 };
  if (code <= 3) return { en: 'Partly Cloudy', ur: 'جزوی ابر آلود', rainChance: 20 };
  if (code <= 48) return { en: 'Fog / Mist', ur: 'دھند', rainChance: 15 };
  if (code <= 67) return { en: 'Light to Moderate Rain', ur: 'ہلکی تا درمیانی بارش', rainChance: 80 };
  if (code <= 82) return { en: 'Heavy Rain Showers', ur: 'تیز بارش', rainChance: 95 };
  return { en: 'Thunderstorm Alert', ur: 'آندھی اور گرج چمک', rainChance: 95 };
}

function formatGeminiError(err: unknown): { status: number; message: string; code: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      message: 'Please check your GEMINI_API_KEY configuration in Settings > Secrets.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Gemini API quota reached. Please try again shortly or check your plan in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    code: 'GEMINI_ERROR',
    message: msg.slice(0, 300),
  };
}

async function runGeminiToolLoop(params: {
  ai: GoogleGenAI;
  userPrompt: string;
  systemInstruction: string;
  reqContext?: TripRequest;
  maxRounds?: number;
}): Promise<{ finalText: string; geminiToolLogs: ToolExecutionLog[] }> {
  const maxRounds = params.maxRounds ?? 4;
  const geminiToolLogs: ToolExecutionLog[] = [];
  let stepCounter = 1;

  // Stateless replay preserves thought signatures and function call/result steps
  const conversationInput: Array<Record<string, unknown>> = [
    { type: 'user_input', content: [{ type: 'text', text: params.userPrompt }] },
  ];

  let finalText = '';

  for (let round = 0; round < maxRounds; round++) {
    const interaction = await params.ai.interactions.create({
      model: GEMINI_MODEL,
      input: conversationInput as never,
      system_instruction: params.systemInstruction,
      tools: GEMINI_TOOL_DECLARATIONS,
      store: false,
    });

    const steps = (interaction.steps ?? []) as Array<Record<string, unknown>>;
    conversationInput.push(...steps);

    const functionCalls = steps.filter((s) => s.type === 'function_call');
    if (functionCalls.length === 0) {
      finalText = interaction.output_text ?? '';
      break;
    }

    const resultSteps: Array<Record<string, unknown>> = [];
    for (const call of functionCalls) {
      const startMs = Date.now();
      const name = String(call.name ?? '');
      const args = (typeof call.arguments === 'object' && call.arguments !== null
        ? call.arguments
        : {}) as Record<string, unknown>;
      const callId = String(call.id ?? `call-${stepCounter}`);

      const output = executeNamedTool(name, args, params.reqContext);
      const durationMs = Math.max(1, Date.now() - startMs);

      geminiToolLogs.push({
        id: `gem-log-${Date.now()}-${stepCounter}`,
        stepNumber: stepCounter++,
        toolName: `${name}()`,
        inputSummary: JSON.stringify(args).slice(0, 140),
        outputSummary: JSON.stringify(output).slice(0, 180),
        timestamp: new Date().toISOString(),
        source: 'gemini',
        durationMs,
      });

      resultSteps.push({
        type: 'function_result',
        call_id: callId,
        name,
        result: JSON.stringify(output),
      });
    }

    conversationInput.push(...resultSteps);

    if (round === maxRounds - 1) {
      const finalTurn = await params.ai.interactions.create({
        model: GEMINI_MODEL,
        input: conversationInput as never,
        system_instruction: params.systemInstruction,
        store: false,
      });
      finalText = finalTurn.output_text ?? '';
    }
  }

  return { finalText: finalText.trim(), geminiToolLogs };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers (compatible with AI Studio preview iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      app: 'Peshawar EasyTour AI',
      geminiConfigured: Boolean(getGeminiClient()),
      datasetCounts: {
        places: PESHAWAR_PLACES.length,
        offers: LOCAL_OFFERS.length,
        startingLocations: STARTING_LOCATIONS.length,
      },
    });
  });

  app.get('/api/data', (_req: Request, res: Response) => {
    res.json({
      places: PESHAWAR_PLACES,
      offers: LOCAL_OFFERS,
      startingLocations: STARTING_LOCATIONS,
      transportRates: TRANSPORT_RATES_PKR,
      demoRequest: DEFAULT_DEMO_REQUEST,
      dataNotice: 'All opening hours, prices, and offers are clearly labeled mock estimates for demonstration.',
    });
  });

  app.get('/api/weather', async (_req: Request, res: Response) => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const weatherResp = await fetch(
        'https://api.open-meteo.com/v1/forecast?latitude=34.0151&longitude=71.5249&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (!weatherResp.ok) throw new Error('Weather API unavailable');
      const data = await weatherResp.json() as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
      };
      if (!data.current) throw new Error('Missing current weather payload');
      const mapped = mapWmoWeather(Number(data.current.weather_code ?? 0));
      const weather: WeatherInfo = {
        tempC: Math.round(Number(data.current.temperature_2m ?? 21)),
        conditionEn: mapped.en,
        conditionUr: mapped.ur,
        humidityPercent: Math.round(Number(data.current.relative_humidity_2m ?? 48)),
        windKmh: Math.round(Number(data.current.wind_speed_10m ?? 10)),
        rainChancePercent: mapped.rainChance,
        isLive: true,
        sourceLabel: 'Open-Meteo Live Weather',
      };
      res.json(weather);
    } catch {
      res.json(MOCK_WEATHER_FALLBACK);
    }
  });

  // Deterministic Local Tool Engine endpoints (instant Demo Mode & transparent calculations)
  app.post('/api/tools/plan', (req: Request, res: Response) => {
    try {
      const validated = validateTripRequest(req.body);
      const result = generate_daily_itinerary(validated);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid planning request.' });
    }
  });

  app.post('/api/tools/replan', (req: Request, res: Response) => {
    try {
      const { activePlan, request: tripReq, closedVenueId, reducedRemainingHours } = req.body as {
        activePlan?: TripPlan;
        request?: TripRequest;
        closedVenueId?: string;
        reducedRemainingHours?: number;
      };
      const validatedReq = validateTripRequest(tripReq);
      const planToUse = activePlan && Array.isArray(activePlan.stops) && activePlan.stops.length >= 3
        ? activePlan
        : generate_daily_itinerary(validatedReq).planB;
      const result = replan_trip({
        activePlan: planToUse,
        req: validatedReq,
        closedVenueId,
        reducedRemainingHours: typeof reducedRemainingHours === 'number' ? reducedRemainingHours : 3.5,
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid replan request.' });
    }
  });

  // Real Gemini AI Agent Planning Endpoint (Multi-Step Function Calling)
  app.post('/api/agent/plan', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'KEY_NOT_CONFIGURED',
        error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run live Gemini reasoning, or use the Structured Tool Engine.',
      });
      return;
    }

    try {
      const validated = validateTripRequest(req.body);
      const structured = generate_daily_itinerary(validated);
      const langLabel = validated.language === 'ur' ? 'Urdu (اردو)' : 'English';

      const systemInstruction = `You are Peshawar EasyTour AI, an intelligent multi-step local travel agent for Peshawar, Pakistan (GDG Peshawar BuildSprint 2026).
You MUST use the provided function tools to inspect places, check accessibility, check offers, and compare plans before replying.
Never invent live opening hours, prices, or active offers—explicitly refer to dataset entries as mock estimates.
Respond concisely (max 140 words) in natural ${langLabel}. Explain the key trade-off between Plan A (PKR ${structured.planA.budget.netTotalPkr}) and Plan B (PKR ${structured.planB.budget.netTotalPkr}), why Plan ${structured.comparison.recommendedPlanCode} fits the group best, and remind the user to review and approve before any commitment.`;

      const userPrompt = `Plan a trip in Peshawar for ${validated.adults} adults, ${validated.children} children, ${validated.elderly} elderly.
Starting location: ${validated.startingLocation}. Date: ${validated.travelDate}. Budget: PKR ${validated.totalBudgetPkr}.
Walking limitation: ${validated.walkingLimitation}. Food preference: ${validated.foodPreference}. Hours: ${validated.availableHours}.
Call search_local_places, check_accessibility, get_local_offers, and compare_trip_plans to verify facts, then give your concise recommendation in ${langLabel}.`;

      const { finalText, geminiToolLogs } = await runGeminiToolLoop({
        ai,
        userPrompt,
        systemInstruction,
        reqContext: validated,
        maxRounds: 4,
      });

      const mergedLogs: ToolExecutionLog[] = [
        ...geminiToolLogs,
        ...structured.toolLogs.map((l, idx) => ({
          ...l,
          stepNumber: geminiToolLogs.length + idx + 1,
        })),
      ];

      res.json({
        ...structured,
        engine: 'gemini-agent',
        modelUsed: GEMINI_MODEL,
        toolLogs: mergedLogs,
        agentNarrativeEn: validated.language === 'en' && finalText ? finalText : structured.agentNarrativeEn,
        agentNarrativeUr: validated.language === 'ur' && finalText ? finalText : structured.agentNarrativeUr,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ code: formatted.code, error: formatted.message });
    }
  });

  // Real Gemini AI Agent Replanning Endpoint
  app.post('/api/agent/replan', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'KEY_NOT_CONFIGURED',
        error: 'GEMINI_API_KEY is not configured. Use the local Structured Tool Engine for instant rain replanning.',
      });
      return;
    }

    try {
      const { activePlan, request: tripReq, closedVenueId, reducedRemainingHours } = req.body as {
        activePlan?: TripPlan;
        request?: TripRequest;
        closedVenueId?: string;
        reducedRemainingHours?: number;
      };
      const validated = validateTripRequest(tripReq);
      const basePlan = activePlan && activePlan.stops?.length >= 3
        ? activePlan
        : generate_daily_itinerary(validated).planB;
      const replan = replan_trip({
        activePlan: basePlan,
        req: validated,
        closedVenueId,
        reducedRemainingHours: typeof reducedRemainingHours === 'number' ? reducedRemainingHours : 3.5,
      });

      const langLabel = validated.language === 'ur' ? 'Urdu (اردو)' : 'English';
      const systemInstruction = `You are Peshawar EasyTour AI handling a live weather disruption in Peshawar.
Call search_local_places with rainSafeOnly: true and check_accessibility to verify indoor alternatives.
Write a crisp 2-3 sentence explanation in ${langLabel} describing what stayed completed, what was removed, which indoor stops replaced it, and the updated PKR total. Ask the user to approve the revised itinerary.`;

      const userPrompt = `Heavy rain started and ${replan.closedVenueNameEn} closed. Remaining time dropped to ${replan.remainingHoursAvailable} hours.
Group: ${validated.adults} adults, ${validated.children} children, ${validated.elderly} elderly. Budget: PKR ${validated.totalBudgetPkr}.
Updated net cost is PKR ${replan.newNetCostPkr} (previous: PKR ${replan.previousNetCostPkr}).
Replaced with indoor stops: ${replan.addedStopIds.join(', ')}.`;

      const { finalText, geminiToolLogs } = await runGeminiToolLoop({
        ai,
        userPrompt,
        systemInstruction,
        reqContext: validated,
        maxRounds: 3,
      });

      res.json({
        ...replan,
        toolLogs: [
          ...geminiToolLogs,
          ...replan.toolLogs.map((l, idx) => ({ ...l, stepNumber: geminiToolLogs.length + idx + 1 })),
        ],
        explanationEn: validated.language === 'en' && finalText ? finalText : replan.explanationEn,
        explanationUr: validated.language === 'ur' && finalText ? finalText : replan.explanationUr,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ code: formatted.code, error: formatted.message });
    }
  });

  // Bilingual AI Agent Chat with Real Function Calling
  app.post('/api/agent/chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'KEY_NOT_CONFIGURED',
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
      return;
    }

    try {
      const { message, language, tripContext } = req.body as {
        message?: string;
        language?: 'en' | 'ur';
        tripContext?: Partial<TripRequest>;
      };
      const cleanMessage = String(message ?? '').trim().slice(0, 600);
      if (!cleanMessage) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }
      const lang = language === 'ur' ? 'ur' : 'en';
      const ctx = validateTripRequest(tripContext ?? DEFAULT_DEMO_REQUEST);

      const systemInstruction = `You are Peshawar EasyTour AI, a concise, helpful local travel planning agent for Peshawar, Pakistan.
Always call the appropriate structured tool (search_local_places, search_restaurants, find_family_activities, get_local_offers, check_accessibility, estimate_travel_time, check_opening_hours, calculate_trip_budget) to answer questions grounded in the mock dataset.
Clearly note that hours, prices, and offers are mock estimates.
Respond in natural ${lang === 'ur' ? 'Urdu (اردو)' : 'English'}. Never make bookings or payments automatically.`;

      const { finalText, geminiToolLogs } = await runGeminiToolLoop({
        ai,
        userPrompt: cleanMessage,
        systemInstruction,
        reqContext: ctx,
        maxRounds: 4,
      });

      res.json({
        reply: finalText || (lang === 'ur' ? 'معذرت، جواب تیار نہ ہو سکا۔' : 'I could not compose a response right now.'),
        toolLogs: geminiToolLogs,
        modelUsed: GEMINI_MODEL,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ code: formatted.code, error: formatted.message });
    }
  });

  // Mount Vite in development or static dist/ in production
  const nestedDist = path.resolve(__dirname, 'dist');
  const distDir = fs.existsSync(path.join(nestedDist, 'index.html')) ? nestedDist : __dirname;
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(distDir, 'index.html'));

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Peshawar EasyTour AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
