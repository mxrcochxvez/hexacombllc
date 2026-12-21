/**
 * Hub-and-spoke links between service pages and blog posts
 * (SEO audit 2026-12-20, findings/cluster.md). Each hub lists 2-4 guides;
 * each listed post links back to its hub from the post template.
 *
 * Titles are copied from the published posts. The cost, domain-ownership
 * and Google Ads guides go live when docs/blog-migration/ is published.
 */
export type HubKey = "website-design" | "local-seo" | "pricing" | "website-audit";

export type RelatedGuide = { slug: string; title: string };

export const hubPages: Record<HubKey, { href: string; label: string }> = {
  "website-design": { href: "/website-design", label: "Website design for Fresno and Clovis businesses" },
  "local-seo": { href: "/local-seo", label: "Local SEO for Clovis and Fresno businesses" },
  pricing: { href: "/pricing", label: "Website care plans and pricing" },
  "website-audit": { href: "/website-audit", label: "Free website audit" },
};

export const relatedGuides: Record<HubKey, RelatedGuide[]> = {
  "website-design": [
    { slug: "the-first-screen-should-say-what-you-do", title: "The first screen should say what you do." },
    { slug: "put-your-phone-number-in-the-header-not-only-the-footer", title: "Put your phone number in the header, not only the footer." },
    { slug: "give-a-ballpark-price-for-your-most-common-jobs", title: "Give a ballpark price for your most common jobs." },
    { slug: "your-about-page-should-name-a-real-person", title: "Your About page should name a real person." },
  ],
  "local-seo": [
    { slug: "check-the-main-category-on-your-google-business-profile", title: "Check the main category on your Google Business Profile" },
    { slug: "name-the-towns-you-serve-people-search-that-way", title: "Name the towns you serve. People search that way." },
    { slug: "reply-to-every-google-review-the-same-week", title: "Reply to every Google review the same week" },
    { slug: "post-a-photo-to-your-google-profile-after-every-job", title: "Post a photo to your Google profile after every job" },
  ],
  pricing: [
    { slug: "small-business-website-cost-fresno-clovis", title: "How much does a small-business website cost in Fresno or Clovis?" },
    { slug: "who-owns-my-domain-and-website-if-i-leave-my-web-designer", title: "If I leave my web designer, do I keep my website?" },
    { slug: "ai-can-build-a-website-upkeep-is-the-job", title: "AI can build your website. It will not run it for you." },
    { slug: "site-still-lists-a-service-you-no-longer-offer", title: "Your site still lists a service you no longer offer." },
  ],
  "website-audit": [
    { slug: "contact-form-can-look-fine-and-still-lose-the-job", title: "Your contact form can look fine and still lose the job" },
    { slug: "if-the-call-button-is-hard-to-hit-they-call-someone-else", title: "If the call button is hard to hit, they call someone else" },
    { slug: "google-listing-and-website-disagree", title: "Your Google listing and your website disagree" },
    { slug: "google-ads-or-fix-my-website-first-fresno-clovis", title: "Should I pay for Google Ads or fix my website first?" },
  ],
};

/** The hub page a post belongs to, for its "part of" back-link. */
export function hubForPost(slug: string): { href: string; label: string } | null {
  for (const [hub, guides] of Object.entries(relatedGuides) as [HubKey, RelatedGuide[]][]) {
    if (guides.some((guide) => guide.slug === slug)) return hubPages[hub];
  }
  return null;
}
