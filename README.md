# Ear Trainer

An adaptive, browser-based music ear training application. It teaches you to recognise and produce musical intervals through two complementary exercise modes. Everything runs in the browser — no backend, no account, no internet required after the initial load.

---

## Table of Contents

- [What it Does](#what-it-does)
- [Tech Stack](#tech-stack)
- [Running the App](#running-the-app)
- [Project Structure](#project-structure)
- [Architecture Overview](#architecture-overview)
- [Module-by-Module Breakdown](#module-by-module-breakdown)
  - [Music Theory Engine](#1-music-theory-engine-srcutilsmusictheoryts)
  - [Audio Synthesis](#2-audio-synthesis-srcutilsaudiosynths)
  - [Pitch Detection](#3-pitch-detection-srcutilspitchdetectionts)
  - [Pitch Detection Hook](#4-pitch-detection-hook-srchooksusepitchdetectionts)
  - [Adaptive Learning Store](#5-adaptive-learning-store-srcstoreprogressstorets)
  - [Page 1 — Interval Production](#6-page-1--interval-production-srcpagesintervalproductionpagetsx)
  - [Page 2 — Interval Recognition](#7-page-2--interval-recognition-srcpagesintervalrecognitionpagetsx)
  - [Shared Components](#8-shared-components-srccomponentsshared)
- [Key Algorithms Explained](#key-algorithms-explained)
  - [MIDI and Frequency Conversion](#midi-and-frequency-conversion)
  - [Cents Error](#cents-error)
  - [Pitch Detection Pipeline](#pitch-detection-pipeline)
  - [Weighted Random Interval Selection](#weighted-random-interval-selection)
- [Testing](#testing)
- [Important Implementation Notes](#important-implementation-notes)

---

## What it Does

### Tab 1 — Sing the Note (Interval Production)
1. The app picks a random **reference note** (MIDI range 52–64, roughly E3–E4, a singable range)
2. It picks an interval (1–12 semitones) weighted toward ones you struggle with
3. You click **Play Reference** to hear the reference note
4. The app tells you what interval to sing above it (e.g. "Perfect 5th — 7 semitones up")
5. You click **Sing & Record** — the app listens to your mic for 3 seconds
6. It detects your pitch, computes how many cents off you are, and scores you
7. Your result is saved and influences which intervals appear more in future rounds

### Tab 2 — Identify the Interval (Interval Recognition)
1. The app picks two notes separated by a random interval
2. You click **Play Two Notes** to hear them played sequentially (1.2 seconds apart)
3. The question randomly asks either:
   - "What interval is this?" → you pick from 4 choices labelled with standard interval names
   - "What is the second note?" → you pick from 4 note names
4. Your answer is recorded immediately and affects future exercise weighting

---

## Tech Stack

| Layer | Tool | Why |
|---|---|---|
| Framework | React 19 + TypeScript | Component model, type safety |
| Build | Vite 8 | Fast HMR dev server, native ESM |
| Styling | Tailwind CSS v3 | Utility-first, no extra CSS files |
| Audio synthesis | Tone.js | High-level Web Audio API wrapper |
| Pitch detection | pitchy | Lightweight, accurate McLeod Pitch Method |
| State management | Zustand + persist middleware | Minimal boilerplate, built-in localStorage sync |
| Testing | Vitest + React Testing Library | Vite-native test runner, jsdom environment |

---

## Running the App

```bash
# Install dependencies (first time only)
cd ear-training-app
npm install

# Start development server
npm run dev
# → Open http://localhost:5173

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Production build
npm run build
```

The first time you click "Sing & Record", your browser will ask for microphone permission. You must allow it for the singing exercises to work.

---

## Project Structure

```
ear-training-app/
├── src/
│   ├── main.tsx                        # App entry point
│   ├── App.tsx                         # Root component, tab navigation
│   ├── index.css                       # Tailwind base imports + global keyframes
│   │
│   ├── utils/
│   │   ├── musicTheory.ts              # Pure music math (notes, intervals, cents, scoring)
│   │   ├── audioSynth.ts               # Plays notes via Tone.js (singleton synth + reverb)
│   │   └── pitchDetection.ts           # Wraps Web Audio API + pitchy into a reusable class
│   │
│   ├── hooks/
│   │   └── usePitchDetection.ts        # React hook: manages recording lifecycle and state
│   │
│   ├── store/
│   │   └── progressStore.ts            # Zustand store: tracks accuracy, persists to localStorage
│   │
│   ├── pages/
│   │   ├── IntervalProductionPage.tsx  # Tab 1: Sing the note
│   │   └── IntervalRecognitionPage.tsx # Tab 2: Identify the interval
│   │
│   ├── components/shared/
│   │   ├── NoteDisplay.tsx             # Circular note badge (reference / target)
│   │   ├── AccuracyBadge.tsx           # Perfect / Good / Close / Miss result pill
│   │   ├── MicWaveform.tsx             # Animated bars shown while recording
│   │   └── ProgressStats.tsx           # Per-interval accuracy bar chart
│   │
│   └── test/
│       ├── setup.ts                    # Vitest global setup: mocks Web Audio API and Tone.js
│       ├── musicTheory.test.ts         # 24 unit tests for all music math functions
│       ├── progressStore.test.ts       # 6 tests for store mutations and weighted selection
│       ├── audioSynth.test.ts          # 3 tests verifying synth functions resolve cleanly
│       └── components.test.tsx         # 8 component render tests
│
├── vite.config.ts                      # Vite config (also configures Vitest)
├── tailwind.config.js                  # Tailwind content paths
└── tsconfig.app.json                   # TypeScript config (verbatimModuleSyntax enforced)
```

---

## Architecture Overview

```
User Action
    │
    ▼
React Page Component  (IntervalProductionPage / IntervalRecognitionPage)
    │
    ├──► audioSynth.ts        plays note via Tone.js → Web Audio API → speaker
    │
    ├──► usePitchDetection    manages mic recording lifecycle
    │         │
    │         └──► pitchDetection.ts (PitchAnalyzer)
    │                   │
    │                   └──► Web Audio API (AnalyserNode) → pitchy → frequency
    │
    ├──► musicTheory.ts       converts frequency → cents error → accuracy score
    │
    └──► progressStore.ts     saves result, computes next interval weight
              │
              └──► localStorage  (persists across browser sessions)
```

All data flows in one direction. The store is the single source of truth for progress. Pages read from the store and write back to it after each attempt.

---

## Module-by-Module Breakdown

### 1. Music Theory Engine (`src/utils/musicTheory.ts`)

This is the pure-math core of the app. No side effects, no browser APIs — fully unit-testable.

**Data model**

Every note is represented as a `Note` object with four fields:
```ts
interface Note {
  name: NoteName   // e.g. 'C', 'F#', 'A#'
  octave: number   // e.g. 4 (so C4 = middle C)
  midi: number     // integer 0–127, standard MIDI note number
  frequency: number // Hz, e.g. 261.63 for C4
}
```

MIDI numbers are the internal currency. All note arithmetic is done on MIDI integers and converted to frequency only when needed by the audio engine.

**Frequency formula**

The relationship between MIDI and Hz is exponential (each octave doubles frequency):
```
frequency = 440 × 2^((midi - 69) / 12)
```
MIDI 69 = A4 = 440 Hz by definition. Every semitone is a factor of 2^(1/12) ≈ 1.0595.

**Cents error**

A cent is 1/100th of a semitone — a fine-grained pitch accuracy unit:
```
cents = 1200 × log₂(detectedFreq / targetFreq)
```
Positive = sharp (too high), negative = flat (too low). A full semitone = 100 cents.

**Accuracy scoring**

| Cents off (absolute) | Grade |
|---|---|
| 0–25 | perfect |
| 26–50 | good |
| 51–100 | close |
| > 100 | miss |

Only `perfect` and `good` count as "correct" when recording attempts to the store.

**Interval arithmetic**

`addSemitones(note, n)` simply adds `n` to the MIDI number and converts back to a `Note`. This correctly handles octave wrapping (e.g. B4 + 1 semitone = C5).

---

### 2. Audio Synthesis (`src/utils/audioSynth.ts`)

Uses **Tone.js**, a high-level wrapper around the browser's Web Audio API.

**Singleton pattern**

The synth and reverb are module-level singletons — created once on first use and reused for every subsequent note. This avoids the overhead of spinning up new AudioContext nodes for every button click.

```ts
let synth: Tone.Synth | null = null
let reverb: Tone.Reverb | null = null

function getSynth(): Tone.Synth {
  if (!synth) { /* create once */ }
  return synth
}
```

**Piano-like sound design**

The synthesiser is configured to approximate a piano timbre without sample files:

- **Triangle wave oscillator** — softer harmonic content than sawtooth, brighter than sine. Sits between the two.
- **Envelope: attack 0.002s** — near-instant onset, like a piano hammer striking a string
- **Envelope: decay 1.4s** — the note fades over ~1.4 seconds as the string loses energy
- **Envelope: sustain 0.0** — drops to complete silence (real pianos do not sustain indefinitely)
- **Reverb (decay 1.8s, wet 25%)** — adds subtle room ambience to make the note feel more natural

**Why `Tone.start()` is called before every play**

Browsers block audio until the user has interacted with the page (a security policy). `Tone.start()` resumes the underlying AudioContext after user interaction. Calling it repeatedly is safe — it is a no-op if audio is already running.

---

### 3. Pitch Detection (`src/utils/pitchDetection.ts`)

**`PitchAnalyzer` class** wraps the browser's Web Audio API and the `pitchy` library.

**Setup (`start()`)**
1. Requests microphone access via `navigator.mediaDevices.getUserMedia`
2. Creates an `AudioContext` (the browser's audio processing graph)
3. Creates an `AnalyserNode` with `fftSize = 2048` — this is the sample window size
4. Connects the mic stream → AnalyserNode
5. Initialises pitchy's `PitchDetector` for the buffer size

**Detection (`detect()`)**
1. Calls `analyser.getFloatTimeDomainData(buffer)` — fills a 2048-element Float32Array with the raw audio waveform (values between -1 and 1)
2. Passes the buffer to pitchy's McLeod Pitch Method algorithm
3. Gets back `[frequency, clarity]` — frequency in Hz, clarity from 0 to 1
4. Filters: only returns `isValid = true` if clarity ≥ 0.9 AND frequency is in the human singing range (60–1500 Hz)

**Clarity threshold (0.9)**

Clarity measures how confident the algorithm is that the audio contains a clear pitch. Values below 0.9 typically indicate noise, silence, or a non-pitched sound (breath, consonants). Rejecting these prevents junk data from corrupting the median calculation.

**Cleanup (`stop()`)**

Disconnects the mic source, stops all audio tracks (releases the browser mic indicator), and closes the AudioContext. This prevents memory leaks and ensures the mic indicator disappears after recording.

---

### 4. Pitch Detection Hook (`src/hooks/usePitchDetection.ts`)

This is the React integration layer. It manages the recording lifecycle as React state so components can react to changes without knowing anything about Web Audio internals.

**State machine**

```
idle → recording → done
                 ↘ error
```

`startRecording(targetFreq, durationMs)`:
1. Resets all state, sets `state = 'recording'`
2. Starts the `PitchAnalyzer`
3. Runs a `requestAnimationFrame` loop calling `analyzer.detect()` every frame (~60 fps)
4. Appends valid frequency readings to `samplesRef` (a ref, not state — no re-renders per frame)
5. After `durationMs` (default 3000ms), stops the loop and analyzer
6. Takes the **median** of all valid samples — robust against outliers from voice wavering
7. Computes cents error and accuracy grade, sets `state = 'done'`

**Why `useRef` for samples, not `useState`**

Updating state 60 times per second would cause 60 re-renders per second, making the UI sluggish. `useRef` holds the growing array without triggering renders. The final median is computed once at the end and then put into state.

**Why median instead of mean**

If you sing a note and briefly crack or go sharp at the start, the mean would be pulled toward those outlier readings. The median takes the middle value of all readings sorted in order, so a small number of bad readings have no effect on the final result.

**Cleanup**

`useEffect(() => () => stopRecording(), [stopRecording])` ensures the mic is released if the user navigates away or the component unmounts mid-recording.

---

### 5. Adaptive Learning Store (`src/store/progressStore.ts`)

Built with **Zustand** using the `persist` middleware, which automatically serialises the store to `localStorage` under the key `'ear-training-progress'` and rehydrates it on page load.

**Data shape**

```ts
productionStats: Record<number, IntervalStats>   // keyed by semitones (1–12)
recognitionStats: Record<number, IntervalStats>  // separate tracking per mode
```

```ts
interface IntervalStats {
  semitones: number
  correct: number
  attempts: number
}
```

Production and recognition stats are tracked independently because being good at singing a Perfect 5th does not mean you are good at identifying one by ear, and vice versa.

**`recordAttempt(mode, semitones, correct)`**

Increments `attempts` by 1, increments `correct` by 1 if the answer was correct. Uses Zustand's `set` with an updater function for correct immutable updates.

**`getWeightedInterval(mode)`**

This is the adaptive algorithm. It assigns a weight to each interval (1–12) and picks one via weighted random selection.

Weight formula per interval:
```
if attempts === 0:  weight = 3          (unseen intervals get high priority)
else:               weight = max(0.2, 1 - accuracy) × 2 + 0.5
```

Where `accuracy = correct / attempts`.

- An interval with 0% accuracy → weight = `(1 - 0) × 2 + 0.5 = 2.5`
- An interval with 50% accuracy → weight = `(1 - 0.5) × 2 + 0.5 = 1.5`
- An interval with 100% accuracy → weight = `max(0.2, 0) × 2 + 0.5 = 0.9`

The `max(0.2, ...)` floor ensures even mastered intervals occasionally appear, preventing the user from completely forgetting them.

---

### 6. Page 1 — Interval Production (`src/pages/IntervalProductionPage.tsx`)

**Exercise lifecycle:**

```
newExercise()
  → getWeightedInterval('production')    picks interval based on weak spots
  → buildExercise(semitones)             picks random reference note (MIDI 52–64)
                                         computes target = reference + semitones
  → render: reference note shown, target shown as "?"

playReference()
  → playFrequency(reference.frequency)   plays the note
  → setPlayed(true)                      unlocks the record button

handleRecord()
  → startRecording(target.frequency, 3000ms)   3 second mic recording

[recording finishes automatically after 3 seconds]
  → state = 'done', accuracy and centsOff set

handleSubmit()
  → recordAttempt('production', semitones, correct)   saves to store
  → newExercise()                                     next round
```

The target note is hidden as "?" until after the user has played the reference — this prevents reading the answer before listening.

---

### 7. Page 2 — Interval Recognition (`src/pages/IntervalRecognitionPage.tsx`)

**Question modes** (randomly chosen 50/50 per exercise):
- `name-interval`: "What interval is played?" → choices show `P5 — Perfect 5th`
- `name-second-note`: "What is the second note?" → choices show note names like `G4`

**Distractor generation (`getDistractors`)**

Picks 3 random wrong answers from the remaining 11 intervals. Combined with the correct answer and shuffled, this gives 4 total choices.

**Answer recording**

`handleSelect` fires immediately on button click — no separate submit step. It records to the store and reveals the result in the same interaction, keeping the feedback loop tight.

---

### 8. Shared Components (`src/components/shared/`)

| Component | Props | Purpose |
|---|---|---|
| `NoteDisplay` | `label`, `note`, `sublabel?`, `highlight?` | Circular badge showing a note name. Glows indigo when `highlight` is true. |
| `AccuracyBadge` | `accuracy`, `centsOff` | Coloured pill showing Perfect/Good/Close/Miss and the raw cents deviation. |
| `MicWaveform` | `active` | 12 vertical bars that animate with CSS keyframes when `active`. Purely decorative. |
| `ProgressStats` | `stats`, `title` | Grid of per-interval accuracy bars. Only renders intervals with at least one attempt. Bar colour: green ≥80%, amber ≥50%, red <50%. |

---

## Key Algorithms Explained

### MIDI and Frequency Conversion

The Western chromatic scale has 12 notes per octave. MIDI assigns each note an integer from 0–127. The relationship between MIDI and frequency is:

```
f(n) = 440 × 2^((n - 69) / 12)
```

- `n = 69` → A4 → 440 Hz (the standard tuning reference)
- `n = 70` → A#4 → 466.16 Hz (one semitone = multiply by 2^(1/12))
- `n = 81` → A5 → 880 Hz (one octave = multiply by 2)

The inverse (frequency to MIDI) uses logarithm:
```
n = 69 + 12 × log₂(f / 440)
```

### Cents Error

A cent is 1/100th of a semitone. It is the standard unit for measuring tuning accuracy:

```
cents = 1200 × log₂(detected / target)
```

Examples:
- You sing 440 Hz, target is 440 Hz → 0 cents (Perfect)
- You sing 450 Hz, target is 440 Hz → ~38.9 cents sharp (Good)
- You sing 466 Hz (a full semitone sharp) → 100 cents (Miss)

### Pitch Detection Pipeline

```
Microphone audio stream
    ↓
AudioContext (44100 samples/sec)
    ↓
AnalyserNode (FFT size 2048, ~46ms window)
    ↓
getFloatTimeDomainData() → Float32Array of 2048 waveform samples
    ↓
pitchy (McLeod Pitch Method) → [frequency, clarity]
    ↓
Filter: clarity ≥ 0.9 AND 60 Hz ≤ frequency ≤ 1500 Hz
    ↓
Collect valid readings at ~60fps for 3 seconds
    ↓
Median of all valid readings
    ↓
centsError(median, targetFreq) → accuracy grade
```

The McLeod Pitch Method works by computing the normalised autocorrelation of the signal — comparing the waveform to delayed copies of itself — and finding the dominant periodicity. It is accurate and robust for real-world voice input.

### Weighted Random Interval Selection

Given weights `[w₁, w₂, ..., w₁₂]` for intervals 1–12:

1. Sum all weights: `total = Σwᵢ`
2. Pick a random number `r` in `[0, total)`
3. Walk through weights, subtracting each from `r` until `r ≤ 0`
4. Return the current interval

This produces a distribution where each interval `i` is chosen with probability `wᵢ / total`. An unseen interval (weight 3) is roughly 3.3× more likely to appear than a mastered one (weight 0.9).

---

## Testing

Tests live in `src/test/`. The setup file (`setup.ts`) mocks three browser APIs unavailable in jsdom:

- **`AudioContext`** — replaced with a stub that returns mock objects
- **`navigator.mediaDevices`** — `getUserMedia` returns a mock stream. Only `mediaDevices` is patched; `navigator.userAgent` is preserved because React 19 reads it internally at startup.
- **`tone`** — fully mocked module. `Synth` is implemented as a real constructor function (not an arrow function) because `new` requires a constructor.

| File | Tests | What is covered |
|---|---|---|
| `musicTheory.test.ts` | 24 | All math: frequency conversion, note building, interval arithmetic, cents error, scoring |
| `progressStore.test.ts` | 6 | `recordAttempt` mutations, `getWeightedInterval` output range, `resetProgress` |
| `audioSynth.test.ts` | 3 | All three play functions resolve without throwing |
| `components.test.tsx` | 8 | NoteDisplay renders props correctly, AccuracyBadge labels, ProgressStats empty/filled states |

---

## Important Implementation Notes

**`import type` is required for interfaces**

Vite's dev server serves native ES modules to the browser. TypeScript interfaces are erased at compile time and do not exist at runtime. Importing an interface with a plain `import { X }` causes a browser runtime crash:

```
SyntaxError: The requested module '...' does not provide an export named 'X'
```

Always use `import type { InterfaceName }` for TypeScript-only types. The project has `verbatimModuleSyntax: true` in `tsconfig.app.json` which enforces this at the TypeScript compiler level.

**Synth is a singleton**

The Tone.js synth is created once and reused. Creating a new synth per note would create a new AudioContext node each time, which browsers limit and eventually refuse. The singleton also lets the reverb tail carry over naturally between notes.

**Progress is per-browser**

All progress is stored in the browser's `localStorage` under the key `ear-training-progress`. Clearing site data or switching browsers resets all progress. There is no server-side persistence.

**Reference notes are in MIDI range 52–64**

This corresponds roughly to E3–E4, chosen to sit comfortably in most adult singing ranges. The target note is always above the reference by the interval's semitone count, keeping exercises within a reachable range.
