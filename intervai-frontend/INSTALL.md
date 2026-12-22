# IntervAI Frontend — Installation

## Prerequisites
- Node.js 18+
- npm 9+

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — set VITE_API_URL to your backend URL

# 3. Run dev server
npm run dev
# → http://localhost:5173

# 4. Production build
npm run build
npm run preview   # preview the production build locally
```

## Environment variables (.env)
| Variable | Default | Required |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | ✅ |
| `VITE_APP_NAME` | `IntervAI` | No |
| `VITE_APP_VERSION` | `1.0.0` | No |
| `VITE_DEBUG_API` | `false` | No |

Set `VITE_DEBUG_API=true` to log every API request/response with timing.

## Project structure
```
src/
├── App.jsx                    # Router + AuthProvider
├── main.jsx                   # Entry point
├── index.css                  # Tailwind + global styles
├── context/
│   └── AuthContext.jsx        # JWT auth state machine
├── components/
│   ├── ProtectedRoute.jsx     # Route guard (booting/idle/authed/admin)
│   ├── Sidebar.jsx            # Navigation sidebar
│   └── ToastProvider.jsx      # react-hot-toast config
├── hooks/
│   ├── useToast.js            # Toast helpers with dedup + status mapping
│   └── useRetry.js            # Exponential back-off retry hook
├── services/
│   ├── api.js                 # Axios instance: JWT, refresh queue, interceptors
│   ├── authService.js         # register / login / getMe / logout
│   ├── userService.js         # getProfile / updateProfile / getProgress
│   ├── interviewService.js    # Full interview lifecycle + PDF + chart helpers
│   ├── dashboardService.js    # Composite dashboard data loader
│   └── adminService.js        # Admin stats / users / health
└── pages/
    ├── LandingPage.jsx
    ├── AuthPage.jsx           # Login + Register (tabbed)
    ├── Dashboard.jsx
    ├── InterviewSetup.jsx     # 3-step wizard
    ├── LiveInterview.jsx      # Recording state machine
    ├── Results.jsx            # Scores + transcript + history tabs
    ├── Profile.jsx
    └── AdminPanel.jsx
```
