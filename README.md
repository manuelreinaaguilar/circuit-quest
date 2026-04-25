# ⚡ Circuit Quest

A playful, single-page **Angular 18** web app that helps a 13-year-old student master the **Pearson Edexcel International GCSE Science (Double Award) — Electricity** topic. Build circuits, run experiments, practise real exam questions, and earn stars.

> “A motivating digital science tutor, a playful circuit sandbox, and an exam practice tool — all in one.”

## Quick start

```bash
# From this folder
npm install
npm start
# ➜ open http://localhost:4200
```

Production build:

```bash
npm run build
```

No backend required. Progress is saved to **localStorage** on the device.

---

## 📚 What’s inside

| Section | What you get |
|---|---|
| **Home**  | Dashboard with tiles, overall mastery bar, and badges. |
| **Learn (Concepts)** | Friendly animated explainers for current, electrons, voltage, heating, a.c./d.c., series, parallel, resistance. Each includes a simple-first explanation, the scientific term, and a common misconception. |
| **Build** | Slot-based drag-and-drop circuit sandbox with 15+ components, series/parallel toggle, a.c./d.c. toggle, environment sliders (light, temperature), glowing bulbs, live meters, and a domestic wiring mini-board. |
| **Missions** | 10+ guided challenges with goals, coach tips, quick checks, stars and badges. |
| **Investigation Lab** | V–I graphing experiment for wire, resistor, filament lamp, and diode — live graph, auto-sweep, friendly graph-shape explanation. |
| **Formula Coach** | The five electricity formulas (V=IR, P=IV, E=IVt, Q=It, E=QV) with units, worked examples, interactive rearrangement, instant feedback, common-mistake warnings. |
| **Exam Practice** | Multi-format questions (MCQ, calculation, short answer) with topic filters, hint → simpler → retry rescue flow, confidence rating, and mastery summary. |
| **Teacher/Parent** | Topic-by-topic mastery table, confidence log, and full syllabus-to-feature map. |

---

## 1. Syllabus → Feature mapping

| Spec point (Edexcel iGCSE Double Award) | Where it’s taught |
|---|---|
| Units: A, C, J, Ω, s, V, W                              | Learn cards; Formula Coach units table; Exam MCQs |
| Mains safety: insulation, double insulation, earthing, fuses, breakers | Builder → Domestic wiring mini-board; Mission “Pick the right fuse”; Exam |
| Heating effect of current in resistors; domestic uses  | Concepts (heat animation); Builder heater component |
| P = I × V                                               | Formula Coach “P = IV”; Missions; Exam |
| E = I × V × t                                           | Formula Coach “E = IVt”; Exam |
| a.c. vs d.c.                                            | Builder supply toggle (wave visualization); Concepts a.c./d.c. |
| Series vs parallel including domestic lighting          | Builder topology switch; Missions; Concepts |
| Same current throughout a series circuit                | Builder ammeters; Concepts series card |
| V–I for wires, resistors, filament lamps, diodes        | Investigation Lab |
| Qualitative effect of resistance on current             | Builder variable resistor; Concepts resistance slider |
| LDR and thermistor behaviour                            | Builder LDR & thermistor + light/temperature sliders; Missions |
| Lamps and LEDs as indicators                            | Builder bulb/lamp/LED; Mission “Why doesn’t the LED light?” |
| V = I × R                                               | Formula Coach; Exam calc |
| Current as rate of flow of charge                       | Concepts flow animation; Q=It mission |
| Q = I × t                                               | Formula Coach; Exam calc |
| Current in metals = flow of electrons                   | Concepts electrons animation |
| Conservation of current at a junction                   | Mission “Currents at a junction”; Exam calc |
| Same voltage across parallel components                 | Concepts parallel animation; Builder parallel topology |
| Two series resistors: R_total = R₁ + R₂                 | Builder series simulator; Concepts |
| Voltage = energy per unit charge; V = J/C                | Concepts voltage card; Formula Coach E = QV |
| E = Q × V                                               | Formula Coach “E = QV” |

---

## 2. Core components in the simulator

| Component | Role | Taught behaviour |
|---|---|---|
| Wire / Switch | Connectors | Breaks cause no current. |
| Cell / Battery | d.c. EMF source | Configurable voltage; internal resistance modelled. |
| Bulb / Filament lamp | Indicator + non-ohmic heat | Glows with power; R rises with current (iterative). |
| LED | Polar indicator | Only conducts forward. |
| Diode | Polar semiconductor | Blocks reverse current. |
| Resistor | Fixed R | Ohmic behaviour. |
| Variable resistor | Slider 0–max | Demonstrates R → I inverse relationship. |
| Fuse | Protective | Blows above rating. |
| Circuit breaker | Protective | Trips above rating; resettable. |
| Ammeter | Series measurement | Near-zero R; reads branch current. |
| Voltmeter | Parallel measurement | Infinite R; warns if placed in series. |
| LDR | Light-sensitive | R drops as light rises (1 MΩ → 100 Ω). |
| Thermistor | Temp-sensitive NTC | R falls as temperature rises. |
| Heater appliance | Domestic load | ~50 Ω resistor archetype. |
| a.c./d.c. supply | Supply mode | Oscillating vs steady visualization; warns about LEDs on a.c. |

---

## 3. Misconceptions the app addresses

- **“Current gets used up as it flows.”** Explained and tested — charge is conserved; energy is transferred.
- **“Bigger battery always = brighter bulb.”** Filament non-linear model shows R rising with current.
- **“Voltage flows.”** Voltage is framed as *energy per charge* (J/C), not something that flows.
- **“Voltmeter can go anywhere.”** Builder warns if in series; missions/exam reinforce.
- **“A diode is just a resistor.”** Reverse-biased direction yields zero current visually.
- **“Series is just two wires in a line.”** Two-lamp series vs parallel demo shows voltage sharing.
- **“Fuses protect against voltage.”** Mission re-states: fuses cut excess *current*.
- **“a.c. means the electricity is AC / something different.”** Supply toggle + wave animation clarifies.
- **“Electrons and conventional current are different things.”** Direct explanation with lattice animation.
- **“LDR and thermistor are the same thing.”** Independent sliders show independent responses.

---

## 4. Suggestions for future expansion

- **Free-form circuit graph builder** with real nodal analysis for arbitrary topologies.
- **Printable worksheets** generated from the item bank for each topic.
- **Speech read-aloud** using the Web Speech API for coach messages (accessibility).
- **“Lab Detective” mode** — hide a component’s identity and the student deduces it from V–I curve.
- **“Beat the Blackout”** multi-room house wiring puzzle with lighting + ring main + RCD.
- **“Fix the Fault” mode** with broken seeded circuits the student must repair.
- **Daily streak system** and cloud sync via a lightweight Firebase backend.
- **Curriculum mapping profiles** for other specs (AQA, CIE, CCEA) reusing the same engine.
- **Teacher class dashboard** aggregating multiple students’ progress.
- **Keyboard and screen-reader tuning** (focus rings, aria-live for meter readings).
- **Localisation** with child-friendly translations.
- **Offline PWA** install target.

---

## Architecture

- **Framework**: Angular 18 standalone components, signals (no NgModules, no Router).
- **State**: `GameStateService` with signals and effect-based localStorage persistence.
- **Circuit logic**: `CircuitEngine` (pedagogical model — series/parallel slots, iterative filament model, polar-component direction checks, fuse/breaker logic, LDR/NTC environment response).
- **Rendering**: SVG for circuits, animations and graphs — no external canvas library.
- **Styling**: Single `styles.scss` with a cheerful dark-game theme, plus per-component styles. Fredoka font for friendliness.

```
src/
  app/
    app.component.ts             // shell + nav
    services/
      game-state.service.ts      // stars, streaks, topics, badges, confidence
      circuit-engine.ts          // simulator
    views/
      home/                      // dashboard
      concepts/                  // Learn
      builder/                   // sandbox + slot component
      missions/
      lab/
      formula-coach/
      exam/
      teacher/
  index.html, main.ts, styles.scss
```

---

## Accessibility

- Clear, large buttons and labels.
- Information never relies on colour alone (icons, labels, and coach text accompany every state).
- Coach messages appear as text, not just visual cues.
- Numbers and meters announce their values in readable text.
- Mobile and tablet layouts tested via responsive breakpoints.

---

Happy experimenting, scientist! ⚡

## Deploy

# Option A — pass the token directly
./deploy-swa.ps1 -DeploymentToken "<paste SWA deployment token>"

# Option B — use an env var (recommended, keeps it out of history)
$env:SWA_DEPLOYMENT_TOKEN = "<paste SWA deployment token>"
npm run deploy