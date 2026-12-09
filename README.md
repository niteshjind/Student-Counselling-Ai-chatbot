# 🎓 Degree Desk — CRSU Student Counselling AI Chatbot

**Degree Desk** is an AI-powered student counselling assistant built for **Chaudhary Ranbir Singh University (CRSU), Jind**. It is integrated as a floating chat widget inside a CRSU IUMS-style university portal and provides instant, grounded answers about university courses, admissions, eligibility, fees, duration, seats, and department contacts.

The chatbot combines **direct structured course lookup** with a **Retrieval-Augmented Generation (RAG)** pipeline powered by ChromaDB and a local Large Language Model via Ollama.

---

## 📌 Project Overview

Students exploring university admissions often have to search across multiple portals and PDFs to find reliable course details.

**Degree Desk** provides a conversational interface where students can ask questions such as:

* *What courses are available?*
* *What is the eligibility for BBA?*
* *What is the fee for B.Tech?*
* *What is the admission process for MBA?*
* *How many seats are available?*
* *Who is the HOD of M.Com?*
* *What is its duration?* *(session-aware follow-up questions)*

---

## ✨ Features

* 🎓 **CRSU University Portal UI** with a floating **Degree Desk** popup chat widget
* 🧠 **Multi-User Session Memory** using UUID session IDs (`sessionStorage` + thread-safe backend `SessionManager` with TTL expiration and history limits)
* 🔄 **New Conversation / Clear Chat** to reset chat context safely via `POST /session/clear`
* 📝 **Rich Markdown & Table Rendering** (`react-markdown` + `remark-gfm`) for formatted course lists, fee tables, seat tables, and eligibility details
* 💬 **Smart Follow-up & Course Matching** with text normalization, longest-match disambiguation (e.g., `B.A. LL.B` vs `LL.B`), and unknown-course protection
* ⚡ **Cached Embeddings & Vector Store** (`all-MiniLM-L6-v2` + ChromaDB) for fast retrieval
* 🤖 **100% Local LLM** using Ollama (`llama3.2`) — no paid external LLM API required
* 🚀 **One-Click Windows Launcher** ([run_project.bat](run_project.bat)) to start Ollama, FastAPI, and Vite together
* 🧪 **Automated Test Suite** (`60` tests covering RAG, direct answers, and session isolation)

---

## 🧠 RAG & Session Architecture

```text
                User Question + session_id
                             │
                             ▼
                     FastAPI Backend
                             │
               ┌─────────────┴─────────────┐
               ▼                           ▼
     SessionManager (UUID)        Course / Intent Matching
     (Isolated History &          (Direct CSV Response or
      Follow-up Context)           Unknown-Course Guard)
               │                           │
               └─────────────┬─────────────┘
                             ▼ (for general/open queries)
                  ChromaDB Vector Retrieval
                             │
                             ▼
                  Prompt Build + Ollama (llama3.2)
                             │
                             ▼
               Markdown Response → React Chat Widget
```

### Retrieval & Response Flow

1. Frontend generates/maintains a unique UUID `session_id` in `sessionStorage` and sends it with every request.
2. Backend isolates conversation history per session and resolves follow-up questions (e.g., *"how many seats?"*, *"what is its duration?"*) against that user's last discussed course.
3. Exact course/attribute queries return structured Markdown tables and lists directly from `courses.csv` in milliseconds.
4. Open-ended queries retrieve top matching chunks from ChromaDB (`university_courses`) and generate a grounded Markdown answer via Ollama (`llama3.2`).

---

## 🛠️ Tech Stack

### Frontend

* React 19 + Vite 8
* `react-markdown` + `remark-gfm`
* JavaScript, HTML, CSS

### Backend & AI

* Python + FastAPI + Uvicorn
* LangChain (`langchain`, `langchain-chroma`, `langchain-huggingface`, `langchain-ollama`)
* ChromaDB Vector Store
* HuggingFace Sentence Embeddings (`sentence-transformers/all-MiniLM-L6-v2`)
* Ollama (`llama3.2`)
* Pandas

### Testing & Tooling

* Pytest (`tests/test_chat.py`, `tests/test_session.py`)
* ESLint (`frontend`)
* Git & GitHub

---

## 📂 Project Structure

```text
student-counselling-ai/
│
├── backend/
│   ├── app/
│   │   ├── llm/
│   │   │   ├── model.py              # Cached ChatOllama (llama3.2) config
│   │   │   └── prompts.py            # Grounded Markdown prompt rules
│   │   │
│   │   └── rag/
│   │       ├── embeddings.py         # Cached HuggingFace embeddings
│   │       ├── loader.py             # CSV course loader
│   │       ├── pipeline.py           # Course matching, direct Markdown & RAG pipeline
│   │       ├── retriever.py          # Cached ChromaDB vector store retriever
│   │       └── vector_store.py       # Script to build ChromaDB index
│   │
│   ├── main.py                       # FastAPI app (/chat, /session/clear, /health)
│   └── session_manager.py            # Thread-safe in-memory multi-user session store
│
├── data/
│   ├── raw/
│   │   └── courses.csv               # CRSU course dataset (18 courses)
│   └── chroma_db/                    # Local ChromaDB persistence (gitignored)
│
├── frontend/
│   ├── public/
│   │   └── crsu-logo.png
│   ├── src/
│   │   ├── assets/                   # CRSU emblem, campus & card visuals
│   │   ├── components/
│   │   │   ├── ChatWidget.jsx        # Degree Desk floating widget + Markdown + sessions
│   │   │   ├── ChatWidget.css
│   │   │   ├── UniversityPortal.jsx  # CRSU IUMS-style university portal UI
│   │   │   └── UniversityPortal.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
│
├── tests/
│   ├── test_chat.py                  # 49 chatbot & RAG accuracy tests
│   └── test_session.py               # 11 session isolation, matching & API tests
│
├── .gitignore
├── requirements.txt
├── run_project.bat                   # One-click Windows launcher
└── README.md
```

---

## 📊 Current Dataset

The knowledge base (`data/raw/courses.csv`) currently includes **18 CRSU courses** with:

* Course Name & Department
* Duration & Total Seats
* Admission Mode & Admission Process
* Eligibility Criteria
* 1st Semester Fee & 2nd Semester Fee
* Chairperson / HOD
* Contact & Helpline

---

## ⚙️ Installation

### 1. Clone the repository

```bash
git clone https://github.com/niteshjind/Student-Counselling-Ai-chatbot.git
cd Student-Counselling-Ai-chatbot
```

### 2. Create & activate Python virtual environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

*(Windows Git Bash: `source .venv/Scripts/activate`)*

### 3. Install backend dependencies

```bash
pip install -r requirements.txt
```

### 4. Build the ChromaDB vector store (first-time setup)

```bash
python backend/app/rag/vector_store.py
```

### 5. Install frontend dependencies

```bash
npm --prefix frontend install
```

### 6. Setup Ollama

Install Ollama and pull the local model:

```bash
ollama pull llama3.2
```

---

## ▶️ Running the Project

### Option A: One-Click Windows Launcher

Double-click **`run_project.bat`** in the root folder (or run `.\run_project.bat`). It automatically checks/starts:
1. **Ollama** on port `11434`
2. **FastAPI Backend** on `http://127.0.0.1:8000`
3. **React + Vite Frontend** on `http://localhost:5173`

### Option B: Manual Terminals

1. **Start Ollama:**
   ```bash
   ollama serve
   ```
2. **Start Backend:**
   ```powershell
   $env:PYTHONUTF8="1"
   .\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
   ```
3. **Start Frontend:**
   ```bash
   npm --prefix frontend run dev
   ```

Open `http://localhost:5173` in your browser.

---

## 🔌 API Endpoints

### `POST /chat`

Accepts a student query and optional `session_id`:

```json
{
  "message": "What is the eligibility for BBA?",
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

Response:

```json
{
  "reply": "### 🎓 BBA Eligibility\n\n📋 **Eligibility Criteria:** 10+2 Examination with English as one of the subjects",
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

### `POST /session/clear`

Clears a specific user's in-memory conversation history:

```json
{
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

### `GET /health`

Returns `{"status": "healthy"}`.

---

## 🧪 Testing & Verification

### Backend Tests (Ollama must be running)

```powershell
.\.venv\Scripts\python.exe -m pytest tests/ -v
```

Latest verified run: **60 passed** (`49` tests in `tests/test_chat.py` + `11` tests in `tests/test_session.py`).

### Frontend Checks

```bash
npm --prefix frontend run lint
npm --prefix frontend run build
```

---

## 👨‍💻 Project Status

```text
CRSU Portal UI & Degree Desk Widget   ✅
Multi-User Session Memory             ✅
Markdown & Table Rendering            ✅
Course Matching & RAG Pipeline        ✅
Local LLM (Ollama llama3.2)           ✅
FastAPI Backend & Validation          ✅
Automated Testing (60 tests)          ✅
One-Click Windows Launcher            ✅
Cloud Production Deployment           🚧
```

---

## 📄 License

This project is developed as an academic minor project.

---

## 👨‍💻 Author

**Nitesh Yadav**

B.Tech — Artificial Intelligence & Machine Learning

GitHub: [niteshjind](https://github.com/niteshjind)
