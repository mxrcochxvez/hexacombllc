import { reviewInquiry, visibleFormFields } from "./audit-inquiry";
import { load, type Cheerio } from "cheerio/slim";
import type { AnyNode } from "domhandler";

const layoutTags = new Set(
  "main header footer nav section article aside div span p a h1 h2 h3 h4 h5 h6 ul ol li strong em b i small blockquote figure figcaption table thead tbody tr td th button label picture img br hr".split(
    " ",
  ),
);
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const compact = (s: string) => s.replace(/\s+/g, " ").trim();
const countNoun = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;
type Finding = {
  label: string;
  status: "good" | "warning" | "bad";
  message: string;
};

export function inspectPage(html: string, url: URL) {
  const $ = load(html);
  const title = compact($("title").first().text());
  const siteName =
    $('meta[property="og:site_name" i]')
      .first()
      .attr("content")
      ?.trim()
      .slice(0, 100) || url.hostname;
  const canonical = $('link[rel~="canonical" i][href]').length > 0;
  const viewport = $('meta[name="viewport" i][content]').length > 0;
  const ogTitle = $('meta[property="og:title" i][content]').length > 0;
  const description =
    $('meta[name="description" i]').first().attr("content")?.trim() || "";
  const robots = $('meta[name="robots" i]')
    .map((_, node) => $(node).attr("content"))
    .get()
    .join(" ");
  const hasSchema = $('script[type="application/ld+json" i]').length > 0;
  $(
    "script, template, noscript, iframe, object, embed, svg, canvas, [hidden]",
  ).remove();
  const body: Cheerio<AnyNode> = $("body").length ? $("body") : $.root();
  const firstH1 = compact(body.find("h1").first().text());
  const h1Count = body.find("h1").length;
  const firstParagraph = compact(body.find("p").first().text());
  const images = body.find("img");
  const missingAlt = images.filter(":not([alt])").length;
  const hasTel = body.find('a[href^="tel:" i]').length > 0;
  const links = body.find("a[href]");
  const contactLinks = links.filter((_, el) => {
    const link = $(el);
    const href = link.attr("href")?.trim() || "";
    if (/^(tel:|sms:|mailto:)\S/i.test(href)) return true;
    if (!href || /^(javascript:|data:)/i.test(href)) return false;
    const label = link.attr("aria-label") || compact(link.text());
    return /\b(contact|book(?:ing)?|schedule|quote|appointment|estimate|get in touch)\b/i.test(
      `${href} ${label}`,
    );
  });
  const forms = body.find("form");
  const inquiryForms = forms.filter((_, el) => {
    const form = $(el);
    return (
      !form.is('[role="search" i]') &&
      !/newsletter|subscribe|sign up for updates/i.test([form.attr("action"), form.attr("aria-label"), form.find('button[type="submit"], button:not([type])').text()].join(" ")) &&
      !form.find('input[type="search" i], input[type="password" i]').length &&
      Boolean(
        form.find('textarea, input[type="email" i], input[type="tel" i]')
          .length,
      )
    );
  });
  const fields = visibleFormFields($, forms.first());
  const headings = body
    .find("h2")
    .map((_, el) => compact($(el).text()).slice(0, 75))
    .get()
    .filter(Boolean);
  const vagueLinks = links.filter((_, el) => {
    const name = $(el).attr("aria-label") || $(el).text();
    return /^(click here|here|read more|learn more)$/i.test(compact(name));
  });
  const mainAction = contactLinks.filter((_, el) => $(el).closest("main").length > 0).first();
  const action = mainAction.length ? mainAction : contactLinks.first();
  const actionLabel = compact(action.attr("aria-label") || action.text()).slice(
    0,
    70,
  );
  const inquiry = reviewInquiry($, url, action, inquiryForms);
  let ownerTest = "Ask someone new to your business to open this page on a phone, explain what you offer, and find how to contact you. Note the first place they hesitate.";
  if (actionLabel) {
    const href = action.attr("href") || "";
    let finish = "Check that the destination offers the next step the label promises.";
    if (/^tel:/i.test(href)) finish = "Compare the number in the dialer with your business number, then cancel the call.";
    if (/^mailto:/i.test(href)) finish = "Check the recipient in the draft email, then discard it.";
    ownerTest = `Hand someone your phone with this page open and ask how they would reach you. Watch whether they find “${actionLabel}” without prompting. ${finish}`;
  } else if (inquiryForms.length) {
    ownerTest = "Open the inquiry form on your phone. Make an agreed test submission, then check that your team receives the details and the visitor sees a confirmation.";
  }
  const journey: Finding[] = [
    {
      label: "Getting in touch",
      status: contactLinks.length || inquiryForms.length ? "good" : "bad",
      message: contactLinks.length
        ? `Found ${countNoun(contactLinks.length, "contact or booking link")}${actionLabel ? `, including “${actionLabel}”` : ""}. Put the most important one close to your offer.`
        : inquiryForms.length
          ? "The page includes a form where visitors can enter contact details or a message."
          : "No clear contact link or inquiry form was found in the page HTML. Give visitors a direct way to reach you.",
    },
    {
      label: "Finding the right section",
      status: headings.length ? "good" : "warning",
      message: headings.length
        ? `Section headings include ${headings
            .slice(0, 3)
            .map((h) => `“${h}”`)
            .join(", ")}. Visitors can use these to scan the page.`
        : "No section headings were found. On a long page, label your services and contact details so visitors can find them quickly.",
    },
    {
      label: "Descriptive links",
      status: vagueLinks.length ? "warning" : "good",
      message: vagueLinks.length
        ? `Generic wording appears on ${countNoun(vagueLinks.length, "link")}, including “${compact($(vagueLinks[0]).attr("aria-label") || $(vagueLinks[0]).text()).slice(0, 40)}”. Name the destination so visitors know where a tap takes them.`
        : "No links using common vague labels such as “click here” were found.",
    },
  ];
  if (forms.length) {
    journey.push({
      label: "Effort to fill out the first form",
      status: fields.length > 6 ? "warning" : "good",
      message: `The first form has ${countNoun(fields.length, "field")}, including ${fields.filter(field => field.required).length} marked required. ${fields.length > 6 ? "Consider which questions can wait until you reply." : "Ask only for details you need to respond."}`,
    });
  }

  // Rebuild a passive preview from layout elements. No source links, scripts,
  // form values or event handlers are copied into the browser.
  function asset(raw?: string) {
    if (!raw) return "";
    try {
      const resolved = new URL(raw, url);
      return resolved.origin === url.origin &&
        !resolved.username &&
        !resolved.password
        ? escape(resolved.href)
        : "";
    } catch {
      return "";
    }
  }
  const styles = $('link[rel~="stylesheet" i]')
    .slice(0, 10)
    .map((_, el) => {
      const href = asset($(el).attr("href"));
      return href ? `<link rel="stylesheet" href="${href}">` : "";
    })
    .get()
    .join("");
  const inline = $("style")
    .map((_, el) => $(el).text())
    .get()
    .join("\n")
    .slice(0, 75000)
    .replaceAll("<", "\\3c ");
  $("style, head, title, link, meta, input, textarea, select").remove();
  const actionNode = action[0] || inquiryForms.first()[0];
  let count = 0;
  function render(node: AnyNode, depth: number): string {
    if (++count > 4200 || depth > 70) return "";
    if (node.type === "text") return escape(node.data.slice(0, 3000));
    if (node.type !== "tag") return "";
    const tag = layoutTags.has(node.name) ? node.name : "div";
    const attrs = ["class", "id", "style", "width", "height", "alt"]
      .flatMap((name) =>
        node.attribs[name]
          ? [` ${name}="${escape(node.attribs[name].slice(0, 1000))}"`]
          : [],
      )
      .join("");
    if (tag === "img") {
      const src = asset(node.attribs.src);
      return src ? `<img${attrs} loading="lazy" src="${src}">` : "";
    }
    if (tag === "br" || tag === "hr") return `<${tag}>`;
    return `<${tag}${attrs}${node === actionNode ? ' data-audit-action=""' : ""}>${node.children.map((child) => render(child, depth + 1)).join("")}</${tag}>`;
  }
  const content = body
    .contents()
    .toArray()
    .map((node) => render(node, 0))
    .join("");
  const rootAttributes = ["class", "lang", "dir", "data-theme", "data-season"]
    .map((name) => {
      const value = $("html").attr(name);
      return value ? ` ${name}="${escape(value.slice(0, 512))}"` : "";
    })
    .join("");
  const policy = `default-src 'none'; style-src 'unsafe-inline' ${url.origin}; img-src ${url.origin}; font-src ${url.origin}; form-action 'none'; base-uri ${url.origin}`;
  const document =
    compact(body.text()) || body.find("img[src]").length
      ? `<!doctype html><html${rootAttributes}><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${escape(policy)}"><meta name="referrer" content="no-referrer"><base href="${escape(url.href)}">${styles}<style>${inline}</style><style>html,body{margin:0;overflow-x:hidden}body{font-family:system-ui}img{max-width:100%}*{animation:none!important;transition:none!important}</style></head><body class="${escape($("body").attr("class") || "")}">${content}</body></html>`
      : null;
  return {
    journey,
    inquiry,
    ownerTest,
    document,
    robots,
    hasSchema,
    description,
    title,
    siteName,
    canonical,
    viewport,
    ogTitle,
    firstH1,
    h1Count,
    firstParagraph,
    imageCount: images.length,
    missingAlt,
    hasTel,
  };
}
