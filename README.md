# Nurturland InclusionTech demonstration

An original, responsive learning platform concept built around the confirmed Nurturland pillars: **Learn, Shop, Connect**. The product adds browser-native speech tools, an interactive maths assistant, and a parent-managed learning passport. The supplied reference demo URL was not accessible; this project does not claim to reproduce its original design or unverified services.

## Implementation plan and structure

1. Establish a dependency-free JavaScript application with hash-based client routing and a small Node static server.
2. Add family account flows, age-specific learning activities, and maths lessons.
3. Connect browser speech, activity completion, saved family notes, and goals to the passport.
4. Add clearly labeled illustrative Shop and Connect sections, responsive styling, and Vercel configuration.

```text
.
├── index.html
├── package.json
├── vercel.json
├── src/
│   ├── data.js       # Age groups, sample activities, maths topics, demo shop ideas
│   ├── helpers.js    # Escaping and display helpers
│   ├── main.js       # Routes, form actions, speech and learning interactions
│   ├── store.js      # Local demo accounts and passport persistence
│   ├── style.css     # Responsive design system and application styles
│   └── views.js      # Landing, dashboard and pillar views
└── README.md
```

## Run locally

Requirements: Node.js 20+ and npm. The application has no external npm dependencies.

```sh
npm run dev
```

Open the local URL printed by Vite. Create a family space to use the dashboard. The app has exactly two selectable age groups: **2–9 years** and **10–12 years**.

## What works in this demo

- **Learn:** age-filtered activities, typed or multiple-choice answers, retries, speech recognition when available, browser read-aloud controls, and completion recording.
- **Maths assistant:** age-filtered topics across counting, operations, patterns, shapes, fractions, and measurement; Learn, Practice, and untimed Challenge modes; worked examples, visual cues, hints, immediate feedback, retries, speech input/output, and passport entries.
- **Learning passport:** child profile and notes, interests and preferences, activity and maths history, unique practised skills, goals, and saved family ideas. Information is generated from the current demo account’s activity.
- **Shop:** sample categories and illustrative demo ideas only. Saving an idea stores it in the local family space; no real product, inventory, checkout, or payment is connected.
- **Connect:** illustrative family reflection prompts only. Saved prompts are stored in the local family space; no real professionals, appointments, directory, or support service are represented.
- **Speech:** `SpeechSynthesis` and `SpeechRecognition`/`webkitSpeechRecognition` are used when the browser supports them. Speech answers can be reviewed and edited before submission. Typing remains available. Microphone access generally requires HTTPS or localhost and user permission.
- Responsive public landing page, parent dashboard, compact mobile navigation, and accessible labels/status updates.

## Persistence and security boundary

This is a **frontend demonstration**, not a hosted multi-user service. Accounts, password hashes, profile notes, goals, saved ideas, and progress are stored in the current browser’s `localStorage`. Data does not sync to another device, is not backed up, and can be removed by clearing browser storage. The locally hashed password is not a substitute for production authentication. Do not enter sensitive or identifying child information.

No backend, shared database, external AI service, paid API, product checkout, or professional directory is implemented. A production multi-user version should add a hosted API and database, secure authentication and authorization, consent and retention controls, and appropriate privacy and security review before storing real family or child data. Keep provider credentials and service endpoints in Vercel environment variables; none are needed by this demo.

## Build and Vercel

```sh
npm run build
npm run preview
```

To deploy: import the repository into Vercel, select **Other**, leave the root directory at the project root, set the build command to `npm run build`, and the output directory to `dist`. No environment variables are required for the local demo. `vercel.json` rewrites application routes to `index.html` for the client-side router. Add a backend separately before treating this as a shared production service.

## Design and content notes

Visual direction is original: warm paper, botanical greens, soft muted learning colors, clear sans-serif typography, and calm layouts. Publicly available information verified for this task supports the InclusionTech concept and the Learn, Shop, Connect pillars. Demo shop ideas and family prompts are explicitly illustrative and must not be read as actual Nurturland offerings.
