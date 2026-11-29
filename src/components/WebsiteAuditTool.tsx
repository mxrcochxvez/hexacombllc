"use client";

import { useCallback, useState } from "react";
import AuditWalkthrough from "./AuditWalkthrough";
import AuditEmailDialog from "./AuditEmailDialog";
import "./website-audit.css";
import { sectionTitles, type AuditPriority, type AuditCheck } from "@/lib/audit-action-plan";
import type { InquiryReview } from "@/lib/audit-inquiry";
import { track } from "@/lib/analytics";

type AuditStatus = AuditCheck["status"];

interface AuditSection {
  score: number;
  summary: string;
  checks: AuditCheck[];
}

interface AuditResult {
  url: string;
  finalUrl: string;
  scannedAt: string;
  overall: number | null;
  headline: string;
  preview: {
    title: string;
    description: string;
    displayUrl: string;
    siteName: string;
    href: string;
  };
  priorities: AuditPriority[];
  shareText: string;
  ownerTest: string | null;
  inquiry: InquiryReview | null;
  emailTicket: string | null;
  snapshot: string | null;
  recommendations?: string[];
  sections: {
    journey: AuditSection;
    seo: AuditSection;
    speed: AuditSection;
    issues: AuditSection;
  };
}

function statusWord(status: AuditStatus) {
  if (status === "good") return "Clear";
  if (status === "warning") return "Watch";
  return "Fix";
}

function statusClass(status: AuditStatus) {
  return `hobro-audit-status hobro-audit-status-${status}`;
}

export default function WebsiteAuditTool() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<AuditResult | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const [walked, setWalked] = useState(false);
  const finishWalkthrough = useCallback(() => setWalked(true), []);
  const showReport = status === "success" && walked;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setError("");
    setResult(null);
    setCopyState("idle");
    setWalked(false);
    track("website_audit_submit", { hasUrl: !!url.trim() });

    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
        body: JSON.stringify({ url }),
      });
      if (!response.ok) {
        const data = await response.json() as { error?: string };
        throw new Error(data.error || "We could not audit that site.");
      }
      if (!response.body) throw new Error("The report could not be loaded.");
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let audit: AuditResult | null = null;
      let complete = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += value;
        let newline: number;
        while ((newline = buffer.indexOf("\n")) !== -1) {
          const part = JSON.parse(buffer.slice(0, newline));
          buffer = buffer.slice(newline + 1);
          if (!audit) {
            audit = part as AuditResult;
            setResult(audit);
          } else {
            setResult({ ...audit, ...part });
            complete = true;
          }
        }
      }
      if (!audit || !complete) throw new Error("The connection ended early. Please run the audit again.");
      setStatus("success");
      track("website_audit_success", { overall: audit.overall });
    } catch (err) {
      setResult(null);
      setStatus("error");
      setError(err instanceof Error ? err.message : "We could not audit that site.");
      track("website_audit_error", {
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  async function copyBrief() {
    if (!result?.shareText) return;
    try {
      await navigator.clipboard.writeText(result.shareText);
      setCopyState("copied");
      track("website_audit_copy_brief");
    } catch {
      setCopyState("manual");
    }
  }

  return (
    <div className="hobro-audit">
      <form className="hobro-audit-form" onSubmit={handleSubmit} aria-label="Website audit form">
        <label htmlFor="audit-url">Your website</label>
        <div className="hobro-audit-row">
          <input
            id="audit-url"
            name="url"
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder="https://yourbusiness.com"
            value={url}
            onChange={(event) => setUrl(event.currentTarget.value)}
            disabled={status === "loading" || (!!result && !walked)}
            required
            aria-required="true"
            aria-describedby="audit-url-hint"
          />
          <button
            type="submit"
            className="hobro-deck-btn hobro-deck-btn-solid"
            disabled={status === "loading" || (!!result && !walked)}
            aria-busy={status === "loading" || undefined}
          >
            {status === "loading" ? "Reading the page…" : "Check my website"}
          </button>
        </div>
        <p id="audit-url-hint">One public page. Written for the person who owns the business.</p>
        {status === "error" ? (
          <p className="hobro-audit-error" role="alert" aria-live="assertive">
            {error}
          </p>
        ) : null}
      </form>

      {status === "loading" && !result ? (
        <div className="hobro-audit-loading" role="status" aria-live="polite" aria-busy="true">
          <p>Checking the page a customer sees first…</p>
        </div>
      ) : null}

      {result && <div className="audit-tour-wrap">
        <AuditWalkthrough finished={walked} snapshot={result.snapshot} host={result.preview.displayUrl} onFinish={finishWalkthrough} />
        {!walked && <button className="audit-email-dismiss" type="button" onClick={finishWalkthrough}>Skip walkthrough</button>}
        {walked && status === "loading" && <p role="status">Finishing your report…</p>}
      </div>}

      {result && showReport ? (
        <section
          className="hobro-audit-report"
          aria-labelledby="audit-results-heading"
          tabIndex={-1}
        >
          <header className="audit-report-heading">
            <div>
              <p className="audit-eyebrow">Your results · {new Date(result.scannedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
              <h2 id="audit-results-heading" tabIndex={-1}>Website audit report</h2>
              <p className="audit-address">{result.finalUrl}</p>
            </div>
          </header>

          <nav className="audit-section-links" aria-label="Report sections">
            {result.inquiry && <a href="#audit-inquiry">Customer inquiry</a>}
            {(!result.inquiry || result.priorities.length > 0) && <a href="#audit-plan">Action plan</a>}
            <a href="#audit-developer">Developer brief</a>
            {result.overall !== null && <a href="#audit-findings">Detailed findings</a>}
          </nav>

          {result.inquiry && <section id="audit-inquiry" className="audit-report-section audit-inquiry" aria-labelledby="audit-inquiry-title">
            <p className="audit-eyebrow">Customer inquiry</p>
            <h2 id="audit-inquiry-title">{result.inquiry.title}</h2>
            <p className="audit-inquiry-path">{result.inquiry.path}</p>
            <p>{result.inquiry.evidence}</p>
            <h3>What I’d do</h3>
            <p>{result.inquiry.decision}</p>
            <h3>How to tell if it helps</h3>
            <p>{result.inquiry.measure}</p>
          </section>}

          {(!result.inquiry || result.priorities.length > 0) && <section id="audit-plan" className="audit-report-section" aria-labelledby="audit-plan-title">
            <h2 id="audit-plan-title">{result.inquiry ? "Other fixes to consider" : "What to do first"}</h2>
            {result.priorities.length ? <ol className="audit-tasks">
              {result.priorities.map(item => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.impact}</p>
                  <dl>
                    <dt>What we found</dt><dd>{item.evidence}</dd>
                    <dt>Ask your developer</dt><dd>{item.request}</dd>
                    <dt>How to check it</dt><dd>{item.verify}</dd>
                  </dl>
                </li>
              ))}
            </ol> : <p>{result.headline}.</p>}
            {result.ownerTest && <aside className="audit-owner-test">
              <h3>Try it on your phone</h3>
              <p>{result.ownerTest}</p>
            </aside>}
          </section>}

          <section id="audit-developer" className="audit-handoff audit-report-section" aria-labelledby="audit-developer-title">
            <h2 id="audit-developer-title">A message for your web developer</h2>
            <p>Send the page address, findings, and checks to the person who maintains your site.</p>
            <div className="audit-handoff-actions">
              <button type="button" className="hobro-deck-btn hobro-deck-btn-solid" onClick={() => void copyBrief()}>
                {copyState === "copied" ? "Brief copied" : "Copy developer brief"}
              </button>
              <AuditEmailDialog ticket={result.emailTicket} host={result.preview.displayUrl} finding={result.inquiry?.evidence ?? result.priorities[0]?.evidence} />
            </div>
            {copyState === "manual" ? <label className="audit-manual-copy">
              Select the brief below and copy it
              <textarea readOnly value={result.shareText} onFocus={e => e.currentTarget.select()} />
            </label> : <details className="audit-brief-preview">
              <summary>Read the message</summary>
              <p>{result.shareText}</p>
            </details>}
            <span role="status" className="sr-only">{copyState === "copied" ? "Developer brief copied to clipboard." : ""}</span>
          </section>

          {result.overall !== null && <section id="audit-findings" className="audit-report-section" aria-labelledby="audit-findings-title">
            <h2 id="audit-findings-title">Detailed findings</h2>
            <p>Technical score: {result.overall}/100. These checks cover the page HTML and one server response.</p>
            <figure className="hobro-audit-listing">
              <h3>Search listing preview</h3>
              <figcaption className="sr-only">An example listing based on this page’s metadata.</figcaption>
              <div
                className="growth-google-window"
                role="img"
                aria-label={`Google result preview. Title: ${result.preview.title}. ${result.preview.description}`}
              >
                <div className="growth-google-chrome" aria-hidden="true">
                  <svg className="growth-google-mark" viewBox="0 0 24 24" width="28" height="28">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.72z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  <div className="growth-google-search">
                    <span>{result.preview.siteName}</span>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#5f6368" strokeWidth="2">
                      <circle cx="11" cy="11" r="7" />
                      <path d="M20 20l-3.2-3.2" />
                    </svg>
                  </div>
                </div>
                <div className="growth-google-result">
                  <div className="growth-google-cite">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className="growth-google-favicon"
                      src={`https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(result.preview.displayUrl)}`}
                      alt=""
                      width={26}
                      height={26}
                    />
                    <div>
                      <p className="growth-google-site">{result.preview.siteName}</p>
                      <p className="growth-google-url">{result.preview.href}</p>
                    </div>
                  </div>
                  <p className="growth-google-title">{result.preview.title}</p>
                  <p className="growth-google-snippet">{result.preview.description}</p>
                </div>
              </div>
              <p>Google can choose a different title or description for each search.</p>
            </figure>

            <div className="audit-detail-groups">

              {Object.entries(result.sections).map(([key, section]) => (
                <details key={key}>
                  <summary>
                    <strong>{sectionTitles[key as keyof typeof sectionTitles]}</strong>
                    <span>{section.checks.filter(check => check.status === "good").length} of {section.checks.length} checks passed</span>
                  </summary>
                  <p>{section.summary}</p>
                  <ul>
                    {section.checks.map((check) => (
                      <li key={check.label} data-status={check.status}>
                        <span className={statusClass(check.status)} aria-hidden="true">
                          {statusWord(check.status)}
                        </span>
                        <strong>
                          {check.label}
                          <span className="sr-only"> {statusWord(check.status)}.</span>
                        </strong>
                        <p>{check.message}</p>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </section>}

          {result.recommendations && result.recommendations.length > 0 ? (
            <div className="hobro-audit-extra">
              <h2>Further recommendations</h2>
              <ul>
                {result.recommendations.map((recommendation) => (
                  <li key={recommendation}>{recommendation}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="hobro-audit-actions">
            <a
              href="#contact"
              className="hobro-deck-btn hobro-deck-btn-solid"
              data-track="audit_talk_through_report"
              onClick={() => {
                try {
                  const context = result.shareText
                    ? `I ran the free audit on ${result.finalUrl}. ${result.headline} Here's what it gave me to share:\n\n${result.shareText}\n\nWhat would you do first?`
                    : `I ran the free audit on ${result.finalUrl}. ${result.headline} What would you do first?`;
                  sessionStorage.setItem("hexacomb-contact-context", context);
                } catch {
                  /* storage unavailable; contact form still works */
                }
              }}
            >
              Talk through this report
            </a>
          </div>
        </section>
      ) : null}
    </div>
  );
}
