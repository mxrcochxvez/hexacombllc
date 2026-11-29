import { createHmac, timingSafeEqual } from "node:crypto";

type Report = { website: string; text: string; summary: string };

// The email endpoint accepts only a short-lived report produced by this audit.
export function signAuditReport(report: Report): string | null {
  const secret = process.env.LEAD_INGEST_SECRET;
  if (!secret) return null;
  const payload = Buffer.from(
    JSON.stringify({ ...report, expires: Date.now() + 3600_000 }),
  ).toString("base64url");
  return `${payload}.${signature(payload, secret).toString("base64url")}`;
}

function signature(payload: string, secret: string) {
  return createHmac("sha256", secret)
    .update("audit-report-v1.")
    .update(payload)
    .digest();
}

export function readAuditReport(ticket: unknown): Report | null {
  const secret = process.env.LEAD_INGEST_SECRET;
  if (!secret || typeof ticket !== "string" || ticket.length > 64_000)
    return null;
  const [payload, mac, extra] = ticket.split(".");
  if (!payload || !mac || extra !== undefined) return null;
  const expected = signature(payload, secret);
  const received = Buffer.from(mac, "base64url");
  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  )
    return null;
  const report = JSON.parse(Buffer.from(payload, "base64url").toString());
  return report.expires > Date.now() ? report : null;
}
