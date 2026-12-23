# IntervAI — FastAPI Backend

## Quick Start

### 1. MySQL Setup
```sql
CREATE DATABASE intervai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'intervai'@'localhost' IDENTIFIED BY 'yourpassword';
GRANT ALL PRIVILEGES ON intervai.* TO 'intervai'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Environment
```bash
cp .env.example .env
# Edit .env with your values
```

`.env` values:
```
DATABASE_URL=mysql+pymysql://USER:PASSWORD@localhost:3306/intervai
SECRET_KEY=generate-a-random-32-char-string-here
OPENAI_API_KEY=sk-your-openai-api-key
```

Generate SECRET_KEY:
```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

### 3. Install & Run
```bash
pip install -r requirements.txt
python -m alembic -c alembic.ini upgrade head
uvicorn app.main:app --reload --port 8000
```

Apply migrations explicitly before starting the backend. Application startup
does not create tables or modify the schema.

### 4. Create Admin User
After first run, update a user's role directly in MySQL:
```sql
UPDATE users SET role='admin' WHERE email='your@email.com';
```

---

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | — | Register new user |
| POST | `/auth/login` | — | Login (form-data) |
| GET | `/auth/me` | JWT | Current user info |
| POST | `/interviews/create` | JWT | Start new session |
| GET | `/interviews/history` | JWT | Past sessions |
| GET | `/interviews/{id}` | JWT | Session details |
| GET | `/interviews/{id}/question` | JWT | Next question |
| POST | `/interviews/{id}/answer` | JWT | Submit audio answer |
| POST | `/interviews/{id}/end` | JWT | End session + compute scores |
| GET | `/results/{id}` | JWT | Score breakdown |
| GET | `/results/{id}/transcript` | JWT | Full Q&A transcript |
| GET | `/results/{id}/pdf` | JWT | PDF report download |
| GET | `/users/profile` | JWT | Get profile |
| PUT | `/users/profile` | JWT | Update profile |
| GET | `/users/progress` | JWT | Progress + streak + domains |
| GET | `/admin/stats` | Admin | Platform stats |
| GET | `/admin/users` | Admin | All users |
| GET | `/admin/health` | Admin | System health |

Interactive docs: http://localhost:8000/docs
