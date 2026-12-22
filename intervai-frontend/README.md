# IntervAI — Frontend (React + Vite)

## Pages
| Route | Page | Auth |
|---|---|---|
| `/` | Landing Page | Public |
| `/login` | Sign In | Public |
| `/register` | Sign Up | Public |
| `/dashboard` | Dashboard | ✅ Required |
| `/setup` | Interview Setup Wizard | ✅ Required |
| `/interview/:sessionId` | Live Interview | ✅ Required |
| `/results` | Results History | ✅ Required |
| `/results/:sessionId` | Session Results | ✅ Required |
| `/profile` | User Profile | ✅ Required |
| `/admin` | Admin Panel | ✅ Admin only |

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Create .env file
cp .env.example .env
# Set VITE_API_URL=http://localhost:8000

# 3. Run dev server
npm run dev

# 4. Build for production
npm run build
```

## Backend API Expected Endpoints

### Auth
- `POST /auth/register` — { name, email, password }
- `POST /auth/login` — form-data { username, password }
- `GET  /auth/me` — returns user info

### Interviews
- `POST /interviews/create` — { domain, difficulty, question_count }
- `GET  /interviews/:id` — session info
- `GET  /interviews/:id/question` — next question
- `POST /interviews/:id/answer` — multipart: audio file + duration
- `POST /interviews/:id/end` — end session
- `GET  /interviews/history` — all past sessions

### Results
- `GET /results/:id` — scores object
- `GET /results/:id/transcript` — questions + answers
- `GET /results/:id/pdf` — PDF blob

### Users
- `GET  /users/profile`
- `PUT  /users/profile` — { name, email }
- `GET  /users/progress` — stats + domain breakdown

### Admin
- `GET /admin/stats`
- `GET /admin/users`
- `GET /admin/health`
