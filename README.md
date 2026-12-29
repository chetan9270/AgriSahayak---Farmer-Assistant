# AgriSahayak

AgriSahayak is a complete, student-friendly AI-powered agricultural assistant for Indian farmers.

It uses the **MERN stack** for the web application and a separate **FastAPI** service for AI:

```text
React (Vite + Tailwind)  -->  Express (Node.js + Mongoose)  -->  MongoDB
                                          |
                                          v
                              FastAPI (RAG + Gemini Vision)
```

The frontend communicates **only with Express**. Express handles authentication (Twilio Verify OTP + JWT), farm CRUD with ownership enforcement, and deterministic rule-based scheme eligibility. FastAPI handles multilingual RAG crop advisory and leaf image assessment.

---

## Folder Structure

```text
AgriSahayak/
├── .gitignore
├── README.md
├── backend/                  # Express + MongoDB (CommonJS)
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── server.js
│       ├── app.js
│       ├── config/           # env.js, db.js
│       ├── models/           # User.js, OtpThrottle.js, Farm.js, Scheme.js
│       ├── middleware/       # authMiddleware.js, errorHandler.js, notFound.js, uploadMiddleware.js, validator.js
│       ├── services/         # otpService.js, aiService.js, schemeEligibilityService.js
│       ├── controllers/      # authController.js, farmController.js, aiController.js, schemeController.js
│       ├── routes/           # authRoutes.js, farmRoutes.js, aiRoutes.js, schemeRoutes.js
│       ├── utils/            # ApiError.js, asyncHandler.js, jwt.js, phone.js, response.js
│       └── scripts/          # seedSchemes.js
├── ai-services/              # Python FastAPI + LangChain + Gemini + FAISS
│   ├── .env.example
│   ├── requirements.txt
│   ├── data/pdfs/            # Put your agricultural PDF files here
│   ├── faiss_index/          # Generated FAISS index (index.faiss + index.pkl)
│   ├── scripts/
│   │   └── build_index.py    # Offline PDF -> chunks -> multilingual embeddings -> FAISS
│   └── app/
│       ├── main.py           # Startup lifespan loader + centralized exception handlers
│       ├── config.py
│       ├── schemas.py
│       ├── routes/           # health.py, chat.py, leaf_analysis.py
│       └── services/         # llm_service.py, rag_service.py, leaf_service.py
└── frontend/                 # React + Vite + Tailwind + React Router + Axios + Context
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api/              # client.js, authApi.js, farmApi.js, aiApi.js, schemeApi.js
        ├── context/          # AuthContext.jsx, FarmContext.jsx
        ├── constants/        # options.js
        ├── components/       # Layout, Navbar, ProtectedRoute, Alert, LoadingSpinner, FarmSummaryBanner
        └── pages/            # Register, Login, VerifyOtp, Dashboard, Farms, FarmForm, CropAdvisory, LeafAnalysis, Schemes
```

---

## Prerequisites

- **Node.js** 18+ (tested syntax on Node 24)
- **Python** 3.11–3.13
- **MongoDB**: Local standalone MongoDB **or** a free MongoDB Atlas cluster
- **Twilio Verify** account (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID`)
- **Google Gemini API Key** (`GEMINI_API_KEY`) from Google AI Studio

---

## 1. Configure Environment Variables

Copy each `.env.example` to `.env` in Windows PowerShell:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item ai-services\.env.example ai-services\.env
Copy-Item frontend\.env.example frontend\.env
```

### `backend/.env`
- **Local MongoDB**: `MONGODB_URI=mongodb://127.0.0.1:27017/agrisahayak`
- **MongoDB Atlas**: `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/agrisahayak?retryWrites=true&w=majority`
- **JWT_SECRET**: Generate a strong random string (at least 16+ characters, ideally 32+).
  ```powershell
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- **Twilio Verify**:
  1. Log into the Twilio Console → **Verify** → **Services** → create a Verify Service.
  2. Copy Account SID (`AC...`), Auth Token, and Verify Service SID (`VA...`).
  3. On a Twilio trial account, SMS OTPs can only be sent to mobile numbers verified in your Twilio Console.
- **AI_SERVICE_URL**: `http://127.0.0.1:8000` (must match FastAPI host/port).

### `ai-services/.env`
- Set `GEMINI_API_KEY` from Google AI Studio.
- Optional: Adjust `RAG_MIN_SIMILARITY` (default `0.35`) if your PDFs need stricter or looser matching.

### `frontend/.env`
- `VITE_API_BASE_URL=http://localhost:5000/api` (never point directly to FastAPI).

---

## 2. Install Dependencies

### Backend (`backend/`)
```powershell
cd backend
npm install
```

### AI Service (`ai-services/`)
```powershell
cd ai-services
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### Frontend (`frontend/`)
```powershell
cd frontend
npm install
```

---

## 3. Add Agricultural PDFs & Build the FAISS Index

1. Place one or more **text-based** agricultural PDF documents (English, Hindi, or Marathi — e.g., university extension bulletins, ICAR/KVK guides) inside:
   ```text
   ai-services\data\pdfs\
   ```
   *(Image-only scanned PDFs need OCR before indexing.)*

2. Build the FAISS index (this downloads `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` on the first run):
   ```powershell
   cd ai-services
   .\.venv\Scripts\Activate.ps1
   python scripts\build_index.py
   ```

3. Confirm these files exist:
   - `ai-services\faiss_index\index.faiss`
   - `ai-services\faiss_index\index.pkl`

---

## 4. Seed Sample Government Scheme Data

```powershell
cd backend
npm run seed:schemes
```

> **Important:** All seeded records are **clearly labeled as `unverified_sample`** with `verified: false` and `verificationDate: null`. They do not contain invented rupee amounts or deadlines. Before production use, verify every field against the official `.gov.in` portal and update `verified: true`, `dataStatus: "verified"`, and `verificationDate`.

---

## 5. Run All Three Services (Three PowerShell Terminals)

### Terminal 1 — FastAPI AI Service (Port 8000)
```powershell
cd ai-services
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Terminal 2 — Express Backend (Port 5000)
```powershell
cd backend
npm run dev
```

### Terminal 3 — React Frontend (Port 5173)
```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 6. Quick PowerShell Verification Commands

### Health Checks
```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:8000/health" | ConvertTo-Json -Depth 5
Invoke-RestMethod -Uri "http://localhost:5000/api/health" | ConvertTo-Json -Depth 5
```

### Test AI Chat Directly (FastAPI)
```powershell
$body = @{ question = "How should I manage irrigation?"; language = "en" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8000/chat" -ContentType "application/json" -Body $body | ConvertTo-Json -Depth 5
```

### Test Auth Send OTP (Express)
```powershell
$reg = @{ name = "Test Farmer"; email = "farmer@example.com"; mobile = "9876543210" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/auth/register/send-otp" -ContentType "application/json" -Body $reg
```

### Build Frontend for Production
```powershell
cd frontend
npm run build
```

---

## API Overview

All three services use a consistent JSON envelope:
- Success: `{ "success": true, "message": "...", "data": { ... } }`
- Error: `{ "success": false, "message": "...", "errorCode": "...", "errors": [...] }`

### Express Endpoints
- `GET  /api/health`
- `POST /api/auth/register/send-otp`
- `POST /api/auth/register/verify-otp`
- `POST /api/auth/login/send-otp`
- `POST /api/auth/login/verify-otp`
- `GET  /api/auth/me` *(JWT)*
- `POST /api/auth/logout` *(JWT — revokes token via `tokenVersion`)*
- `GET  /api/farms/options` *(JWT)*
- `GET  /api/farms` *(JWT)*
- `POST /api/farms` *(JWT)*
- `GET  /api/farms/:id` *(JWT, owner only)*
- `PUT  /api/farms/:id` *(JWT, owner only)*
- `DELETE /api/farms/:id` *(JWT, owner only)*
- `PATCH /api/farms/:id/select` *(JWT, owner only)*
- `POST /api/ai/chat` *(JWT)*
- `POST /api/ai/leaf-analysis` *(JWT, multipart/form-data, memory only, max 5 MB JPEG/PNG/WebP)*
- `GET  /api/schemes` *(JWT)*
- `GET  /api/schemes/:id` *(JWT)*
- `POST /api/schemes/check-eligibility` *(JWT, rule-based)*
- `POST /api/schemes/:id/check-eligibility` *(JWT, rule-based)*

### FastAPI Endpoints
- `GET  /health`
- `POST /chat`
- `POST /leaf-analysis`

---

## Key Safety & Privacy Rules Enforced

- **No permanent image storage**: Express uses Multer `memoryStorage()` and FastAPI validates/decodes bytes in memory only.
- **No chat history persistence**: Messages live strictly in React component state on the current page.
- **Leaf analysis safety**: Labeled as a *possible assessment, not a confirmed diagnosis*. Explicitly forbids pesticide doses based only on a photo.
- **RAG grounding**: Checks cosine similarity threshold and instructs Gemini to refuse guessing when PDFs lack enough context.
- **Deterministic scheme eligibility**: Rules run strictly in `backend/src/services/schemeEligibilityService.js` (no LLM).
- **OTP abuse protection**: Per-mobile cooldown + hourly limit + max failed verification attempts tracked in MongoDB with TTL expiry.
- **Production error safety**: Central error handler suppresses stack traces and never leaks credentials.

---

## Deployment Checklist

1. Set `NODE_ENV=production` on the backend and use a strong random `JWT_SECRET`.
2. Switch `MONGODB_URI` to MongoDB Atlas and allowlist your backend host IP.
3. Set `FRONTEND_URL` on Express to your deployed frontend origin (comma-separated if multiple).
4. Set `AI_SERVICE_URL` on Express to the private/internal URL of your FastAPI deployment.
5. Pre-build `ai-services/faiss_index/` before deploying FastAPI (or build during image/release step) and allocate sufficient RAM for the multilingual sentence-transformer model (~1–2 GB recommended).
6. Set `VITE_API_BASE_URL` on the frontend build to your deployed Express `/api` URL.
7. Run `npm run seed:schemes` once, then replace `unverified_sample` records with officially verified scheme terms and dates.
