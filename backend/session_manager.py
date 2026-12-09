import time
import uuid
import threading
from typing import Dict, List, Optional
from pydantic import BaseModel, Field

MAX_HISTORY_PER_SESSION = 20
SESSION_TTL_SECONDS = 3600 * 4  # 4 hours
MAX_ACTIVE_SESSIONS = 500


class MessageRecord(BaseModel):
    user: str
    assistant: str
    course: Optional[str] = None
    timestamp: float = Field(default_factory=time.time)


class SessionData:
    def __init__(self, session_id: str, max_history: int = MAX_HISTORY_PER_SESSION):
        self.session_id: str = session_id
        self.max_history: int = max_history
        self.history: List[Dict] = []
        self.created_at: float = time.time()
        self.last_accessed_at: float = time.time()

    def touch(self):
        self.last_accessed_at = time.time()

    def add_turn(self, user_msg: str, assistant_msg: str, course: Optional[str] = None):
        self.touch()
        self.history.append({
            "user": user_msg,
            "assistant": assistant_msg,
            "course": course,
            "timestamp": time.time()
        })
        if len(self.history) > self.max_history:
            self.history.pop(0)

    def get_last_course(self) -> Optional[str]:
        self.touch()
        if not self.history:
            return None
        return self.history[-1].get("course")

    def clear(self):
        self.touch()
        self.history.clear()


class SessionManager:
    def __init__(
        self,
        max_history: int = MAX_HISTORY_PER_SESSION,
        ttl_seconds: int = SESSION_TTL_SECONDS,
        max_sessions: int = MAX_ACTIVE_SESSIONS
    ):
        self._sessions: Dict[str, SessionData] = {}
        self._lock = threading.Lock()
        self.max_history = max_history
        self.ttl_seconds = ttl_seconds
        self.max_sessions = max_sessions

    def _cleanup_expired_locked(self):
        now = time.time()
        expired_ids = [
            sid for sid, data in self._sessions.items()
            if now - data.last_accessed_at > self.ttl_seconds
        ]
        for sid in expired_ids:
            del self._sessions[sid]

        # If still exceeding capacity after expiration cleanup, drop oldest by last_accessed_at
        if len(self._sessions) > self.max_sessions:
            sorted_sessions = sorted(
                self._sessions.items(),
                key=lambda item: item[1].last_accessed_at
            )
            to_remove = len(self._sessions) - self.max_sessions
            for sid, _ in sorted_sessions[:to_remove]:
                del self._sessions[sid]

    def validate_or_generate_session_id(self, session_id: Optional[str]) -> str:
        if session_id:
            cleaned = str(session_id).strip()
            # Basic sanity check on length/format
            if 8 <= len(cleaned) <= 64:
                return cleaned
        return str(uuid.uuid4())

    def get_session(self, session_id: str, create: bool = True) -> Optional[SessionData]:
        with self._lock:
            self._cleanup_expired_locked()
            session = self._sessions.get(session_id)
            if session is None and create:
                session = SessionData(session_id, max_history=self.max_history)
                self._sessions[session_id] = session
            elif session is not None:
                session.touch()
            return session

    def delete_session(self, session_id: str) -> bool:
        with self._lock:
            if session_id in self._sessions:
                del self._sessions[session_id]
                return True
            return False

    def clear_session_history(self, session_id: str) -> bool:
        with self._lock:
            session = self._sessions.get(session_id)
            if session:
                session.clear()
                return True
            return False

    def active_session_count(self) -> int:
        with self._lock:
            return len(self._sessions)


# Global singleton instance
session_manager = SessionManager()
