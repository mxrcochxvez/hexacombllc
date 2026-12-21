"use client";

import { useEffect, useState, useRef } from "react";
import { getConsent, setConsent } from "@/lib/consent";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const check = () => setVisible(getConsent() === null);
    check();

    window.addEventListener("cookie-consent-change", check);
    return () => window.removeEventListener("cookie-consent-change", check);
  }, []);

  // Move focus into banner when it appears
  useEffect(() => {
    if (visible && bannerRef.current) {
      bannerRef.current.focus();
    }
  }, [visible]);

  if (!visible) return null;

  // Plain CSS classes (globals.css): this app does not load Tailwind utilities.
  return (
    <div
      ref={bannerRef}
      className="cookie-banner"
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      tabIndex={-1}
    >
      <div className="cookie-banner-inner">
        <p className="cookie-banner-text">
          We use cookies to analyze site traffic. By clicking Accept, you consent to our use of
          cookies.
        </p>
        {/* Accept and Decline share one style so neither choice is pushed. */}
        <div className="cookie-banner-actions">
          <button type="button" className="cookie-banner-button" onClick={() => setConsent("accepted")}>
            Accept
          </button>
          <button type="button" className="cookie-banner-button" onClick={() => setConsent("declined")}>
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}
