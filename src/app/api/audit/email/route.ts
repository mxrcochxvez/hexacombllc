import { createHash } from "node:crypto";
import { readAuditReport } from "@/lib/audit-report";
import { createLead } from "@/lib/convex";
import { contactFromEmail, getResend } from "@/lib/email";
import { sanitizeUtm } from "@/lib/utm";

export async function POST(request: Request) {
  const body = ((await request.json().catch(() => null)) ?? {}) as Record<
    string,
    unknown
  >;
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (
    email.length > 254 ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)
  ) {
    return Response.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }
  const report = readAuditReport(body.ticket);
  if (!report || typeof body.ticket !== "string")
    return Response.json(
      { error: "Run a fresh audit to email these results." },
      { status: 400 },
    );
  if (!body.turnstileToken || typeof body.turnstileToken !== "string") {
    return Response.json(
      { error: "Complete the security check and try again." },
      { status: 400 },
    );
  }
  try {
    const verification = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({
          secret: process.env.TURNSTILE_SECRET_KEY || "",
          response: body.turnstileToken,
        }),
      },
    );
    const check = (await verification.json()) as {
      success: boolean;
      action?: string;
    };
    if (!check.success || check.action !== "audit_email") {
      return Response.json(
        { error: "Please repeat the security check." },
        { status: 400 },
      );
    }

    const host = new URL(report.website).hostname;
    const lead = await createLead({
      email,
      name: host,
      website: report.website,
      source: "audit",
      message: report.summary,
      attribution: sanitizeUtm(body.attribution),
    });
    if (!lead) throw new Error("Audit lead could not be saved");
    const resend = await getResend();
    const idempotencyKey = createHash("sha256")
      .update(body.ticket)
      .update(email)
      .digest("hex");
    const { error } = await resend.emails.send(
      {
        from: contactFromEmail(),
        to: [email],
        subject: `Your website audit for ${host}`,
        text: report.text,
      },
      { idempotencyKey },
    );
    if (error) throw new Error("Audit email provider rejected request");
    return Response.json({ success: true });
  } catch {
    return Response.json(
      {
        error:
          "We couldn’t send the report. Your results are still here. Please try again.",
      },
      { status: 503 },
    );
  }
}
