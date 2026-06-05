# Crucible — AI Pressure Teacher

A full-stack MERN web app that simulates a real teacher watching you solve problems under time pressure.

---

## Project Structure

```
crucible/
├── backend/
│   ├── config/         db.js
│   ├── middleware/      auth.js (JWT)
│   ├── models/          User.js, Session.js
│   ├── routes/          auth.js, memory.js, sessions.js, chat.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── public/          index.html
    ├── src/
    │   ├── context/     AuthContext.js
    │   ├── hooks/       useTeacher.js
    │   ├── pages/       Auth, Welcome, Session, Summary
    │   ├── utils/       api.js (axios)
    │   ├── App.js
    │   └── index.js
    └── package.json
```

---

## Setup

### Prerequisites
- Node.js (v18+)
- MongoDB (local: install from mongodb.com, or use MongoDB Atlas free tier)
- Anthropic API key (console.anthropic.com/keys)

---

### 1. Backend

```bash
cd backend
cp .env.example .env
```

Open `.env` and fill in:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/crucible
JWT_SECRET=make_this_long_and_random
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Install and run:
```bash
npm install
npm run dev     # development (auto-restarts)
npm start       # production
```

Backend runs at: `http://localhost:5000`

---

### 2. Frontend

```bash
cd frontend
npm install
npm start
```

Frontend runs at: `http://localhost:3000`

The `"proxy": "http://localhost:5000"` in package.json automatically forwards `/api` calls to the backend — no CORS issues.

---

## Features

- JWT authentication (register / login)
- Pick teacher: Vidhaan (strict) or Kiran (warm)
- 4-phase Socratic escalation engine tied to per-problem timer
- Voice input with live transcript + Claude-powered technical term correction
- Image upload (notebook photos, screenshots)
- Student memory — concept gaps and avoidance patterns persist across sessions
- Suspend/resume when student goes quiet
- Breaks (2 per session), solving pauses (3 per session)
- Session summary saved to MongoDB
- "Simpler please" triggers plain-language rephrasing

---

## Resume Description

**Crucible — AI Pressure Tutor** | React · Node.js · Express · MongoDB · Claude API · JWT

Built a full-stack MERN web application that simulates a real AI teacher during problem-solving sessions. Features include a 4-phase Socratic escalation engine, voice I/O with LLM-powered transcript correction, image understanding for handwritten solutions, cross-session student memory with gap tracking stored in MongoDB, JWT authentication, and a zone-out detection system with session suspend/resume.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, React Router, Axios, CSS Modules |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Auth | JWT + bcrypt |
| AI | Anthropic Claude API (claude-sonnet-4-20250514) |
| Voice | Web Speech API (en-IN) |
