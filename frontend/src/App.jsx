import { useState, useCallback } from "react";
import "./App.css";
import UniversityPortal from "./components/UniversityPortal";
import ChatWidget from "./components/ChatWidget";

function App() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [pendingQuery, setPendingQuery] = useState(null);

  const handleOpenChat = useCallback((query = null) => {
    setIsChatOpen(true);
    if (typeof query === "string" && query.trim()) {
      setPendingQuery({ text: query.trim(), id: Date.now() });
    }
  }, []);

  const handleQueryConsumed = useCallback(() => {
    setPendingQuery(null);
  }, []);

  return (
    <div className="app-root">
      {/* Main University Portal */}
      <UniversityPortal onOpenChat={handleOpenChat} />

      {/* Floating Popup Chatbot Widget */}
      <ChatWidget
        isOpen={isChatOpen}
        onToggle={() => setIsChatOpen((prev) => !prev)}
        pendingQuery={pendingQuery}
        onQueryConsumed={handleQueryConsumed}
      />
    </div>
  );
}

export default App;
