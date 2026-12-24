# Inclusive Accessibility Companion

An inclusive, responsive, local-first accessibility web application designed to make digital experiences more accessible for people with diverse accessibility needs.


#features

- **Personalized Onboarding:** Four-step onboarding process with a versioned, 14-field accessibility profile.
- **Local-First Persistence:** Instantly saves accessibility preferences in browser `localStorage` using `inclusive_companion_profile_v1`.
- **Personalized Accessibility Settings:** Customizable themes, typography, contrast, spacing, motion, and touch targets.
- **AI Accessibility Assistant:** Provides accessibility-focused conversational assistance.
- **Image Description:** Uses Gemini to generate descriptions of uploaded images.
- **Text Simplification:** Converts complex text into simpler, easier-to-understand language.
- **Captions Support:** Provides caption-related accessibility features.
- **Communication Cards:** Helps users communicate through predefined visual messages.
- **Mobility Quick Actions:** Provides quick access to useful accessibility controls.
- **SOS Support:** Includes a local emergency sound feature.
- **Gemini AI Integration:** Powers the assistant, text simplification, and image description when configured.
- **Offline Fallbacks:** Provides deterministic local alternatives when the backend or Gemini API is unavailable.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Backend | Python, FastAPI |
| Validation | Pydantic |
| AI Integration | Google Gemini API |
| SDK | Official Google GenAI Python SDK |
| Storage | Browser localStorage |

## 📋 Prerequisites

Ensure the following are installed:

- Python 3.11 or later
- Node.js 18 or later
- npm
- Google Gemini API key (optional, for AI-powered features)

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd inclusive-accessibility-companion
```

### 2. Backend Setup

**Windows (PowerShell)**

```powershell
cd backend

py -3.11 -m venv .venv

.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt

Copy-Item .env.example .env
```

**macOS / Linux**

```bash
cd backend

python3.11 -m venv .venv

source .venv/bin/activate

pip install -r requirements.txt

cp .env.example .env
```




### 3. Start the Backend

From the `backend` directory, run:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend API:

`http://127.0.0.1:8000`

Interactive API documentation:

`http://127.0.0.1:8000/docs`

### 4. Frontend Setup

Open a second terminal:

```bash
cd frontend

npm install

npm run dev
```

Open the Vite development URL:

`http://localhost:5173`

### 5. Production Build

To create and preview the production frontend build:

```bash
npm run build

npm run preview
```

## 🔌 API Endpoints

The FastAPI backend currently exposes the following endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Checks backend health and Gemini configuration |
| POST | `/api/assistant/chat` | Accessibility-focused AI assistant |
| POST | `/api/simplify/` | Simplifies text and splits complex sentences |
| POST | `/api/vision/describe` | Generates descriptions of uploaded images |

## 👤 Accessibility Profile

The application maintains a versioned accessibility profile containing exactly 14 preference fields.

| Preference | Description |
|---|---|
| `theme` | Application theme |
| `fontFamily` | Preferred font family |
| `fontScale` | Font scaling |
| `letterSpacing` | Character spacing |
| `lineHeight` | Text line height |
| `contrastMode` | Contrast preferences |
| `reducedMotion` | Motion reduction setting |
| `touchTargetSize` | Interactive element size |
| `audioSpeed` | Audio playback speed |
|
