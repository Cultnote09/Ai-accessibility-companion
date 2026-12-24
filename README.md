# Inclusive Accessibility Companion

A local-first, responsive accessibility web application built with React 18, Vite, Tailwind CSS, Lucide React, FastAPI, Pydantic, and the official Google GenAI Python SDK.

## Features

- Four-step onboarding and a versioned, 14-field accessibility profile.
- Instant browser persistence using `inclusive_companion_profile_v1`.
- Global theme, typography, contrast, spacing, motion, and touch-target preferences.
- Assistant, image description, text simplification, captions, communication cards, mobility quick actions, and SOS support.
- Gemini-powered assistant, simplifier, and image description when configured.
- Deterministic offline fallbacks when the API is unavailable or Gemini is not configured.
- No account or database required.

## Requirements

- Python 3.11+
- Node.js 18+
- npm

## Backend setup (Windows PowerShell)

```powershell
cd inclusive-accessibility-companion/backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env and set GEMINI_API_KEY if you want Gemini features.
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

## Backend setup (macOS/Linux)

```bash
cd inclusive-accessibility-companion/backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and set GEMINI_API_KEY if you want Gemini features.
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The API reads `GEMINI_API_KEY` and `GEMINI_MODEL` from the environment or `backend/.env`. The example model is configurable; check the models enabled for your Google AI project and change `GEMINI_MODEL` if needed. Never commit `.env`.

API documentation: http://127.0.0.1:8000/docs

## Frontend setup

Open a second terminal:

```bash
cd inclusive-accessibility-companion/frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173).

Production build:

```bash
npm run build
npm run preview
```

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend status and Gemini configuration |
| POST | `/api/assistant/chat` | Accessibility assistant |
| POST | `/api/simplify/` | Plain-language rewrite and sentence split |
| POST | `/api/vision/describe` | Multipart image description |

## Accessibility profile

The persisted JSON object has exactly 14 preference keys:

`theme`, `fontFamily`, `fontScale`, `letterSpacing`, `lineHeight`, `contrastMode`, `reducedMotion`, `touchTargetSize`, `audioSpeed`, `dwellTapEnabled`, `dwellTapDuration`, `readingAssistEnabled`, `captionsEnabled`, `voiceAssistEnabled`.

Storage key: `inclusive_companion_profile_v1`.

## Offline behavior

The frontend starts even if FastAPI is unavailable. API calls fall back to deterministic local behavior. Image descriptions are not fabricated offline: the UI explicitly says that image contents were not analyzed. Speech recognition and speech synthesis depend on browser support and permissions. Google Fonts are optional and system font fallbacks are provided.

For installable offline/PWA support, add a service worker and web app manifest in a future iteration. The current app's core UI and profile are local-first, but Vite development mode is not a complete offline PWA.

## Privacy and safety

- Profile settings are stored in browser localStorage. They are not encrypted and may be removed when browser data is cleared.
- When Gemini is configured, assistant messages, simplification text, or uploaded images are sent to Google's Gemini API. Obtain informed user consent and review Google's applicable terms/privacy documentation before deploying this for real users.
- Camera, microphone, and location access require browser permission.
- SOS only plays a local sound. It does not contact emergency services or send location automatically.
- Do not use this app as the sole emergency communication channel.

## Accessibility verification

The project uses semantic landmarks, labels, keyboard-operable controls, visible focus styles, dialog semantics, live regions, responsive layouts, and reduced-motion styling. This is an implementation baseline, not a certification. Before release, test manually with keyboard-only navigation and screen readers, validate color contrast, test 200% zoom and 320 CSS-pixel reflow, and run an automated checker such as axe-core.

## Known limitations

- Speech recognition availability and accuracy vary by browser and language.
- Browser speech synthesis voices vary by operating system.
- Gemini model availability depends on the Google AI project and may change. Set `GEMINI_MODEL` to a model available to your account.
- The offline simplifier uses simple substitutions and is not equivalent to semantic AI rewriting.
- The offline vision fallback reports that analysis is unavailable rather than inventing image contents.
- Geolocation is requested only after the user selects the location action.
- Dwell interaction is a basic pointer-hold implementation; it should be usability-tested with intended users before production.

## Future work

- Service worker and installable PWA.
- Supabase authentication and optional cross-device sync.
- More extensive automated accessibility tests.
- User research with people with varied access needs.
- Consent flows and configurable data-retention controls for AI requests.
- Improved dwell interaction and switch-device support.
