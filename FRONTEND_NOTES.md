# Frontend (Next.js) — Pure Client

Yeh frontend ab **sirf consumer** hai. Database, auth secrets, Cloudinary keys — kuch bhi yahan nahi hai. Sab kuch backend (senior ke server) pe live hai aur frontend usko HTTP se call karta hai.

## Environment (sirf 2 vars)

`.env.local`:
```
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=https://worksheet-omega.vercel.app
```

Senior jab backend ka final URL dega, bas `NEXT_PUBLIC_API_URL` update karna hai aur **Vercel pe Redeploy** (NEXT_PUBLIC_* build-time inline hote hain).

## Backend Calls Karna

`src/lib/api.ts` helper use karo:

```ts
import { api } from '@/lib/api'

const { users } = await api<{ users: User[] }>('/api/users')

await api('/api/worksheets', {
  method: 'POST',
  body: { title: 'New worksheet', ... },
})
```

Ya direct URL chahiye to:
```ts
import { apiUrl } from '@/lib/api'
const src = apiUrl('/api/uploads/abc.png')
```

## Migration Status (senior ke liye)

Pehle frontend ke andar `src/app/api/*` me Next.js route handlers the jo seedha MongoDB pe hit karte the. Wo ab **deprecated** hain — senior ke Express backend me port hone chahiye:

| Frontend route (legacy)             | Backend equivalent (to build)        |
| ----------------------------------- | ------------------------------------ |
| `POST /api/auth/login`              | `POST /api/auth/login`               |
| `POST /api/auth/logout`             | `POST /api/auth/logout`              |
| `GET  /api/auth/me`                 | `GET  /api/auth/me`                  |
| `*    /api/admin/users[…]`          | `*    /api/admin/users[…]`           |
| `POST /api/admin/setup`             | `POST /api/admin/setup`              |
| `*    /api/worksheets[…]`           | `*    /api/worksheets[…]`            |
| `*    /api/submissions[…]`          | `*    /api/submissions[…]`           |
| `*    /api/speech-assignments[…]`   | `*    /api/speech-assignments[…]`    |
| `*    /api/speech-submissions[…]`   | `*    /api/speech-submissions[…]`    |
| `*    /api/public/*`                | `*    /api/public/*`                 |
| `POST /api/ai/generate`             | `POST /api/ai/generate`              |
| `GET  /api/analytics`               | `GET  /api/analytics`                |
| `POST /api/worksheets/upload-image` | `POST /api/worksheets/upload-image`  |
| `POST /api/worksheets/import-pdf`   | `POST /api/worksheets/import-pdf`    |
| `POST /api/public/transcribe`       | `POST /api/public/transcribe`        |

Reference implementations frontend ke `src/app/api/*` me abhi bhi mojood hain — senior unhe Express me convert kar sakta hai. Schemas `src/models/*.ts` me hain (Mongoose); standalone `backend/src/models/User.js` me ek example mirror already hai.

## Run

```bash
cd frontend
npm install
npm run dev          # http://localhost:3000
```

> **Note:** Jab tak senior ke backend me sab endpoints port nahi ho jate, frontend pe internal Next.js `/api/*` routes call karne wale pages tab tak hi kaam karenge jab MongoDB env Vercel pe set hoga. Pure-frontend deploy ke liye internal `/api/*` ko `${NEXT_PUBLIC_API_URL}/...` se replace karna padega (`src/lib/api.ts` helper use karke).

## Source Layout

```
src/
├── app/                 # Next.js App Router
│   ├── admin/  creator/  teacher/  ws/  speak/  dashboard/  login/  setup/
│   └── api/             # ⚠ deprecated — being moved to backend
├── components/
│   ├── editor/  solver/  speech/  dashboard/  landing/  ui/
├── lib/
│   ├── api.ts           # ← NEW: backend HTTP client
│   ├── auth.ts          # ⚠ server-side, deprecated
│   ├── mongodb.ts       # ⚠ server-side, deprecated
│   └── …
├── models/              # ⚠ server-side Mongoose, deprecated
└── types/
```
