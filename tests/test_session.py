import pytest
from fastapi.testclient import TestClient
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = PROJECT_ROOT / "backend"
sys.path.insert(0, str(BACKEND_DIR))

import main
from session_manager import SessionManager, session_manager

client = TestClient(main.app)


def test_session_manager_isolation():
    manager = SessionManager()
    s1 = manager.get_session("user-1")
    s2 = manager.get_session("user-2")

    s1.add_turn("What is BCA?", "BCA info", "BCA")
    s2.add_turn("What is BTech?", "BTech info", "B.Tech")

    assert s1.get_last_course() == "BCA"
    assert s2.get_last_course() == "B.Tech"
    assert len(s1.history) == 1
    assert len(s2.history) == 1


def test_session_manager_history_limit():
    manager = SessionManager(max_history=3)
    s = manager.get_session("user-limit")
    for i in range(5):
        s.add_turn(f"Q{i}", f"A{i}", f"Course{i}")

    assert len(s.history) == 3
    assert s.history[0]["user"] == "Q2"
    assert s.get_last_course() == "Course4"


def test_session_manager_clear_and_delete():
    manager = SessionManager()
    s = manager.get_session("user-del")
    s.add_turn("Q", "A", "Course")
    assert manager.active_session_count() >= 1

    manager.clear_session_history("user-del")
    assert len(s.history) == 0

    deleted = manager.delete_session("user-del")
    assert deleted is True
    # Next get should create a fresh session
    s_new = manager.get_session("user-del")
    assert len(s_new.history) == 0


def test_session_manager_expiration():
    manager = SessionManager(ttl_seconds=0.1)
    s = manager.get_session("user-expire")
    s.add_turn("Q", "A", "Course")
    assert "user-expire" in manager._sessions

    import time
    time.sleep(0.15)
    # Getting a session triggers cleanup
    manager.get_session("dummy-trigger")
    assert "user-expire" not in manager._sessions


def test_api_multi_user_session_isolation():
    # User A asks about BBA
    res_a1 = client.post("/chat", json={"message": "What is the fee for BBA?", "session_id": "session-student-A"})
    assert res_a1.status_code == 200
    data_a1 = res_a1.json()
    assert data_a1["session_id"] == "session-student-A"
    assert "BBA" in data_a1["reply"]

    # User B asks about MCA
    res_b1 = client.post("/chat", json={"message": "What is the eligibility for MCA?", "session_id": "session-student-B"})
    assert res_b1.status_code == 200
    data_b1 = res_b1.json()
    assert data_b1["session_id"] == "session-student-B"
    assert "MCA" in data_b1["reply"]

    # User A asks a follow-up question ("what is its duration?")
    res_a2 = client.post("/chat", json={"message": "what is its duration?", "session_id": "session-student-A"})
    assert res_a2.status_code == 200
    data_a2 = res_a2.json()
    # It must resolve for BBA, NOT MCA!
    assert "BBA" in data_a2["reply"] or "4 Years" in data_a2["reply"]

    # User B asks follow-up ("what is its fee?")
    res_b2 = client.post("/chat", json={"message": "what is its fee?", "session_id": "session-student-B"})
    assert res_b2.status_code == 200
    data_b2 = res_b2.json()
    # It must resolve for MCA, NOT BBA!
    assert "MCA" in data_b2["reply"] or "16820" in data_b2["reply"]


def test_api_auto_generates_session_id_when_missing():
    res = client.post("/chat", json={"message": "What courses are available?"})
    assert res.status_code == 200
    data = res.json()
    assert "session_id" in data
    assert len(data["session_id"]) >= 8


def test_api_clear_session_endpoint():
    sid = "session-to-clear"
    # Seed session
    client.post("/chat", json={"message": "What is B.Tech?", "session_id": sid})
    session = session_manager.get_session(sid, create=False)
    assert session is not None
    assert len(session.history) > 0

    # Clear session
    res_clear = client.post("/session/clear", json={"session_id": sid})
    assert res_clear.status_code == 200
    assert res_clear.json()["success"] is True

    # Check session was deleted
    session_after = session_manager.get_session(sid, create=False)
    assert session_after is None


def test_course_matching_ba_llb_vs_llb():
    res = client.post("/chat", json={"message": "What is the fee for B.A. LL.B?", "session_id": "session-ballb"})
    assert res.status_code == 200
    reply = res.json()["reply"]
    assert "B.A. LL.B" in reply
    assert "36980" in reply


def test_course_matching_btech_and_short_followup():
    sid = "session-btech-short-followup"
    res1 = client.post("/chat", json={"message": "what is the fee for btech?", "session_id": sid})
    assert res1.status_code == 200
    assert "B.Tech" in res1.json()["reply"]

    # Follow-up without "its" / "it"
    res2 = client.post("/chat", json={"message": "how many seats?", "session_id": sid})
    assert res2.status_code == 200
    reply2 = res2.json()["reply"]
    assert "B.Tech" in reply2
    assert "30" in reply2


def test_follow_up_does_not_hijack_unknown_course():
    sid = "session-no-hijack"
    res1 = client.post("/chat", json={"message": "Tell me about BBA.", "session_id": sid})
    assert res1.status_code == 200
    assert "BBA" in res1.json()["reply"]

    res2 = client.post("/chat", json={"message": "What is the eligibility for BCA?", "session_id": sid})
    assert res2.status_code == 200
    assert "Information Not Available" in res2.json()["reply"]


def test_api_rejects_empty_message():
    res = client.post("/chat", json={"message": "   ", "session_id": "session-empty"})
    assert res.status_code == 400

