# IntervAI Backend — Installation

## Prerequisites
- Python 3.11+
- MySQL 8.0+
- OpenAI API key (GPT-4o + Whisper)

## Setup

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Create MySQL database
mysql -u root -p
```
```sql
CREATE DATABASE intervai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'intervai_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON intervai.* TO 'intervai_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```
```bash
# 3. Configure environment
cp .env.example .env
# Edit .env — fill in DATABASE_URL, SECRET_KEY, OPENAI_API_KEY

# Generate SECRET_KEY:
python -c "import secrets; print(secrets.token_hex(32))"

# 4. Apply database migrations explicitly
python -m alembic -c alembic.ini upgrade head

# 5. Run server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# API docs (development only):
# → http://localhost:8000/docs
```

## Environment variables (.env)
| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | `mysql+pymysql://USER:PASSWORD@localhost:3306/intervai |
| `SECRET_KEY` | ✅ | 32+ char random hex |
| `ALGORITHM` | No | `HS256` (default) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | `10080` = 7 days |
| `OPENAI_API_KEY` | ✅ | `sk-...` |
| `UPLOAD_DIR` | No | `uploads/audio` |
| `CORS_ORIGINS` | ✅ | Comma-separated frontend URLs |
| `ENVIRONMENT` | No | `development` or `production` |

> **Note:** `/docs` and `/redoc` are hidden when `ENVIRONMENT=production`.
> Apply migrations before starting the backend. Application startup does not
> create tables or modify the schema.

## Create admin user
After registering your account via the frontend:
```sql
UPDATE users SET role='admin' WHERE email='your@email.com';
```

## API endpoints
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | — | Register → JWT |
| POST | `/auth/login` | — | Login (form-data) → JWT |
| GET | `/auth/me` | JWT | Current user |
| POST | `/auth/refresh` | — | Refresh token |
| POST | `/interviews/create` | JWT | Create session + GPT-4o questions |
| GET | `/interviews/history` | JWT | All past sessions |
| GET | `/interviews/{id}` | JWT | Session details |
| GET | `/interviews/{id}/question` | JWT | Next unanswered question |
| POST | `/interviews/{id}/answer` | JWT | Submit audio → Whisper → GPT-4o |
| POST | `/interviews/{id}/end` | JWT | Aggregate scores |
| GET | `/results/{id}` | JWT | 5-dimension scores |
| GET | `/results/{id}/transcript` | JWT | Full Q&A + feedback |
| GET | `/results/{id}/pdf` | JWT | PDF report blob |
| GET | `/users/profile` | JWT | Get profile |
| PUT | `/users/profile` | JWT | Update profile |
| GET | `/users/progress` | JWT | Stats + domain breakdown |
| GET | `/admin/stats` | Admin | Platform stats |
| GET | `/admin/users` | Admin | All users |
| GET | `/admin/health` | Admin | System health check |
