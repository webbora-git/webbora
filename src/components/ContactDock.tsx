import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { WhatsAppIcon } from "@/components/site-ui";
import { contextMessage, whatsappLink } from "@/lib/contact";

/** Floating buttons, bottom right: chat (opens the chat on the contact page) above WhatsApp. */
export function ContactDock() {
  const { pathname } = useLocation();
  const msg = contextMessage(pathname, "Chat");
  // Phones: hide while scrolling down so the buttons never sit on top of text; show again on scroll up or at the page ends.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      const atEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 80;
      if (y < 120 || atEnd) { setHidden(false); last = y; return; }
      if (Math.abs(y - last) < 12) return;
      setHidden(y > last);
      last = y;
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className="dock" data-hidden={hidden}>
      <Link to="/contact" {...(pathname === "/contact" ? {} : { search: { msg } })} hash="chat" className="dock-btn" data-kind="chat" aria-label="Chat with us" aria-describedby="dock-tip-chat">
        <MessageCircle className="dock-icon" />
        <span id="dock-tip-chat" role="tooltip" className="dock-tip">
          <span className="dock-tip-title">We're online</span>
          <span className="dock-tip-text">We usually reply within minutes, and never later than 24 hours. Support is free for every client.</span>
        </span>
      </Link>
      <a href={whatsappLink(msg)} target="_blank" rel="noopener noreferrer" className="dock-btn" data-kind="wa" aria-label="WhatsApp us" aria-describedby="dock-tip-wa">
        <WhatsAppIcon className="dock-icon" />
        <span id="dock-tip-wa" role="tooltip" className="dock-tip">
          <span className="dock-tip-title">Message us on WhatsApp</span>
          <span className="dock-tip-text">Chat to us directly.</span>
        </span>
      </a>
    </div>
  );
}
