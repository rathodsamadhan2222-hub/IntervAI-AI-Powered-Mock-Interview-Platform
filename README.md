# IntervAI — AI-Powered Mock Interview Platform

IntervAI is an AI-assisted interview practice platform for software engineering candidates. It brings spoken interview practice, coding assessments, resume-based preparation, and session feedback into one workspace.

The application combines a React frontend with a FastAPI backend and a MySQL database. AI services support question generation, answer evaluation, and resume analysis.

## Project Overview

Preparing for technical interviews often means switching between separate tools for mock interviews, coding practice, resume review, and progress tracking. IntervAI brings these activities together in a single workflow:

1. Choose an interview domain and difficulty.
2. Practise spoken interview questions and receive AI-generated feedback.
3. Complete a coding round with an in-browser editor and code evaluation.
4. Review scores, transcripts, integrity events, and session reports.
5. Upload a resume to build a structured profile and practise resume-based questions.

IntervAI is an actively developed project. Feature availability depends on the configured database and AI provider credentials.

## Features

The feature list below reflects the current application structure and implemented workflows.

- **Authentication and account sessions:** Email/password registration and login, Google sign-in integration, protected routes, access-token refresh, refresh-token rotation, and logout.
- **Interview setup:** Create practice sessions by domain, difficulty, and question count.
- **AI-assisted spoken interviews:** Generate interview questions, capture spoken responses through browser speech recognition, evaluate answers, and provide feedback.
- **Coding assessments:** Generate coding questions, edit solutions in a Monaco-based editor, run visible test cases, submit the coding round, and review evaluation results.
- **Resume analysis:** Upload PDF or DOCX resumes, extract a structured candidate profile, and review skills, projects, strengths, and improvement areas.
- **Resume-based interviews:** Generate interview questions using the candidate's parsed resume profile.
- **Dashboard and history:** Review interview activity, performance summaries, progress, and previous sessions.
- **Performance reporting:** View evaluation dimensions, transcripts, coding results, and downloadable PDF reports.
- **Integrity monitoring:** Record interview-session integrity events and review warning history and integrity scores.
- **Profile and administration:** Manage candidate profile information and provide administrator-facing platform views.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, Vite |
| Styling and UI | Tailwind CSS, custom CSS, Framer Motion |
| Routing and API requests | React Router, Axios |
| Coding editor | Monaco Editor |
| Charts and visualization | Recharts, Chart.js |
| 3D and motion | Three.js, React Three Fiber, Drei, GSAP |
| Backend | Python, FastAPI, Uvicorn |
| Database and ORM | MySQL 8, SQLAlchemy |
| Database migrations | Alembic |
| Validation and settings | Pydantic, pydantic-settings |
| Authentication | JWT access and refresh tokens, password hashing, Google OAuth integration |
| AI integrations | OpenRouter-compatible AI services, OpenAI integrations, Google Gemini integration |
| Resume and report processing | PyMuPDF, ReportLab |

Dependency versions are declared in `intervai-backend/requirements.txt`, `intervai-backend/requirements-dev.txt`, and `intervai-frontend/package.json`.

## Architecture

The React application communicates with the FastAPI REST API over HTTP. The backend validates requests, authenticates protected operations, runs application services, and reads or writes application data through SQLAlchemy and MySQL. AI integrations are called by backend services; provider credentials must remain on the backend.

```mermaid
flowchart LR
    Candidate["Candidate browser"]
    React["React + Vite frontend"]
    API["FastAPI REST API"]
    Auth["Authentication and authorization"]
    Services["Application services"]
    AI["AI providers"]
    DB[("MySQL database")]
    Files["Resume uploads and PDF reports"]

    Candidate --> React
    React -->|"HTTP / JSON / multipart"| API
    API --> Auth
    Auth --> Services
    Services <--> DB
    Services <--> AI
    Services <--> Files
```

### Repository Layout

```text
.
├── Screenshots/                 # Product screenshots
├── intervai-backend/
│   ├── app/
│   │   ├── core/                 # Configuration, database, security, middleware
│   │   ├── models/               # SQLAlchemy models
│   │   ├── routers/              # Auth, interviews, coding, resume, integrity, results
│   │   ├── schemas/              # Request and response schemas
│   │   ├── services/             # AI, evaluation, resume, and coding services
│   │   └── main.py               # FastAPI application entry point
│   ├── alembic/                  # Database migration scripts
│   ├── tests/                    # Backend automated tests
│   ├── .env.example
│   ├── alembic.ini
│   └── requirements.txt
├── intervai-frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/           # Reusable interface components
│   │   ├── context/              # Authentication and integrity contexts
│   │   ├── hooks/                # Camera, face detection, timers, integrity
│   │   ├── pages/                # Landing, dashboard, interview, coding, results
│   │   ├── services/             # Frontend API services
│   │   └── App.jsx
│   ├── .env.example
│   └── package.json
└── README.md
```

## Installation and Setup

### Prerequisites

- Python 3.11 or newer.
- MySQL 8.0 or newer.
- Node.js and npm compatible with the frontend dependencies.
- Git.
- API credentials for the AI provider integrations you intend to use.
- A Google OAuth client ID if Google sign-in is enabled.

### 1. Clone the repository

```bash
git clone https://github.com/rathodsamadhan2222-hub/IntervAI-AI-Powered-Mock-Interview-Platform.git
cd IntervAI-AI-Powered-Mock-Interview-Platform
```

### 2. Configure MySQL

Create a database and a dedicated local development user:

```sql
CREATE DATABASE intervai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER 'intervai_user'@'localhost'
  IDENTIFIED BY 'replace_with_a_strong_password';

GRANT ALL PRIVILEGES ON intervai.* TO 'intervai_user'@'localhost';
FLUSH PRIVILEGES;
```

Use your own database username and password in the backend environment file. If the password contains URL-reserved characters, URL-encode them in `DATABASE_URL`.

### 3. Configure and install the backend

Open a terminal in the repository root:

```bash
cd intervai-backend
```

Create and activate a virtual environment:

```bash
# Windows PowerShell
python -m venv venv
.\venv\Scripts\Activate.ps1

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements-dev.txt
```

Create your local environment file from the example:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Edit `.env` and configure the values for your environment:

```dotenv
DATABASE_URL=mysql+pymysql://intervai_user:your_password@localhost:3306/intervai
SECRET_KEY=replace_with_a_random_secret_of_at_least_64_characters
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080
OPENROUTER_API_KEY=your_openrouter_api_key
UPLOAD_DIR=uploads
CORS_ORIGINS=http://localhost:5173
ENVIRONMENT=development
```

Generate a suitable secret key with:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

The application validates that `SECRET_KEY` contains at least 64 characters and is not the example placeholder. Configure any additional provider credentials required by the AI features you enable (for example, `OPENAI_API_KEY`, `OPENAI_DIRECT_API_KEY`, `GEMINI_API_KEY`, or `GOOGLE_CLIENT_ID`). Do not commit your real `.env` file or expose backend credentials through frontend `VITE_*` variables.

Apply database migrations before starting the API:

```bash
python -m alembic -c alembic.ini upgrade head
```

Start the backend:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The API root is available at `http://localhost:8000/`. Interactive API documentation is available at `http://localhost:8000/docs` in development; documentation routes are disabled in production.

### 4. Configure and run the frontend

Open a second terminal in the repository root:

```bash
cd intervai-frontend
npm install
```

Create the local environment file:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Set the backend URL in `.env`:

```dotenv
VITE_API_URL=http://localhost:8000
VITE_APP_NAME=IntervAI
VITE_APP_VERSION=1.0.0
VITE_DEBUG_API=false
```

Start the frontend development server:

```bash
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

### Local Development URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| API health/root | http://localhost:8000/ |
| Interactive API docs (development only) | http://localhost:8000/docs |

Run the backend and frontend in separate terminals. Make sure the frontend origin is included in the backend `CORS_ORIGINS` setting.

## Main API Route Groups

The backend registers the following route groups. Most candidate-specific operations require a valid access token.

| Route group | Purpose |
|---|---|
| `/auth` | Registration, login, Google authentication, token refresh, current user, logout |
| `/interviews` | Interview session creation, questions, answers, history, and session completion |
| `/interviews/{session_id}/coding` | Coding question generation, execution, submission, and coding-round completion |
| `/interviews/{session_id}/integrity` | Integrity event recording and report retrieval |
| `/results` | Session scores, transcript, and PDF report |
| `/resume` | Resume upload, parsed profile, profile updates, and resume-based interviews |
| `/users` | Candidate profile and progress information |
| `/admin` | Administrator statistics, user management, and health information |

For exact request and response schemas, use the development API documentation at `/docs`.

## Testing and Quality

### Backend tests

From `intervai-backend`, with the virtual environment activated:

```bash
pytest -q
```

The latest recorded local backend regression run completed with **38 passed and 2 skipped**. The skipped tests are opt-in MySQL integration tests and require a separately configured disposable test database; a skipped test is not a passing integration test.

### Frontend checks

From `intervai-frontend`:

```bash
npm run lint
npm test
npm run build
```

The latest recorded frontend verification completed with lint passing, **4 tests passing**, and a successful production build.

These results describe the recorded local test runs. They are not a claim that every browser workflow, AI-provider integration, or production deployment has been independently verified.

## Screenshots and Demonstration

The repository includes product screenshots in the `Screenshots/` directory.

### Landing Page
![IntervAI landing page](Screenshots/Landing%20page%201.png)

### Dashboard
![IntervAI dashboard](Screenshots/Dashboard.png)

### Interview Setup
![Interview setup](Screenshots/Setup%20interview.png)

### Live Interview
![Live interview](Screenshots/Interview.png)

### Coding Round
![Coding round](Screenshots/Coding%20round.png)

### Results and Review
![Interview review](Screenshots/Review.png)

### Integrity Monitoring
![Integrity monitoring](Screenshots/Integrity%20test.png)

A deployed live demonstration URL is not currently documented.

## Security Notes

- Keep backend secrets and provider API keys in the backend `.env` file or a secure deployment secret manager.
- Never commit real environment files, database credentials, OAuth secrets, or API keys.
- Use HTTPS and production-appropriate CORS origins when deploying.
- Access tokens are short-lived; refresh tokens are rotated and tracked server-side. Reuse detection revokes the associated refresh-token family.
- Apply Alembic migrations deliberately before deploying a new backend version.
- Keep the API documentation endpoints disabled in production, as configured by the application environment.
- Integrity monitoring provides session signals; it should not be treated as a definitive or infallible determination of candidate behavior.

## Known Limitations

- AI-generated questions, answer evaluation, resume analysis, and coding evaluation depend on external provider availability, credentials, and usage limits.
- MySQL integration tests are opt-in and were skipped in the latest recorded default test run; run them against a dedicated disposable test database before relying on those integration guarantees.
- Local lint, unit tests, and build checks do not replace end-to-end browser testing or production deployment verification.
- Camera, face-detection, and speech-recognition capabilities depend on browser permissions, device availability, and browser support.
- No deployed production demo URL is currently provided in this repository.

## Project Status and Author

**Status:** Active development.

**Project:** IntervAI — AI-Powered Mock Interview Platform

**Author:** Samadhan Rathod

---

If you find a problem, please open an issue in the repository with steps to reproduce it and relevant, non-sensitive logs.
