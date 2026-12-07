import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { Icon } from "./Icons";
import { api } from "../lib/api";
import { inr } from "../lib/format";
import { useCompare } from "../context/CompareContext";

const STARTERS = [
  "PG near SGSITS under ₹10,000",
  "2 BHK in Vijay Nagar",
  "What deposit should I expect?",
  "How do visits work?",
];

const GREETING =
  "Hi! I'm the RentIndore concierge. Tell me your budget, preferred area and what matters to you — or ask about deposits, commutes or booking a visit.\n\nFor example: “PG near SGSITS under ₹10,000 with Wi-Fi and food”.";

function renderInline(text) {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : (
        <span key={i}>{part}</span>
      )
    );
}

function MessageBody({ text }) {
  const blocks = [];
  (text || "").split("\n").forEach((raw) => {
    const line = raw.trim();
    if (!line) return;
    if (line.startsWith("• ")) {
      const last = blocks[blocks.length - 1];
      if (last && last.type === "list") last.items.push(line.slice(2));
      else blocks.push({ type: "list", items: [line.slice(2)] });
    } else {
      blocks.push({ type: "p", text: line });
    }
  });

  return blocks.map((block, i) =>
    block.type === "list" ? (
      <ul className="ai-msg__list" key={i}>
        {block.items.map((item, j) => (
          <li key={j}>{renderInline(item)}</li>
        ))}
      </ul>
    ) : (
      <p key={i}>{renderInline(block.text)}</p>
    )
  );
}

export default function Assistant() {
  const { ids } = useCompare();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    { id: 0, role: "assistant", text: GREETING, chips: STARTERS },
  ]);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const nextId = useRef(1);

  useEffect(() => {
    if (!open) return undefined;
    setSeen(true);
    inputRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, busy, open]);

  async function send(value) {
    const raw = (value ?? input).trim();
    if (!raw || busy) return;
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const text = raw === "Try again" && lastUser ? lastUser.text : raw;

    const history = messages
      .filter((m) => m.role === "user")
      .slice(-4)
      .map((m) => ({ role: "user", text: m.text }));

    setMessages((prev) => [...prev, { id: nextId.current++, role: "user", text }]);
    setInput("");
    setBusy(true);

    try {
      const data = await api("/assistant/chat", {
        method: "POST",
        body: { message: text, history },
      });
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          role: "assistant",
          text: data.reply,
          cards: data.cards || [],
          chips: data.chips || [],
          understood: data.understood || [],
          links: data.links || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          role: "assistant",
          text: err?.message || "I couldn't reach the server. Please try again.",
          error: true,
          chips: ["Try again"],
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  const raised = ids.length > 0;

  return (
    <>
      <button
        type="button"
        className={`ai-launcher ${open ? "is-hidden" : ""} ${raised ? "is-raised" : ""}`}
        onClick={() => setOpen(true)}
        aria-label="Open the RentIndore assistant"
        aria-expanded={open}
      >
        <span className="ai-launcher__icon">
          <Icon name="sparkles" size={18} />
        </span>
        <span>Ask RentIndore</span>
        {!seen && <span className="ai-launcher__dot" aria-hidden="true" />}
      </button>

      <section
        className={`ai-panel ${open ? "is-open" : ""} ${raised ? "is-raised" : ""}`}
        role="dialog"
        aria-label="RentIndore assistant"
        aria-hidden={!open}
      >
        <header className="ai-panel__head">
          <span className="ai-avatar">
            <Icon name="sparkles" size={18} />
          </span>
          <div>
            <strong>RentIndore Concierge</strong>
            <span>
              <span className="ai-dot" aria-hidden="true" />
              Answers from demo listings
            </span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setOpen(false)}
            aria-label="Close assistant"
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="ai-panel__messages" ref={scrollRef} aria-live="polite">
          {messages.map((message, index) => {
            const isLast = index === messages.length - 1;
            return (
              <div key={message.id} className={`ai-msg ai-msg--${message.role}`}>
                <div className="ai-msg__bubble">
                  <MessageBody text={message.text} />
                </div>

                {message.understood?.length > 0 && (
                  <div className="ai-understood">
                    {message.understood.map((item) => (
                      <span key={item.label}>
                        {item.label}: <strong>{item.value}</strong>
                      </span>
                    ))}
                  </div>
                )}

                {message.cards?.length > 0 && (
                  <div className="ai-cards">
                    {message.cards.map((card) => (
                      <Link
                        key={card.id}
                        to={`/property/${card.id}`}
                        className="ai-card"
                        onClick={() => setOpen(false)}
                      >
                        <img src={card.image} alt="" loading="lazy" />
                        <span className="ai-card__body">
                          <strong>{card.title}</strong>
                          <span>
                            {card.locality} · {inr(card.rent)}/mo
                          </span>
                          <small>
                            {card.bhkLabel} · {card.furnishing}
                          </small>
                        </span>
                        {card.match && (
                          <span className="ai-card__match">{card.match.score}%</span>
                        )}
                      </Link>
                    ))}
                  </div>
                )}

                {message.links?.length > 0 && (
                  <div className="ai-links">
                    {message.links.map((link) => (
                      <Link
                        key={link.to + link.label}
                        to={link.to}
                        className="btn btn-outline btn-sm"
                        onClick={() => setOpen(false)}
                      >
                        {link.label}
                        <Icon name="arrow-right" size={13} />
                      </Link>
                    ))}
                  </div>
                )}

                {isLast && !busy && message.chips?.length > 0 && (
                  <div className="ai-chips">
                    {message.chips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        className="ai-chip"
                        onClick={() => send(chip)}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {busy && (
            <div className="ai-msg ai-msg--assistant">
              <div className="ai-typing" role="status" aria-label="Assistant is typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </div>

        <form
          className="ai-panel__form"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about rent, areas or visits…"
            aria-label="Message the RentIndore assistant"
            maxLength={500}
            autoComplete="off"
          />
          <button
            type="submit"
            className="ai-send"
            disabled={!input.trim() || busy}
            aria-label="Send message"
          >
            <Icon name="send" size={17} />
          </button>
        </form>

        <p className="ai-panel__note">
          Demo assistant · prices, availability and verification states are demo data. Always
          visit and verify before paying.
        </p>
      </section>
    </>
  );
}
