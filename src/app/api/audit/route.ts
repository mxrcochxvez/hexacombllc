import { NextRequest, NextResponse } from "next/server";
import { buildPriorities, developerBrief, sectionTitles, type AuditCheck } from "@/lib/audit-action-plan";
import { inspectPage } from "@/lib/audit-page";
import { signAuditReport } from "@/lib/audit-report";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";

interface AuditSection {
  score: number;
  summary: string;
  checks: AuditCheck[];
}

interface AiBinding {
  run(
    model: string,
    input: {
      messages: Array<{ role: "system" | "user"; content: string }>;
      max_tokens?: number;
      temperature?: number;
    }
  ): Promise<unknown>;
}

declare global {
  interface CloudflareEnv {
    AI?: AiBinding;
  }
}

const MAX_HTML_BYTES = 1_000_000;
const FETCH_TIMEOUT_MS = 8_000;
const RECOMMENDATION_MODEL = "@cf/meta/llama-3.1-8b-instruct";

function isBlockedHostname(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (
    !host.includes(".") || host.includes(":") || host.endsWith(".local") || host.endsWith(".internal") ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "0.0.0.0" ||
    host === "::1"
  ) {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) return false;

  const parts = ipv4Match.slice(1).map(Number);
  if (parts.some((part) => part < 0 || part > 255)) return true;

  const [a, b] = parts;
  return (
    a === 0 || a >= 224 || (a === 100 && b >= 64 && b <= 127) ||
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254)
  );
}

function normalizeAuditUrl(rawUrl: unknown) {
  if (!rawUrl || typeof rawUrl !== "string" || rawUrl.length > 2048) {
    throw new Error("Enter a public website URL.");
  }

  const withProtocol = /^https?:\/\//i.test(rawUrl.trim())
    ? rawUrl.trim()
    : `https://${rawUrl.trim()}`;
  const url = new URL(withProtocol);

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("The URL must start with http:// or https://.");
  }

  if (url.username || url.password || url.port || isBlockedHostname(url.hostname)) {
    throw new Error("Enter a public business website, not a local or private address.");
  }

  url.hash = "";
  return url;
}

function scoreFromChecks(checks: AuditCheck[]) {
  const points = checks.reduce((total, check) => {
    if (check.status === "good") return total + 1;
    if (check.status === "warning") return total + 0.5;
    return total;
  }, 0);

  return Math.round((points / checks.length) * 100);
}

async function readLimitedText(response: Response) {
  if (!response.body) return response.text();

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let text = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const remaining = MAX_HTML_BYTES - received;
    if (value.byteLength > remaining) {
      text += decoder.decode(value.subarray(0, remaining), { stream: true });
      await reader.cancel();
      break;
    }
    received += value.byteLength;
    text += decoder.decode(value, { stream: true });
  }

  text += decoder.decode();
  return text;
}

function analyzeSite(url: URL, html: string, loadMs: number, status: number) {
  const page = inspectPage(html, url);
  const { title, description, h1Count, firstH1, canonical, viewport, ogTitle, missingAlt, imageCount, siteName, firstParagraph } = page;
  const structuredData = page.hasSchema;
  const hasRobotsBlock = /\b(noindex|none)\b/i.test(page.robots);
  const htmlBytes = new TextEncoder().encode(html).length;
  const mixedContent = url.protocol === "https:" && /<(?:img|script|iframe|source|link)\b[^>]*?\s(?:src|href)=["']http:\/\//i.test(html);

  const seoChecks: AuditCheck[] = [
    title
      ? {
          label: "Google result title",
          status: title.length > 65 ? "warning" : "good",
          message:
            title.length > 65
              ? `The page title starts “${title.slice(0, 85)}”. Its ${title.length} characters may be shortened in search results.`
              : "The page has a clear title for search results.",
        }
      : {
          label: "Google result title",
          status: "bad",
          message: "The page is missing the title Google usually shows first.",
        },
    description
      ? {
          label: "Search description",
          status: description.length < 70 || description.length > 170 ? "warning" : "good",
          message:
            description.length < 70 || description.length > 170
              ? `The description is ${description.length} characters. It begins “${description.slice(0, 90)}”. Check that the main offer fits in the opening sentence.`
              : "The page has a search description that can help customers choose you.",
        }
      : {
          label: "Search description",
          status: "bad",
          message: "The page is missing the short sales pitch people see on Google.",
        },
    h1Count === 1 && firstH1
      ? {
          label: "Main page headline",
          status: "good",
          message: `The page has one main headline: "${firstH1.slice(0, 80)}${firstH1.length > 80 ? "..." : ""}"`,
        }
      : {
          label: "Main page headline",
          status: h1Count === 0 ? "bad" : "warning",
          message:
            h1Count === 0
              ? "The page is missing a main headline, which makes the message harder for Google and customers to understand."
              : h1Count === 1 ? "The page has one H1 heading, but its text is empty." : `The HTML contains ${h1Count} H1 headings. The first reads “${firstH1.slice(0, 70)}”.`,
        },
    canonical
      ? {
          label: "Preferred page address",
          status: "good",
          message: "The page tells search engines which URL is the official version.",
        }
      : {
          label: "Preferred page address",
          status: "warning",
          message: "The page does not declare its preferred URL, which can split search value across duplicates.",
        },
    structuredData
      ? {
          label: "Business context for Google",
          status: "good",
          message: "Structured data is present, which can help search engines understand the business.",
        }
      : {
          label: "Business context for Google",
          status: "warning",
          message: "The page HTML contains no JSON-LD script. Other structured-data formats may be present.",
        },
  ];

  const speedChecks: AuditCheck[] = [
    {
      label: "First response",
      status: loadMs < 900 ? "good" : loadMs < 1800 ? "warning" : "bad",
      message:
        loadMs < 900
          ? `The server responded quickly in ${loadMs}ms.`
          : loadMs < 1800
            ? `The server took ${loadMs}ms to respond. Customers may feel a slight delay.`
            : `The server took ${loadMs}ms to respond. That can feel slow before the page even appears.`,
    },
    {
      label: "Page size",
      status: htmlBytes < 250_000 ? "good" : htmlBytes < 700_000 ? "warning" : "bad",
      message: `The audit read ${Math.round(htmlBytes / 1000)} kB of uncompressed HTML${htmlBytes >= MAX_HTML_BYTES ? " (scan limit reached)" : ""}. Images, scripts, and stylesheets are measured separately by a browser.`,
    },
    viewport
      ? {
          label: "Mobile layout signal",
          status: "good",
          message: "The page includes a viewport setting for mobile browsers.",
        }
      : {
          label: "Mobile layout signal",
          status: "bad",
          message: "The page is missing the mobile viewport setting, a common cause of broken phone layouts.",
        },
  ];

  const issueChecks: AuditCheck[] = [
    status >= 200 && status < 400
      ? {
          label: "Page availability",
          status: "good",
          message: `The page returned a healthy ${status} status.`,
        }
      : {
          label: "Page availability",
          status: "bad",
          message: `The page returned status ${status}. Some customers or search engines may not reach it correctly.`,
        },
    url.protocol === "https:"
      ? {
          label: "Secure connection",
          status: "good",
          message: "The page uses HTTPS, so visitors see a secure connection.",
        }
      : {
          label: "Secure connection",
          status: "bad",
          message: "The final page address uses HTTP.",
        },
    mixedContent
      ? {
          label: "Mixed security",
          status: "warning",
          message: "The page appears to load some insecure assets, which can cause browser warnings or broken content.",
        }
      : {
          label: "Mixed security",
          status: "good",
          message: "No obvious insecure asset links were found on the page.",
        },
    imageCount === 0 || missingAlt === 0
      ? {
          label: "Image descriptions",
          status: "good",
          message:
            imageCount === 0
              ? "No image tags were detected on the initial page."
              : "Images include alt text, which helps accessibility and search context.",
        }
      : {
          label: "Image descriptions",
          status: missingAlt > 3 ? "bad" : "warning",
          message: `${missingAlt} image${missingAlt === 1 ? "" : "s"} appear to be missing alt text, which can exclude customers using assistive tools.`,
        },
    hasRobotsBlock
      ? {
          label: "Search visibility",
          status: "bad",
          message: "A robots meta tag in the page HTML requests exclusion from search results.",
        }
      : {
          label: "Search visibility",
          status: "good",
          message: "The page metadata allows search engines to index it.",
        },
    ogTitle
      ? {
          label: "Share preview",
          status: "good",
          message: "The page has social sharing metadata for a better preview.",
        }
      : {
          label: "Share preview",
          status: "warning",
          message: "The HTML has no Open Graph title for messaging and social previews.",
        },
    page.hasTel
      ? {
          label: "Click-to-call",
          status: "good",
          message: "A visitor on a phone can tap a number to call.",
        }
      : {
          label: "Click-to-call",
          status: "warning",
          message: "The page HTML has no link that opens a phone dialer.",
        },
  ];

  const seoScore = scoreFromChecks(seoChecks);
  const speedScore = scoreFromChecks(speedChecks);
  const issueScore = scoreFromChecks(issueChecks);
  const journeyScore = scoreFromChecks(page.journey);
  const overall = Math.round((seoScore + speedScore + issueScore + journeyScore) / 4);
  const allChecks = [...seoChecks, ...speedChecks, ...issueChecks, ...page.journey];
  const snippetSource = description || firstParagraph;
  const previewTitle = title.slice(0, 220) || siteName;
  const previewDescription = snippetSource
    ? snippetSource.length > 157
      ? `${snippetSource.slice(0, 157).trimEnd()}...`
      : snippetSource
    : "No description was found. A search engine may select text from the page.";
  let limitation: AuditCheck | undefined;
  if (status < 200 || status >= 400) {
    limitation = { label: "Page availability", status: "bad", message: `The request to this address returned HTTP ${status}. The audit could not verify the intended page.` };
  } else if (!page.document) {
    limitation = { label: "Page content", status: "warning", message: "The initial HTML contained no visible text or images the preview could use. The page may build its content with JavaScript." };
  }
  const inquiry = limitation ? null : page.inquiry;
  // The owner review covers the actual inquiry path. Keep the follow-up list
  // focused on other findings instead of prescribing a second contact channel.
  const followUp = inquiry ? allChecks.filter(check => check.label !== "Click-to-call" && check.label !== "Effort to fill out the first form") : allChecks;
  const priorities = buildPriorities(limitation ? [limitation] : followUp);
  const headline = priorities[0]?.title ?? "Your page passed all measured checks";
  const scannedAt = new Date().toISOString();

  const sections: Record<string, AuditSection> = limitation ? {} : {
      journey: {
        score: journeyScore,
        summary: "What a first-time visitor can find and do on this page.",
        checks: page.journey,
      },
      seo: {
        score: seoScore,
        summary: "The page title, description, headings, and instructions available to search engines.",
        checks: seoChecks,
      } satisfies AuditSection,
      speed: {
        score: speedScore,
        summary: "Timing from this request, HTML size, and the mobile viewport setting.",
        checks: speedChecks,
      } satisfies AuditSection,
      issues: {
        score: issueScore,
        summary: "Page availability, secure resources, image descriptions, and sharing details.",
        checks: issueChecks,
      } satisfies AuditSection,
    };
  const ownerTest = limitation || inquiry ? null : page.ownerTest;
  return {
    url: url.toString(),
    finalUrl: url.toString(),
    scannedAt,
    overall: limitation ? null : overall,
    headline,
    preview: {
      title: previewTitle,
      description: previewDescription,
      displayUrl: url.hostname.replace(/^www\./, ""),
      siteName,
      href: `${url.protocol}//${url.hostname}${url.pathname === "/" ? "" : url.pathname}`,
    },
    snapshot: page.document,
    priorities,
    ownerTest,
    inquiry,
    shareText: developerBrief(url.href, scannedAt, priorities, ownerTest, inquiry),
    sections,
  };
}

function extractAiText(response: unknown) {
  if (!response || typeof response !== "object") return "";

  const record = response as Record<string, unknown>;
  const value = record.response ?? record.result ?? record.text;

  return typeof value === "string" ? value.trim() : "";
}

function parseRecommendations(text: string) {
  return text
    .split(/\n+/)
    .map((line) =>
      line
        .replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "")
        .replace(/\*\*/g, "")
        .trim()
    )
    .filter((line) => !/^based on\b/i.test(line))
    .filter(Boolean)
    .slice(0, 4);
}

async function getAiRecommendations(audit: ReturnType<typeof analyzeSite>) {
  try {
    if (audit.overall === null || !audit.priorities.length) return undefined;
    const { env } = getCloudflareContext();
    if (!env.AI) return undefined;

    const findings = Object.entries(audit.sections)
      .map(([sectionName, section]) => {
        const weakChecks = section.checks
          .filter((check) => check.status !== "good")
          .map((check) => `${check.label}: ${check.message}`)
          .join("; ");
        return `${sectionName.toUpperCase()} score ${section.score}: ${section.summary}${weakChecks ? ` Weak spots: ${weakChecks}` : ""}`;
      })
      .join("\n");

    const response = await env.AI.run(RECOMMENDATION_MODEL, {
      temperature: 0.2,
      max_tokens: 260,
      messages: [
        {
          role: "system",
          content:
            "You write concise website improvement recommendations for small business CEOs. Avoid jargon. Focus on business impact and practical next steps. Return only 3 or 4 bullet lines.",
        },
        {
          role: "user",
          content: `Website: ${audit.finalUrl}\nOverall score: ${audit.overall}\nFindings:\n${findings}`,
        },
      ],
    });

    const recommendations = parseRecommendations(extractAiText(response));
    return recommendations.length > 0 ? recommendations : undefined;
  } catch (err) {
    console.warn("AI audit recommendations unavailable:", err);
    return undefined;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { url?: unknown };
    const url = normalizeAuditUrl(body.url);
    const start = Date.now();

    let finalUrl = url;
    const options: RequestInit = {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent": "HexacombWebsiteAudit/1.0 (+https://hexacombllc.com)",
        Accept: "text/html,application/xhtml+xml",
      },
    };
    let response = await fetch(finalUrl, options);
    for (let redirects = 0; [301, 302, 303, 307, 308].includes(response.status); redirects++) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location || redirects >= 4) throw new Error("The website redirects too many times or has an incomplete redirect.");
      const next = new URL(location, finalUrl);
      if (!["https:", "http:"].includes(next.protocol)) throw new Error("The site redirected away from a public web page.");
      finalUrl = normalizeAuditUrl(next.href);
      response = await fetch(finalUrl, options);
    }

    const loadMs = Date.now() - start;
    const contentType = response.headers.get("content-type") ?? "";

    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      return NextResponse.json(
        { error: "That URL did not return a web page we can audit." },
        { status: 400 }
      );
    }

    const html = await readLimitedText(response);
    const audit = analyzeSite(finalUrl, html, loadMs, response.status);
    async function finishReport() {
      let timeout: number | undefined;
      const recommendations = await Promise.race([
        getAiRecommendations(audit),
        new Promise<undefined>(resolve => { timeout = setTimeout(resolve, 3500); }),
      ]).finally(() => clearTimeout(timeout));

      const reportText = [
        `Website audit for ${audit.finalUrl}\n${audit.scannedAt.slice(0, 10)} · ${audit.overall === null ? "Limited scan" : `Page score ${audit.overall}/100`}`,
        ...(audit.inquiry ? [
          audit.inquiry.title, audit.inquiry.path, audit.inquiry.evidence, audit.inquiry.decision,
          `How to measure it: ${audit.inquiry.measure}`,
        ] : []),
        audit.inquiry ? "Other page checks" : "What to do first",
        ...(audit.priorities.length
          ? audit.priorities.map((item, index) => `${index + 1}. ${item.title}\n${item.impact}`)
          : [audit.inquiry ? "No further fixes were prioritized by this scan." : audit.headline]),
        `Message for your web developer\n\n${audit.shareText}`,
        ...(audit.overall === null ? [] : ["Detailed findings"]),
        ...Object.entries(audit.sections).map(([key, section]) => [
          `${sectionTitles[key as keyof typeof sectionTitles]} · ${section.score}/100`,
          section.summary,
          ...section.checks.map(check => `• ${check.label} — ${check.message}`),
        ].join("\n")),
        ...(recommendations || []),
      ].join("\n\n");
      const emailTicket = signAuditReport({ website: finalUrl.href, text: reportText, summary: audit.shareText });
      return { emailTicket, recommendations };
    }

    if (!request.headers.get("accept")?.includes("application/x-ndjson")) {
      return NextResponse.json({ ...audit, ...await finishReport() });
    }

    // Show the inspected page while optional recommendations are being written.
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        controller.enqueue(encoder.encode(JSON.stringify(audit) + "\n"));
        controller.enqueue(encoder.encode(JSON.stringify(await finishReport()) + "\n"));
        controller.close();
      },
    });
    return new Response(stream, { headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
    } });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === "TimeoutError"
          ? "The site took too long to respond. That is already a customer experience problem."
          : err.message
        : "We could not audit that site. Please check the URL and try again.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
