import type { InquiryReview } from "./audit-inquiry";

export type AuditCheck = {
  label: string;
  status: "good" | "warning" | "bad";
  message: string;
};

export const sectionTitles = {
  journey: "Contact and navigation",
  seo: "Search visibility",
  speed: "Speed and mobile layout",
  issues: "Trust and accessibility",
} as const;

type Guidance = {
  title: string;
  impact: string;
  request: string;
  verify: string;
};

export type AuditPriority = Guidance & {
  evidence: string;
  status: AuditCheck["status"];
};

// Within each severity, put access and the customer's next step ahead of polish.
const guidance: Record<string, Guidance> = {
  "Page availability": {
    title: "Check whether customers can open this page",
    impact: "A visitor who reaches an error page may never see your offer.",
    request: "Please open this address while signed out, confirm which page customers should reach, and check the response from the hosting service. If only automated requests are blocked, let me know.",
    verify: "Open the link in a private browser window on your phone. You should see the intended page.",
  },
  "Page content": {
    title: "Check what appears on the first visit",
    impact: "This scan could read too little of the page to assess the customer experience.",
    request: "Please compare the initial HTML with the page after JavaScript loads. Confirm that the main offer and contact option appear for a new visitor, and tell me which parts require JavaScript.",
    verify: "Open a private browser window and point out the main service and how to get in touch.",
  },
  "Secure connection": {
    title: "Give visitors a secure address",
    impact: "People may hesitate to share contact details on an unsecured page.",
    request: "Please serve this page over HTTPS and redirect its HTTP address to the same page on HTTPS.",
    verify: "Open the old HTTP address. It should land on the intended page with https in the address bar and no certificate warning.",
  },
  "Getting in touch": {
    title: "Give interested visitors a clear next step",
    impact: "Someone ready to inquire needs a way to reach the business from this page.",
    request: "Please confirm how we want customers to inquire, then place a clearly labeled call, booking, or inquiry link beside our main offer. Connect it to the destination we actually monitor.",
    verify: "On a phone, start at the main headline and tap the inquiry link. It should reach the agreed number, booking screen, or form.",
  },
  "Search visibility": {
    title: "Confirm whether this page belongs in search",
    impact: "A search exclusion can keep customers from discovering an otherwise public service page.",
    request: "Please confirm whether we intend this page to appear in search. If we do, clear the noindex instruction in the page template or SEO settings and check the live URL in Search Console.",
    verify: "Ask for the live URL inspection showing that indexing is allowed, or confirmation that the exclusion is intentional.",
  },
  "Mobile layout signal": {
    title: "Make the page fit a phone screen",
    impact: "A desktop-width layout can force visitors to pinch and zoom to read your offer.",
    request: "Please check the viewport meta tag, set the layout width to device-width, and test the service and contact sections on a narrow screen.",
    verify: "Hold your phone upright. Text should be readable and the main contact action should fit without sideways scrolling.",
  },
  "Main page headline": {
    title: "Make the main offer clear at a glance",
    impact: "A clear headline helps first-time visitors decide whether they reached the right business.",
    request: "Please make the primary service or offer the visible H1. Keep section titles at the next heading level and confirm the wording with me.",
    verify: "Read the headline on your phone. It should name what customers can get. Ask your developer to show it in the page’s heading outline.",
  },
  "Google result title": {
    title: "Name the service in the page title",
    impact: "The title can help someone recognize your business when choosing a search result.",
    request: "Please update the page title in our CMS. Lead with the service on this page, include our business name, and show me the proposed wording before publishing.",
    verify: "After publishing, open the page in a new tab and check the tab title against the wording you approved.",
  },
  "Image descriptions": {
    title: "Explain meaningful images to screen-reader users",
    impact: "A customer using a screen reader can miss details shown only in product or project photos.",
    request: "Please review the images missing an alt attribute. Describe what each informative image adds and use an empty alt attribute for purely decorative images.",
    verify: "Ask for one before-and-after example from this page. Its description should convey the information a sighted customer gets from the image.",
  },
  "First response": {
    title: "Check the wait before the page starts loading",
    impact: "A slow first response makes visitors wait before the browser can display your offer.",
    request: "Please repeat the initial request several times, record redirects and server timing, and check caching if the delay repeats. Send the before-and-after timings under the same conditions.",
    verify: "Compare several measurements for this URL from the same location. A single fast result is insufficient to establish a change.",
  },
  "Mixed security": {
    title: "Load page resources over HTTPS",
    impact: "A browser may block an insecure resource that the page needs.",
    request: "Please inspect the browser’s mixed-content warnings, identify the affected resources, and replace insecure resource URLs with working HTTPS versions.",
    verify: "Reload the page and ask your developer to show that the affected resources load and their mixed-content warnings have cleared.",
  },
  "Effort to fill out the first form": {
    title: "Make the first form easier to finish",
    impact: "Every extra field is another decision for someone trying to get in touch.",
    request: "Please review the first form with me. Keep the information we need for a first reply and move follow-up questions to later in the conversation.",
    verify: "Send an agreed test entry from your phone. Check that it reaches the right inbox with the information needed for a reply.",
  },
  "Descriptive links": {
    title: "Tell visitors where each link goes",
    impact: "Labels such as “Read more” can be hard to distinguish when someone scans a page or a list of links.",
    request: "Please update generic links so their labels name the service, project, or destination they open.",
    verify: "Read each changed link on its own, predict where it goes, then tap it to confirm.",
  },
  "Search description": {
    title: "Write a useful introduction for search",
    impact: "Search engines can use your page description to help customers decide whether to visit.",
    request: "Please draft a unique meta description that names this page’s offer, who it serves, and one reason to visit. Put the approved sentence in the page settings.",
    verify: "Rerun the audit and compare the description in the listing preview with your approved sentence. Search engines can choose different text.",
  },
  "Page size": {
    title: "Reduce the initial page download",
    impact: "A large HTML response takes longer to transfer and process on a slow connection.",
    request: "Please measure the initial HTML, identify repeated markup or large inline data, and remove avoidable weight while preserving the page content.",
    verify: "Compare the HTML size before and after, then check that the main offer, images, and contact action still work.",
  },
  "Click-to-call": {
    title: "Make calling easier if you take phone inquiries",
    impact: "A tap-to-call number saves a phone visitor from copying or dialing it manually.",
    request: "If calls are a preferred inquiry channel, please link our displayed business number using tel: and confirm the number with me.",
    verify: "Tap the number on your phone and check the digits shown in the dialer. You can cancel before calling.",
  },
  "Finding the right section": {
    title: "Give longer pages headings people can scan",
    impact: "Descriptive section headings help visitors jump to a service or contact detail.",
    request: "If this page covers several topics, please give each main section a descriptive H2 using the words customers use for it.",
    verify: "Scan just the headings on a phone. You should be able to locate each major topic without reading every paragraph.",
  },
  "Preferred page address": {
    title: "Identify the preferred version of this page",
    impact: "When the same content has several addresses, a preferred URL helps search engines group them.",
    request: "Please check whether duplicate versions exist and set the canonical link to the intended public version of this content.",
    verify: "Ask your developer to show the published canonical URL and open it to confirm it leads to the right content.",
  },
  "Business context for Google": {
    title: "Check the business details search engines can read",
    impact: "Structured business details can help search engines interpret information shown on the page.",
    request: "Please check for existing structured data first. Where appropriate, add the business name, URL, and public contact details using the relevant schema type.",
    verify: "Compare the details in the structured-data validator with the business information you publish.",
  },
  "Share preview": {
    title: "Give shared links a recognizable title",
    impact: "A clear preview helps someone recognize a link forwarded by a customer.",
    request: "Please set the Open Graph title for this page and check the image and description used when someone shares the link.",
    verify: "Paste the URL into a fresh message draft and check the preview before sending.",
  },
};

export function buildPriorities(checks: AuditCheck[]): AuditPriority[] {
  const priorities: AuditPriority[] = [];
  for (const severity of ["bad", "warning"] as const) {
    for (const [label, advice] of Object.entries(guidance)) {
      const finding = checks.find(check => check.label === label && check.status === severity);
      if (finding) priorities.push({ ...advice, evidence: finding.message, status: severity });
      if (priorities.length === 3) return priorities;
    }
  }
  return priorities;
}

export function developerBrief(url: string, scannedAt: string, priorities: AuditPriority[], ownerTest: string | null, inquiry: InquiryReview | null) {
  const tasks = priorities.map((p, index) => [
    `${index + 1}. ${p.title}`,
    `The audit found: ${p.evidence}`,
    p.request,
    `How we’ll check: ${p.verify}`,
  ].join("\n"));
  return [
    `I ran a website audit on ${scannedAt.slice(0, 10)} for this page:\n${url}`,
    ...(inquiry ? [
      `Customer path reviewed: ${inquiry.path}`,
      inquiry.evidence,
      inquiry.decision,
      inquiry.developerRequest,
      `How we’ll measure it: ${inquiry.measure}`,
    ] : []),
    ...(tasks.length ? [
      "Could you review these items in order and let me know which changes you recommend?",
      ...tasks,
      "Please flag anything intentional and share the updated page and the checks you ran.",
    ] : inquiry ? [] : [
      "All measured checks passed. Could you help me verify the customer journey on a phone?",

    ]),
    ...(ownerTest ? [ownerTest] : []),
  ].join("\n\n");
}
