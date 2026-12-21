import { pageSocialMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, Gauge, MousePointer2, Search, ShieldCheck } from "lucide-react";
import CtaSection from "@/components/CtaSection";
import RelatedGuides from "@/components/RelatedGuides";
import WebsiteAuditTool from "@/components/WebsiteAuditTool";

const title = "Free Website & SEO Audit Tool for Small Businesses";
const description =
  "Run a free plain-English website audit to see what may be hurting your Google visibility, page speed, mobile usability, and customer trust.";

export const metadata: Metadata = {
  ...pageSocialMetadata("/website-audit", `${title} | Hexacomb`, description),
  title,
  description,
  alternates: { canonical: "https://hexacombllc.com/website-audit" },
};

const auditSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Hexacomb Free Website & SEO Audit Tool",
      url: "https://hexacombllc.com/website-audit",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any",
      description,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      provider: { "@id": "https://hexacombllc.com/#organization" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://hexacombllc.com/" },
        { "@type": "ListItem", position: 2, name: "Free Website Audit", item: "https://hexacombllc.com/website-audit" },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "What does this free website audit check?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "It reads one public page and checks its search listing text, headings, mobile settings, server response time, and contact options. The walkthrough illustrates what the audit found in the page HTML.",
          },
        },
        {
          "@type": "Question",
          name: "Do I have to enter my email to see my website audit?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Your report is free to read. After the page walkthrough, choose an emailed copy or go straight to your results.",
          },
        },
        {
          "@type": "Question",
          name: "Can I audit a competitor’s website if I don’t have one yet?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Enter any public website URL to see what is working well for a local competitor and where there is room to stand out.",
          },
        },
      ],
    },
  ],
};

export default function WebsiteAuditPage() {
  return (
    <main id="main-content" className="hobro-page audit-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(auditSchema) }}
      />
      <header className="audit-masthead">
        <div className="hobro-shell">
          <p className="audit-eyebrow">Free website audit</p>
          <h1>Find your website’s<br /><em>next fix.</em></h1>
          <p>See what customers can find on your page, what needs attention, and exactly what to ask your web developer to change.</p>
          <nav aria-label="Website audit sections" className="audit-section-links">
            <a href="#audit-runner">Run the audit <ArrowDown size={16} aria-hidden="true" /></a>
            <a href="#audit-coverage">What we check</a>
            <a href="#audit-questions">Questions</a>
          </nav>
        </div>
      </header>
      <section id="audit-runner" className="audit-page-band" aria-labelledby="audit-heading">
        <div className="hobro-shell">
          <h2 id="audit-heading">Test your website</h2>
          <WebsiteAuditTool />
        </div>
      </section>
      <section id="audit-coverage" className="audit-page-band" aria-labelledby="audit-what-heading">
        <div className="hobro-shell">
          <h2 id="audit-what-heading">What the audit checks</h2>
          <div className="audit-coverage-grid">
            <article><Search aria-hidden="true" /><h3>Search visibility</h3><p>See the title and description search engines can read, alongside a preview of your listing.</p></article>
            <article><Gauge aria-hidden="true" /><h3>Speed and mobile layout</h3><p>See how long the server took to respond, how much HTML it returned, and whether the page declares a mobile layout.</p></article>
            <article><ShieldCheck aria-hidden="true" /><h3>Trust and accessibility</h3><p>Check the secure connection and whether images include descriptions for people using screen readers.</p></article>
            <article><MousePointer2 aria-hidden="true" /><h3>Contact and navigation</h3><p>Find out how visitors can reach you, which links are hard to interpret, and how much the first form asks of them.</p></article>
          </div>
        </div>
      </section>
      <section id="audit-questions" className="audit-page-band" aria-labelledby="audit-faq-heading">
        <div className="hobro-shell">
          <h2 id="audit-faq-heading">Common questions</h2>
          <div className="hobro-faq">
            <details name="audit-faq" open>
              <summary>What does this free website audit check?</summary>
              <p>
                It reads one public page and checks its search listing text, headings, mobile settings, server response time, and contact options. The walkthrough illustrates what the audit found in the page HTML.
              </p>
            </details>
            <details name="audit-faq">
              <summary>Do I have to enter my email to see my website audit?</summary>
              <p>
                Your report is free to read. After the page walkthrough, choose an emailed copy or go straight to your results.
              </p>
            </details>
            <details name="audit-faq">
              <summary>Can I audit a competitor’s website if I don’t have one yet?</summary>
              <p>
                Yes. Audit a competitor you admire, then{" "}
                <Link href="#contact">mention your business or Instagram below</Link>. We will start from what is working for them and build yours to beat it.
              </p>
            </details>
          </div>
        </div>
      </section>
      <RelatedGuides
        hub="website-audit"
        intro="Common problems the audit turns up, and how to fix them."
      />
      <CtaSection />
    </main>
  );
}
