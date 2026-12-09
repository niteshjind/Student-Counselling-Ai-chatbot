from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
RAG_DIR = BACKEND_DIR / "app" / "rag"
LLM_DIR = BACKEND_DIR / "app" / "llm"

sys.path.insert(0, str(BACKEND_DIR))
sys.path.insert(0, str(RAG_DIR))
sys.path.insert(0, str(LLM_DIR))

from pipeline import (
    find_course,
    generate_answer,
    is_course_specific_question,
)
from session_manager import session_manager


app = FastAPI(
    title="Student Counselling AI",
    version="0.2.0",
    description="AI-powered Student Counselling Assistant"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = Field(default=None, description="Unique session identifier for multi-user conversation memory")


class ChatResponse(BaseModel):
    reply: str
    session_id: str


class ClearSessionRequest(BaseModel):
    session_id: str


class ClearSessionResponse(BaseModel):
    success: bool
    message: str
    session_id: str


def get_course_from_question(question):
    course = find_course(question)
    if course is not None:
        return str(course["Course Name"]).strip()
    return None


def is_general_query(question):
    q = question.lower().strip()
    general_phrases = [
        "all courses",
        "all course",
        "available courses",
        "what courses",
        "which courses",
        "course list",
        "list of courses",
        "list all courses",
        "list the courses",
        "courses offered",
        "how many courses",
        "how many course",
        "number of courses",
        "total courses",
        "fee structure",
        "fee details",
        "fees of all",
        "fee of all",
        "duration of all",
        "durations of all",
        "duration of courses",
        "durations of courses",
        "seats in all",
        "all course seats",
        "all courses seats",
        "total seats",
        "tell me about admission",
        "about admission",
        "admission information",
        "general admission",
        "admission details",
        "how does admission work",
        "which course is best",
        "which course should i choose",
        "recommend a course",
    ]
    return any(phrase in q for phrase in general_phrases)


def is_follow_up_question(question):
    question_lower = question.lower().strip()

    follow_up_phrases = [
        "its ",
        "it's ",
        "it ",
        "it?",
        "it.",
        "this course",
        "that course",
        "the course",
        "after graduation",
        "how long is it",
        "how long does it",
        "what about its",
        "what about it",
    ]

    if any(phrase in question_lower for phrase in follow_up_phrases):
        return True

    # Also treat short attribute-only questions (e.g. "How many seats?", "Who is HOD?")
    # as follow-ups if no course-specifying preposition ("for"/"of"/"about"/"in") is used.
    padded = f" {question_lower} "
    has_course_preposition = any(
        prep in padded for prep in [" for ", " of ", " about ", " in "]
    )
    if (
        is_course_specific_question(question)
        and not is_general_query(question)
        and not has_course_preposition
    ):
        return True

    return False


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    original_question = request.message.strip()
    if not original_question:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    # Validate or initialize unique session ID
    session_id = session_manager.validate_or_generate_session_id(request.session_id)
    session = session_manager.get_session(session_id, create=True)

    current_question = original_question
    current_course = get_course_from_question(original_question)

    if (
        current_course is None
        and is_follow_up_question(original_question)
        and session.history
    ):
        previous_course = session.get_last_course()

        if previous_course:
            current_question = (
                f"{original_question} for {previous_course}"
            )
            current_course = previous_course

        else:
            return {
                "reply": (
                    "ℹ️ Course information is not available.\n\n"
                    "Please mention the course name so I can "
                    "provide the correct information."
                ),
                "session_id": session_id
            }

    try:
        answer = generate_answer(current_question)
    except Exception as exc:
        error_text = str(exc).lower()
        if "connect" in error_text or "refused" in error_text or "ollama" in error_text:
            return {
                "reply": (
                    "⚠️ **AI Model Service Unavailable**\n\n"
                    "The local Ollama LLM service is not responding right now. "
                    "Please ensure Ollama (`llama3.2`) is running and try again."
                ),
                "session_id": session_id
            }
        raise HTTPException(status_code=500, detail="Failed to generate counselling response.")

    session.add_turn(
        user_msg=original_question,
        assistant_msg=answer,
        course=current_course
    )

    return {
        "reply": answer,
        "session_id": session_id
    }


@app.post("/session/clear", response_model=ClearSessionResponse)
def clear_session(request: ClearSessionRequest):
    session_id = request.session_id.strip()
    session_manager.delete_session(session_id)
    return {
        "success": True,
        "message": f"Session {session_id} successfully cleared.",
        "session_id": session_id
    }


@app.get("/")
def home():
    return {
        "message": "Student Counselling AI Backend is running!"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }