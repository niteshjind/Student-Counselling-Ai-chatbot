import { useState, useEffect, useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./ChatWidget.css";
import crsuLogo from "../assets/crsu-logo.png";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const SESSION_STORAGE_KEY = "crsu_chat_session_id";
const MESSAGES_STORAGE_PREFIX = "crsu_chat_messages_";

const INITIAL_MESSAGE = {
  role: "bot",
  text: "Namaste! 🙏 Welcome to **Degree Desk**, the AI Student Counselling Assistant for Chaudhary Ranbir Singh University (CRSU). How can I help you regarding courses, eligibility, fees, or admissions today?",
  time: "Just now",
};

const suggestions = [
  { icon: "📚", title: "Available Courses", text: "What courses are available?" },
  { icon: "🎓", title: "Eligibility", text: "What is the eligibility for B.Tech?" },
  { icon: "💰", title: "Fee Structure", text: "What is the fee structure?" },
  { icon: "📝", title: "Admissions", text: "Tell me about the admission process" },
];

function generateUUID() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getStoredOrNewSessionId() {
  let id = null;
  try {
    id = sessionStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    // sessionStorage might be restricted
  }
  if (!id) {
    id = generateUUID();
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, id);
    } catch {
      // Ignore quota or private browsing storage exceptions
    }
  }
  return id;
}

function getStoredMessages(sid) {
  try {
    const raw = sessionStorage.getItem(`${MESSAGES_STORAGE_PREFIX}${sid}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore malformed storage or restricted access
  }
  return [INITIAL_MESSAGE];
}

export default function ChatWidget({
  isOpen: propIsOpen,
  onToggle: propOnToggle,
  defaultOpen = true,
  pendingQuery = null,
  onQueryConsumed,
}) {
  const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen);
  const isOpen = propIsOpen !== undefined ? propIsOpen : internalIsOpen;
  const [hasUnread, setHasUnread] = useState(false);
  const [message, setMessage] = useState("");
  const [sessionId, setSessionId] = useState(getStoredOrNewSessionId);
  const [messages, setMessages] = useState(() => getStoredMessages(sessionId));
  const [loading, setLoading] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const lastConsumedQueryIdRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    try {
      sessionStorage.setItem(`${MESSAGES_STORAGE_PREFIX}${sessionId}`, JSON.stringify(messages));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages, sessionId]);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [messages, isOpen, scrollToBottom]);

  const toggleWidget = () => {
    setHasUnread(false);
    if (propOnToggle) {
      propOnToggle();
    } else {
      setInternalIsOpen((prev) => !prev);
    }
  };

  const startNewConversation = async () => {
    if (loading || isClearing) return;
    setIsClearing(true);

    const oldSessionId = sessionId;
    const newSessionId = generateUUID();

    try {
      try {
        if (oldSessionId) {
          sessionStorage.removeItem(`${MESSAGES_STORAGE_PREFIX}${oldSessionId}`);
        }
        sessionStorage.setItem(SESSION_STORAGE_KEY, newSessionId);
      } catch {
        // Ignore storage exceptions
      }
      setSessionId(newSessionId);
      setMessages([INITIAL_MESSAGE]);
      setMessage("");

      // Notify backend to clean up old session history
      if (oldSessionId) {
        await fetch(`${API_BASE_URL}/session/clear`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: oldSessionId }),
        }).catch(() => {
          // Failure to reach clear endpoint shouldn't block the UI
        });
      }
    } finally {
      setIsClearing(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const sendMessage = useCallback(async (text = message) => {
    const userMessage = text.trim();
    if (!userMessage || loading) return;

    const timeString = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    setMessages((prev) => [
      ...prev,
      { role: "user", text: userMessage, time: timeString },
    ]);
    setMessage("");
    setLoading(true);

    try {
      const activeSessionId = sessionId || getStoredOrNewSessionId();

      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          session_id: activeSessionId,
        }),
      });

      if (!response.ok) throw new Error("Server error");

      const data = await response.json();
      if (typeof data.reply !== "string") {
        throw new Error("Invalid response format");
      }

      // Sync session ID if returned
      if (data.session_id && data.session_id !== activeSessionId) {
        setSessionId(data.session_id);
        try {
          sessionStorage.setItem(SESSION_STORAGE_KEY, data.session_id);
        } catch {
          // Ignore storage exceptions
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: data.reply,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: `I couldn't connect to the counselling service. Please ensure the backend server is running on ${API_BASE_URL} and try again.`,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setLoading(false);
      if (!isOpen) {
        setHasUnread(true);
      }
    }
  }, [message, loading, sessionId, isOpen]);

  useEffect(() => {
    if (
      pendingQuery?.text &&
      pendingQuery?.id &&
      pendingQuery.id !== lastConsumedQueryIdRef.current &&
      !loading
    ) {
      lastConsumedQueryIdRef.current = pendingQuery.id;
      sendMessage(pendingQuery.text);
      onQueryConsumed?.();
    }
  }, [pendingQuery, loading, sendMessage, onQueryConsumed]);

  return (
    <div className="crsu-chat-widget-root">
      {/* Floating launcher trigger button */}
      {!isOpen && (
        <button
          className="widget-launcher"
          onClick={toggleWidget}
          aria-label="Open Degree Desk - CRSU Student Counselling Chatbot"
          title="Chat with Degree Desk"
        >
          <div className="launcher-icon-wrapper">
            <svg
              className="launcher-bot-svg"
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M8 20C8 13.3726 13.3726 8 20 8C26.6274 8 32 13.3726 32 20"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <rect x="6" y="18" width="4" height="8" rx="2" fill="white" />
              <rect x="30" y="18" width="4" height="8" rx="2" fill="white" />
              <rect x="11" y="14" width="18" height="15" rx="5" fill="white" />
              <circle cx="16" cy="20" r="1.8" fill="#0d5469" />
              <circle cx="24" cy="20" r="1.8" fill="#0d5469" />
              <path
                d="M17 24C18 25.2 22 25.2 23 24"
                stroke="#0d5469"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M31 24V28C31 29 29.5 30 28 30H25"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="24" cy="30" r="1.5" fill="#f59e0b" />
            </svg>
            <span className="online-badge-pulse" />
          </div>

          <div className="launcher-tooltip">
            <span className="tooltip-title">Degree Desk</span>
            <span className="tooltip-sub">Ask CRSU Course & Admission AI</span>
          </div>
          {hasUnread && <span className="unread-dot" />}
        </button>
      )}

      {/* Floating Popup Window */}
      {isOpen && (
        <div className="widget-popup-window" role="dialog" aria-label="Degree Desk Student Counselling Chat">
          {/* Header */}
          <div className="widget-header">
            <div className="widget-brand">
              <div className="widget-avatar-box">
                <img src={crsuLogo} alt="CRSU Emblem" className="widget-avatar-img" />
              </div>
              <div className="widget-title-area">
                <div className="widget-title">Degree Desk</div>
                <div className="widget-status">
                  <span className="status-dot-green" />
                  CRSU Counselling AI • Online
                </div>
              </div>
            </div>

            <div className="widget-actions">
              <button
                type="button"
                className="widget-control-btn widget-new-chat-btn"
                onClick={startNewConversation}
                disabled={loading || isClearing}
                title="Start a new conversation"
                aria-label="Start new conversation"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span>New Chat</span>
              </button>

              <button
                type="button"
                className="widget-control-btn"
                onClick={toggleWidget}
                title="Minimize chat"
                aria-label="Minimize chat"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Quick Info Strip */}
          <div className="widget-subbar">
            <span>🏛️ Chaudhary Ranbir Singh University, Jind</span>
            <span className="subbar-tag">AI RAG v1.0</span>
          </div>

          {/* Messages Area */}
          <div className="widget-messages">
            {messages.map((msg, index) => (
              <div key={index} className={`widget-msg-row ${msg.role}`}>
                {msg.role === "bot" && (
                  <div className="widget-bot-avatar">
                    <img src={crsuLogo} alt="Bot" />
                  </div>
                )}
                <div className="widget-bubble-wrap">
                  <div className="widget-msg-sender">
                    {msg.role === "bot" ? "Degree Desk" : "You"}
                    <span className="widget-msg-time">{msg.time || ""}</span>
                  </div>
                  {msg.role === "bot" ? (
                    <div className="widget-bubble bot markdown-content">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          a: ({ href, children }) => (
                            <a href={href} target="_blank" rel="noopener noreferrer">
                              {children}
                            </a>
                          ),
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <div className="widget-bubble user">{msg.text}</div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="widget-msg-row bot">
                <div className="widget-bot-avatar">
                  <img src={crsuLogo} alt="Bot" />
                </div>
                <div className="widget-bubble-wrap">
                  <div className="widget-msg-sender">Degree Desk</div>
                  <div className="widget-bubble bot typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions Carousel / Chips */}
          <div className="widget-suggestions">
            <div className="suggestions-label">Frequently Asked:</div>
            <div className="suggestion-chips">
              {suggestions.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  className="widget-chip"
                  onClick={() => sendMessage(item.text)}
                  disabled={loading || isClearing}
                >
                  <span className="chip-icon">{item.icon}</span>
                  <span className="chip-text">{item.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Input Area */}
          <form
            className="widget-input-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about courses, fees, eligibility..."
              disabled={loading || isClearing}
              aria-label="Type your counselling query"
            />
            <button
              type="submit"
              className="widget-send-btn"
              disabled={loading || isClearing || !message.trim()}
              aria-label="Send message"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          </form>

          {/* Bottom Disclaimer */}
          <div className="widget-disclaimer">
            <span>ℹ️ AI-generated guidance. Verify official details on university portal.</span>
          </div>
        </div>
      )}
    </div>
  );
}
