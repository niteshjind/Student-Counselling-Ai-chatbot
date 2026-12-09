import { useState, useEffect } from "react";
import "./UniversityPortal.css";
import crsuLogo from "../assets/crsu-logo.png";
import campusMonument from "../assets/campus-monument.png";
import cardAdmission from "../assets/card-admission.png";
import cardResult from "../assets/card-result.png";
import cardCertificate from "../assets/card-certificate.png";
import cardEmployee from "../assets/card-employee.png";

export default function UniversityPortal({ onOpenChat }) {
  const [timeString, setTimeString] = useState("");
  const [isMarqueePaused, setIsMarqueePaused] = useState(false);
  const [portalNotice, setPortalNotice] = useState(null);

  const showNotice = (title, message, suggestedQuery = null) => {
    setPortalNotice({ title, message, suggestedQuery });
  };

  useEffect(() => {
    if (!portalNotice) return;
    const timer = setTimeout(() => setPortalNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [portalNotice]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      // e.g. Friday, October 16th, 2026, 10:23:15
      const parts = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
      const time = now.toLocaleTimeString("en-GB");
      setTimeString(`${parts}, ${time}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const portalCards = [
    {
      title: "New Admission",
      img: cardAdmission,
      tag: "Session 2026-27",
      action: "Apply Online",
      counsellingQuery: "Tell me about the admission process and requirements",
    },
    {
      title: "CRSU Result",
      img: cardResult,
      tag: "Exams & Marks",
      action: "Check Results",
      counsellingQuery: "How can I check my university examination results?",
    },
    {
      title: "Online Certificate Request Portal",
      img: cardCertificate,
      tag: "Degree & Migration",
      action: "Request Certificate",
      counsellingQuery: "What is the procedure for degree and migration certificate?",
    },
    {
      title: "Employee Portal",
      img: cardEmployee,
      tag: "Faculty & Staff",
      action: "Employee Login",
      counsellingQuery: "What employee and faculty services are available?",
    },
  ];

  return (
    <div className="crsu-portal-wrapper">
      {/* 1. Utility Top Bar */}
      <div className="portal-top-bar">
        <div className="top-bar-left">
          <span className="live-clock">{timeString || "Friday, October 16th, 2026, 10:23:15"}</span>
          <span className="divider">|</span>
          <a href="mailto:helpdesk@crsu.ac.in" className="top-link">
            ✉ helpdesk@crsu.ac.in
          </a>
        </div>

        <div className="top-bar-right">
          <a href="#quick-services" className="top-link">🔗 Important Links</a>
          <span className="divider">|</span>
          <a href="#portal-footer" className="top-link">🏠 University Helpdesk</a>
          <button
            className="btn-admit-card"
            onClick={() =>
              showNotice(
                "Admit Card Portal",
                "Admit cards for Session 2026 are available on the official CRSU examination portal.",
                "Tell me about the admission process"
              )
            }
          >
            📥 Download Admit Card
          </button>
        </div>
      </div>

      {/* 2. Main University Brand Header */}
      <header className="portal-main-header">
        <div className="header-brand-container">
          <img src={crsuLogo} alt="CRSU Logo" className="crsu-brand-emblem" />
          <div className="brand-text-block">
            <h1 className="crsu-title">CHAUDHARY RANBIR SINGH UNIVERSITY</h1>
            <p className="crsu-sub-line">(A Haryana State Govt. University)</p>
            <p className="crsu-act-line">(Established by the State Legislature Act 28 of 2014)</p>
          </div>
        </div>

        <div className="header-auth-buttons">
          <button
            className="btn-portal-login university-login"
            onClick={() =>
              showNotice(
                "University Staff Login",
                "Demo portal preview — use the AI Student Counselling Assistant for instant course guidance."
              )
            }
          >
            <span className="btn-icon">🏛️</span> University Login
          </button>
          <button
            className="btn-portal-login student-login"
            onClick={() =>
              showNotice(
                "Student Portal Login",
                "Demo portal preview — ask the AI Counselling Assistant about courses, fees, seats, or eligibility.",
                "What courses are available?"
              )
            }
          >
            <span className="btn-icon">📄</span> Student Portal Login
          </button>
        </div>
      </header>

      {/* 3. Important Notification Marquee Ticker */}
      <div className="notification-ticker-strip">
        <div className="ticker-badge">
          <span>Important Notification</span>
        </div>

        <div className="ticker-marquee-viewport">
          <div className={`ticker-text ${isMarqueePaused ? "paused" : ""}`}>
            📢 खाते से डेबिट हो गई है और यह आपकी प्रोफ़ाइल में दिखाई नहीं दे रही है..तो भुगतान के लिए दोबारा प्रयास न करें..कम से कम 45 मिनट तक प्रतीक्षा करें। कोई भी भुगतान करते समय यदि राशि आपके खाते से डेबिट हो गई है और यह आपकी प्रोफ़ाइल में अपडेट नहीं हुई है तो कृपया बैंक कन्फर्मेशन तक प्रतीक्षा करें। &nbsp;•&nbsp; 🎓 Admissions for B.Tech, M.Sc, MBA & Ph.D. are now open for 2026 academic session. Click on AI Student Counselling Assistant for instant guidance.
          </div>
        </div>

        <div className="ticker-controls">
          <button
            className="control-icon"
            onClick={() => setIsMarqueePaused((prev) => !prev)}
            title={isMarqueePaused ? "Resume" : "Pause"}
          >
            {isMarqueePaused ? "▶" : "||"}
          </button>
        </div>
      </div>

      {/* 4. Hero Banner ("Welcome to CRSU IUMS PORTAL") */}
      <section className="portal-hero-banner">
        <div className="hero-banner-content">
          {/* Left Campus Entrance Circle Photo Cutout */}
          <div className="campus-image-frame">
            <div className="orange-arc" />
            <img src={campusMonument} alt="CRSU Campus Monument" className="campus-img" />
          </div>

          {/* Center Title & Welcome */}
          <div className="hero-center-text">
            <div className="decor-dots">
              <span /><span /><span /><span /><span /><span />
              <span /><span /><span /><span /><span /><span />
            </div>
            <p className="welcome-tagline">Welcome to</p>
            <h2 className="iums-portal-heading">
              <span className="blue-word">CRSU</span> <span className="gold-word">IUMS PORTAL</span>
            </h2>
            <p className="hero-tag">Integrated University Management System</p>
            <button className="hero-chat-trigger" onClick={() => onOpenChat()}>
              💬 Open Student Counselling Assistant
            </button>
          </div>

          {/* Right Mobile App QR Codes */}
          <div className="hero-qr-cards">
            <div className="qr-box">
              <div className="simulated-qr">
                <svg viewBox="0 0 100 100" width="70" height="70">
                  <rect x="0" y="0" width="100" height="100" fill="white" />
                  <rect x="8" y="8" width="28" height="28" fill="#0d5469" />
                  <rect x="14" y="14" width="16" height="16" fill="white" />
                  <rect x="18" y="18" width="8" height="8" fill="#0d5469" />
                  <rect x="64" y="8" width="28" height="28" fill="#0d5469" />
                  <rect x="70" y="14" width="16" height="16" fill="white" />
                  <rect x="74" y="18" width="8" height="8" fill="#0d5469" />
                  <rect x="8" y="64" width="28" height="28" fill="#0d5469" />
                  <rect x="14" y="70" width="16" height="16" fill="white" />
                  <rect x="18" y="74" width="8" height="8" fill="#0d5469" />
                  <rect x="44" y="15" width="8" height="16" fill="#0d5469" />
                  <rect x="44" y="44" width="14" height="14" fill="#0d5469" />
                  <rect x="65" y="48" width="10" height="18" fill="#0d5469" />
                  <rect x="44" y="70" width="12" height="12" fill="#0d5469" />
                  <rect x="70" y="70" width="16" height="16" fill="#0d5469" />
                </svg>
              </div>
              <p className="qr-caption">SCAN TO DOWNLOAD THE EMPLOYEE MOBILE APP NOW</p>
            </div>

            <div className="qr-box">
              <div className="simulated-qr">
                <svg viewBox="0 0 100 100" width="70" height="70">
                  <rect x="0" y="0" width="100" height="100" fill="white" />
                  <rect x="8" y="8" width="28" height="28" fill="#0d5469" />
                  <rect x="14" y="14" width="16" height="16" fill="white" />
                  <rect x="18" y="18" width="8" height="8" fill="#0d5469" />
                  <rect x="64" y="8" width="28" height="28" fill="#0d5469" />
                  <rect x="70" y="14" width="16" height="16" fill="white" />
                  <rect x="74" y="18" width="8" height="8" fill="#0d5469" />
                  <rect x="8" y="64" width="28" height="28" fill="#0d5469" />
                  <rect x="14" y="70" width="16" height="16" fill="white" />
                  <rect x="18" y="74" width="8" height="8" fill="#0d5469" />
                  <rect x="44" y="10" width="10" height="24" fill="#0d5469" />
                  <rect x="48" y="45" width="16" height="12" fill="#0d5469" />
                  <rect x="68" y="45" width="14" height="16" fill="#0d5469" />
                  <rect x="44" y="65" width="14" height="20" fill="#0d5469" />
                  <rect x="65" y="72" width="20" height="12" fill="#0d5469" />
                </svg>
              </div>
              <p className="qr-caption">SCAN TO DOWNLOAD THE STUDENT MOBILE APP NOW</p>
            </div>
          </div>
        </div>

        {/* Bottom stylized wave border */}
        <div className="hero-wave-accent" />
      </section>

      {/* 5. Quick Services / Portal Cards */}
      <section id="quick-services" className="portal-cards-section">
        <div className="section-title-wrap">
          <h3 className="section-title">QUICK PORTAL SERVICES</h3>
          <p className="section-desc">Access key student, academic, examination, and employee services</p>
        </div>

        <div className="portal-cards-grid">
          {portalCards.map((card) => (
            <div key={card.title} className="service-card">
              <div className="card-image-wrap">
                <img src={card.img} alt={card.title} className="card-photo" />
                <span className="card-badge">{card.tag}</span>
              </div>
              <div className="card-info">
                <h4 className="card-title">{card.title}</h4>
                <div className="card-actions-row">
                  <button
                    className="card-btn-primary"
                    onClick={() =>
                      showNotice(
                        card.title,
                        `This portal module is a demo view. Ask our AI Assistant directly about "${card.title}".`,
                        card.counsellingQuery
                      )
                    }
                  >
                    {card.action} →
                  </button>
                  <button
                    className="card-btn-counsel"
                    onClick={() => onOpenChat(card.counsellingQuery)}
                    title="Ask AI Counselling about this"
                  >
                    💬 Ask AI
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. University Official Footer */}
      <footer id="portal-footer" className="portal-official-footer">
        <div className="footer-columns">
          <div className="footer-col brand-col">
            <div className="footer-brand">
              <img src={crsuLogo} alt="CRSU Emblem" className="footer-logo" />
              <div>
                <strong>Chaudhary Ranbir Singh University</strong>
                <p>Jind, Haryana - 126102, India</p>
              </div>
            </div>
            <p className="footer-about">
              A premier State Government University established under Act 28 of 2014, imparting quality education, research, and holistic student counselling.
            </p>
          </div>

          <div className="footer-col">
            <h5>Student Helpdesk</h5>
            <ul>
              <li>📞 Helpline: 01681-241000</li>
              <li>✉ helpdesk@crsu.ac.in</li>
              <li>⏰ Mon - Fri: 9:00 AM - 5:00 PM</li>
              <li>📍 Academic Block, CRSU Campus</li>
            </ul>
          </div>

          <div className="footer-col">
            <h5>Quick Portals</h5>
            <ul>
              <li><a href="#quick-services">Online Admission 2026</a></li>
              <li><a href="#quick-services">Examination & Results</a></li>
              <li><a href="#quick-services" onClick={(e) => { e.preventDefault(); onOpenChat("What courses are available?"); }}>Programmes & Syllabi</a></li>
              <li><a href="#counselling" onClick={(e) => { e.preventDefault(); onOpenChat(); }}>AI Student Counsellor</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <p>© 2026 Chaudhary Ranbir Singh University, Jind. All Rights Reserved.</p>
          <p>AI Student Counselling Portal • Powered by RAG Pipeline</p>
        </div>
      </footer>

      {portalNotice && (
        <div className="portal-toast" role="status" aria-live="polite">
          <div className="portal-toast-head">
            <strong>ℹ️ {portalNotice.title}</strong>
            <button
              type="button"
              className="portal-toast-close"
              onClick={() => setPortalNotice(null)}
              aria-label="Close notification"
            >
              ✕
            </button>
          </div>
          <p className="portal-toast-msg">{portalNotice.message}</p>
          {portalNotice.suggestedQuery && (
            <button
              type="button"
              className="portal-toast-action"
              onClick={() => {
                const q = portalNotice.suggestedQuery;
                setPortalNotice(null);
                onOpenChat(q);
              }}
            >
              💬 Ask AI Counsellor
            </button>
          )}
        </div>
      )}
    </div>
  );
}
