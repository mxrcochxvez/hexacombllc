import type { Cheerio, CheerioAPI } from "cheerio/slim";
import type { Element } from "domhandler";

export interface InquiryReview {
  title: string;
  path: string;
  evidence: string;
  decision: string;
  developerRequest: string;
  measure: string;
}

const clean = (text: string) => text.replace(/\s+/g, " ").trim();
const formMeasure =
  "Compare successful requests per 100 form starts before and after the change, and count how many requests your team could actually follow up. With little traffic, review the individual requests.";

export function visibleFormFields($: CheerioAPI, form: Cheerio<Element>) {
  const labels = new Map<string, string>();
  $("label[for]").each((_, el) => {
    labels.set($(el).attr("for")!, $(el).text());
  });
  return form
    .find("input, select, textarea")
    .toArray()
    .flatMap((el) => {
      const field = $(el);
      const kind = (field.attr("type") || el.name).toLowerCase();
      if (
        /^(hidden|submit|reset|button|image)$/.test(kind) ||
        field.is("[disabled]") ||
        field.closest(
          '[hidden], [inert], [aria-hidden="true"], .sr-only, .visually-hidden, fieldset[disabled]',
        ).length
      )
        return [];
      const enclosingLabel = field.closest("label").clone();
      enclosingLabel.find("select, textarea, input").remove();
      const raw =
        labels.get(field.attr("id") || "") ||
        field.attr("aria-label") ||
        enclosingLabel.text() ||
        field.attr("placeholder") ||
        field.attr("name") ||
        el.name;
      return [
        {
          label: clean(raw.replace(/\*|\(required\)/gi, "")).slice(0, 65),
          kind,
          required: field.is('[required], [aria-required="true" i]'),
        },
      ];
    });
}

export function reviewInquiry(
  $: CheerioAPI,
  url: URL,
  action: Cheerio<Element>,
  inquiryForms: Cheerio<Element>,
): InquiryReview | null {
  const label = clean(action.attr("aria-label") || action.text())
    .replace(/\s*[→↗›»]+$/u, "")
    .trim()
    .slice(0, 80);
  const entry = label ? `“${label}”` : "The contact link";
  const href = action.attr("href")?.trim();
  let form = inquiryForms.first();
  let path = "An inquiry form on this page";
  let formLocation = "the inquiry form on this page";
  if (href) {
    if (/^(tel:|mailto:|sms:)/i.test(href)) {
      const channel = /^tel:/i.test(href)
        ? "call"
        : /^sms:/i.test(href)
          ? "text message"
          : "email";
      return {
        title: `Can a visitor reach you by ${channel}?`,
        path: `${entry} → ${channel === "call" ? "phone dialer" : channel + " draft"}`,
        evidence: `The link points to ${href.split(":").slice(1).join(":").split("?")[0].slice(0, 100)}.`,
        decision:
          "Confirm the destination reaches the person responsible for new inquiries before changing the button or buying more traffic.",
        developerRequest: `Please verify the destination behind ${entry} with us and count taps on this link separately from completed inquiries.`,
        measure: `Compare link taps with the ${channel === "call" ? "calls answered" : "messages received"} and qualified inquiries your team records. A tap alone does not confirm contact.`,
      };
    }
    let destination: URL;
    try {
      const base = $("base[href]").first().attr("href");
      destination = new URL(href, base ? new URL(base, url) : url);
    } catch {
      return null;
    }
    if (!["http:", "https:"].includes(destination.protocol)) return null;
    const sameDocument =
      destination.origin === url.origin &&
      destination.pathname === url.pathname &&
      destination.search === url.search;
    if (!sameDocument) {
      const address = `${destination.host}${destination.pathname}`.slice(
        0,
        180,
      );
      return {
        title: "Check what happens after the inquiry click",
        path: `${entry} → ${address}`,
        evidence:
          "The link leaves the page inspected by this audit. Completion on the destination still needs a check.",
        decision:
          "Follow this path on your phone before paying to change the landing page. Confirm that a customer can finish the promised action and receive a confirmation.",
        developerRequest: `Please test the full path from ${entry} to ${address}. Show me where a successful inquiry is recorded and how our team receives it.`,
        measure:
          "Compare people who use the link with completed inquiries from that route. If the destination is a booking provider, use its completed bookings to check the count.",
      };
    }
    let targetId: string;
    try {
      targetId = decodeURIComponent(destination.hash.slice(1));
    } catch {
      return null;
    }
    const target = targetId
      ? $("[id], a[name]")
          .filter(
            (_, el) =>
              $(el).attr("id") === targetId || $(el).attr("name") === targetId,
          )
          .first()
      : null;
    if (!target?.length) {
      return {
        title: "Check the destination of your inquiry button",
        path: `${entry} → ${destination.hash || url.pathname}`,
        evidence: targetId
          ? "The initial HTML contains no matching section for this link."
          : "This link points back to the current page without naming a section.",
        decision:
          "Tap the button on a phone. JavaScript may open a form. If the tap leaves you where you started, repair it before changing the wording.",
        developerRequest: `Please test ${entry} on mobile and desktop. If it goes nowhere, connect it to the working inquiry form or booking page.`,
        measure:
          "Verify that each test tap reaches the intended step and that one agreed test inquiry reaches your team.",
      };
    }
    path = `${entry} → #${targetId.slice(0, 85)}`;
    const matches = inquiryForms.filter(
      (_, el) =>
        el === target[0] ||
        $.contains(target[0], el) ||
        $.contains(el, target[0]),
    );
    if (matches.length !== 1) {
      return {
        title: "Follow the last step to an inquiry",
        path,
        evidence:
          "The linked section exists. The audit could not associate it with a single inquiry form.",
        decision:
          "Open this section on your phone and see what a customer must do next. An embedded booking tool or a phone link may handle the inquiry.",
        developerRequest: `Please follow ${entry} and verify the next action inside the destination section through to confirmation.`,
        measure:
          "Check where that action is completed and whether your team receives the inquiry.",
      };
    }
    form = matches.first();
    formLocation = `the form reached from ${entry} (#${targetId.slice(0, 85)})`;
    path = `${entry} leads to an inquiry form on this page.`;
  }
  if (!form.length) return null;
  const fields = visibleFormFields($, form);
  const required = fields.filter((field) => field.required);
  const names = required
    .slice(0, 6)
    .map((field) => `“${field.label}”`)
    .join(", ");
  const evidence = `${required.length} of ${fields.length} fields are marked required${names ? `: ${names}${required.length > 6 ? ", among others" : ""}` : ""}.`;
  const phone = fields.find((field) => field.kind === "tel");
  const email = fields.find((field) => field.kind === "email");
  if (phone?.required && email && !email.required)
    return {
      title: "Do you need a phone number to give a first reply?",
      path,
      evidence: `${evidence} “${email.label}” is optional.`,
      decision:
        "If your team can reply by email, try letting customers choose how to hear back. Keep the phone requirement if a call is essential to giving an estimate.",
      developerRequest: `On ${formLocation}, please test allowing either “${phone.label}” or “${email.label}” and requiring at least one. Confirm that the chosen contact method reaches our team.`,
      measure: formMeasure,
    };
  const narrative = required.find((field) => field.kind === "textarea");
  if (narrative)
    return {
      title: "Does the first inquiry need a written project brief?",
      path,
      evidence,
      decision: `If your team can start a conversation from the other details, test making “${narrative.label}” optional. Keep it required if you use it to qualify every request.`,
      developerRequest: `Please test an optional “${narrative.label}” on ${formLocation}. Confirm that a customer can send it without writing a message and that our team can reply.`,
      measure: formMeasure,
    };
  return {
    title: "Find out whether this form earns inquiries",
    path,
    evidence,
    decision:
      "Keep the current form while you establish how often people finish it. If many start and few finish, review the required questions with the person who responds to leads.",
    developerRequest: `Please verify one test submission from ${formLocation} through to our inbox and record form starts and successful submissions separately, without collecting field values in analytics.`,
    measure:
      "For the same period, count form starts, successful submissions, and requests your team could follow up. Use those numbers to decide whether to simplify the form.",
  };
}
