# Frontend (Next.js)

Yeh `frontend/` folder pure Next.js project ko hold karta hai — UI, components, lib, models, aur internal API routes. Pehle yeh `worksheet-platform/` me tha; ab rename hoke yahaan aa gaya.

## Run

```bash
cd frontend
npm install
npm run dev          # http://localhost:3000
```

## Standalone Backend Use Karna

Agar standalone `../backend` server (Express, GET /api/users etc.) use karna ho, `.env.local` me add karo:

```
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Client me:
```ts
const API = process.env.NEXT_PUBLIC_API_URL
const res = await fetch(`${API}/api/users`)
```

## Source Layout

```
src/
├── app/                 # Next.js App Router (pages + /api routes)
│   ├── admin/  creator/  teacher/  ws/  speak/  dashboard/  login/  setup/
│   └── api/             # auth, ai, admin, analytics, worksheets, submissions, speech-*
├── components/
│   ├── editor/  solver/  speech/  dashboard/  landing/  ui/
├── lib/                 # auth, mongodb, security, rateLimit, speechAnalyzer, …
├── models/              # User, Worksheet, Submission, SpeechAssignment, SpeechSubmission
└── types/
```
