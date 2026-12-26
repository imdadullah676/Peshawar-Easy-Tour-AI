# Peshawar EasyTour AI — Your Smart Travel Companion

Built for **GDG Peshawar BuildSprint 2026** (Category 4 – AI Agents for Local Experiences).

Peshawar EasyTour AI is a bilingual (**English** / **اردو** with full RTL support) multi-step AI travel planning agent that executes real functional tools over a structured Peshawar dataset, compares budget vs. family-friendly itineraries side by side, enforces human approval before finalizing plans, and dynamically replans trips during heavy rain and venue closures.

## Key Capabilities

- **12 Functional Agent Tools** (`shared/agentTools.ts`):
  1. `search_local_places()`
  2. `search_restaurants()`
  3. `find_family_activities()`
  4. `check_opening_hours()`
  5. `get_local_offers()`
  6. `calculate_trip_budget()`
  7. `estimate_travel_time()`
  8. `compare_trip_plans()`
  9. `check_accessibility()`
  10. `generate_daily_itinerary()`
  11. `replan_trip()`
  12. `explain_recommendation()`
- **Server-Side Google Gemini Integration**: Multi-step tool calling via `@google/genai` (`ai.interactions.create` with `gemini-helium`), keeping API keys securely on the Express server.
- **Dual-Plan Comparison**: Generates **Plan A (Budget-friendly)** and **Plan B (Comfortable family-friendly)** with transparent PKR breakdowns, savings from eligible mock offers, and accessibility ratings.
- **Dynamic Rain & Venue Closure Simulation**: One-click replanning preserves completed stops, removes closed/outdoor venues, substitutes indoor accessible alternatives, adjusts traffic speed (+28% travel time), and recalculates budget.
- **Human-in-the-Loop Approval**: No payments or reservations happen automatically; users must explicitly approve proposed or replanned itineraries.
- **Complete Bilingual UI (LTR / RTL)**: Full English and Urdu interface, forms, results, alerts, and AI agent responses.
- **Mock Estimate Transparency**: All dataset hours, ticket fees, meal estimates, and offers are clearly labeled as mock estimates. Live weather uses Open-Meteo with a clearly marked seasonal mock fallback.

## Local Development

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY inside .env
npm run dev
```

App runs at `http://localhost:3000`.

## Google Cloud Run Deployment

```bash
gcloud run deploy peshawar-easytour-ai \
  --source . \
  --region asia-southeast1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=your_key_here
```

## Demo Walkthrough (2–3 Minutes)

1. Open **Home Dashboard** and toggle **English / اردو** to showcase LTR/RTL layout switching.
2. Click **Load Demo Scenario** (Family of 5, 2 children, 1 elderly, PKR 8,000 budget).
3. Run the planner and inspect **Plan A vs. Plan B** comparison, cost breakdown, and **AI Agent Activity** tool trace.
4. Click **Simulate Rain & Venue Closure** to watch the agent preserve completed stops, replace the outdoor venue with indoor accessible spots, and recalculate costs.
5. Explicitly approve the itinerary so it saves to **My Itineraries**.
