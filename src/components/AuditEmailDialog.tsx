"use client";

import { useEffect, useRef, useState } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { getUtm } from "@/lib/utmClient";

const siteKey =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "0x4AAAAAADC6NwtGoO-9AuVg";

export default function AuditEmailDialog({
  ticket,
  host,
  finding,
}: {
  ticket: string | null;
  host: string;
  finding?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const firstClose = useRef(true);
  const trigger = useRef<HTMLButtonElement>(null);
  const widget = useRef<TurnstileInstance>(null);
  const [open, setOpen] = useState(true);
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!token || status === "sending") return;
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/audit/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket,
          email,
          turnstileToken: token,
          attribution: getUtm(),
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Please try again.");
      }
      setStatus("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
      setStatus("idle");
      setToken("");
      widget.current?.reset();
    }
  }
  return (
    <>
      <button
        type="button"
        className="hobro-deck-btn hobro-deck-btn-solid"
        ref={trigger}
        onClick={() => setOpen(true)}
      >
        Email my results
      </button>
      <dialog
        className="audit-email"
        ref={dialog}
        aria-labelledby="audit-email-title"
        onClose={() => {
          setOpen(false);
          setToken("");
          if (firstClose.current) {
            firstClose.current = false;
            document.getElementById("audit-results-heading")?.focus();
          } else {
            trigger.current?.focus();
          }
        }}
      >
        <p className="hobro-kicker">Website audit · {host}</p>
        <h2 id="audit-email-title">
          {status === "sent"
            ? "Your report is on its way."
            : "Would you like these results emailed to you?"}
        </h2>
        {status !== "sent" && finding && <p className="audit-email-finding"><strong>From your report</strong> {finding}</p>}
        {status === "sent" ? (
          <p>We sent a copy to {email}.</p>
        ) : ticket ? (
          <form onSubmit={send}>
            <label htmlFor="audit-email-address">Your email address</label>
            <input
              id="audit-email-address"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={status === "sending"}
            />
            <p>
              Hexacomb will save your email and website with this audit and send
              you a copy of the findings.
            </p>
            {open && (
              <Turnstile
                ref={widget}
                siteKey={siteKey}
                options={{ action: "audit_email", size: "flexible" }}
                onSuccess={(value) => {
                  setToken(value);
                  setError("");
                }}
                onExpire={() => setToken("")}
                onError={() => {
                  setToken("");
                  setError(
                    "The security check couldn’t load. You can still read your report below.",
                  );
                }}
              />
            )}
            {error && <p role="alert">{error}</p>}
            <button
              className="hobro-deck-btn hobro-deck-btn-solid"
              disabled={!token || status === "sending"}
            >
              {status === "sending" ? "Sending…" : "Email my report"}
            </button>
          </form>
        ) : (
          <p>
            Email delivery is currently unavailable. You can still read and copy
            your results.
          </p>
        )}
        <button
          type="button"
          className="audit-email-dismiss"
          onClick={() => dialog.current?.close()}
        >
          {status === "sent" ? "Back to my results" : "Just show my results"}
        </button>
      </dialog>
    </>
  );
}
