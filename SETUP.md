# MathSheet Pro — Setup Guide

## 1. Add MongoDB URI

Open `.env.local` and replace `your_mongodb_uri_here` with your actual MongoDB connection string:

```
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/mathsheet
```

## 2. Run Locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## 3. First-Time Setup

1. Go to http://localhost:3000/setup
2. Fill in your name, email, password, and school name
3. This creates the Super Admin account
4. Login at http://localhost:3000/login

## 4. Deploy to Vercel

```bash
npm i -g vercel
vercel
```

Set these Environment Variables in Vercel dashboard:
- `MONGODB_URI` — your MongoDB connection string
- `JWT_SECRET` — any strong random string (e.g. `openssl rand -hex 32`)

## 5. Create Users (from Admin Panel)

1. Login as Super Admin → go to `/admin/users`
2. Click **Add User** → create Teachers with role `teacher`
3. Create Students with role `student` and assign Grade + Class ID (e.g. `7A`)

## 6. Teacher Workflow

1. Login as Teacher → `/teacher`
2. Click **Create Worksheet** → add questions manually or use AI
3. Click **Publish**
4. Go to **Assignments** → assign to a class (enter Class ID `7A`)

## 7. Student Workflow

1. Login as Student
2. See assigned worksheets on dashboard
3. Click **Start Now** to solve
4. Submit → get instant score & answer review

## Roles Summary

| Role | Access |
|------|--------|
| `super_admin` | Everything + Schools management |
| `school_admin` | Users + Worksheets for their school |
| `teacher` | Create worksheets, assign, view analytics |
| `student` | Solve assigned worksheets, see results |
