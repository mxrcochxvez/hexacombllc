import { pageSocialMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Check, Minus } from "lucide-react";
import { AgencyPageHero } from "@/components/AgencyPageHero";
import CtaSection from "@/components/CtaSection";
import RelatedGuides from "@/components/RelatedGuides";

const title = "Website Care Plans: $70-$200/mo (Fresno & Clovis)";
const description =
  "Monthly hosting, updates and local SEO care plans from $70 to $200 a month, no annual lock-in. New websites are a separate one-time quote.";

export const metadata: Metadata = {
  ...pageSocialMetadata("/pricing", `${title} | Hexacomb`, description),
  title,
  description,
  alternates: { canonical: "https://hexacombllc.com/pricing" },
};

const carePlanSchema = [
  {
    id: "starter",
    name: "Starter",
    price: 70,
    description:
      "Up to 5 pages, hosting, SSL, backups, maintenance, accessibility, and email support. Does not include ongoing SEO.",
  },
  {
    id: "growing",
    name: "Growing",
    price: 120,
    description:
      "Up to 10 pages, hosting, SSL, maintenance, simple website reporting, small monthly content updates, and quarterly check-in.",
  },
  {
    id: "established",
    name: "Established",
    price: 200,
    description:
      "Up to 10+ pages, ongoing local SEO and search improvements, inquiry tracking, more content updates, integrations, and monthly planning call.",
  },
];

const pricingSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://hexacombllc.com/" },
        { "@type": "ListItem", position: 2, name: "Pricing", item: "https://hexacombllc.com/pricing" },
      ],
    },
    // Care plans as Services with monthly UnitPriceSpecification (audit fix 02b).
    ...carePlanSchema.map(({ id, name, price, description }) => ({
      "@type": "Service",
      "@id": `https://hexacombllc.com/pricing#${id}`,
      name: `${name} Website Care Plan`,
      serviceType: "Website hosting and care",
      provider: { "@id": "https://hexacombllc.com/#organization" },
      url: "https://hexacombllc.com/pricing",
      description,
      offers: {
        "@type": "Offer",
        url: "https://hexacombllc.com/pricing",
        priceCurrency: "USD",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price,
          priceCurrency: "USD",
          unitCode: "MON",
          billingDuration: 1,
        },
      },
    })),
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Is a new website included in the monthly price?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. A new website is a one-time build, quoted separately based on its pages, content and functionality. The monthly prices are for ongoing hosting, updates and care.",
          },
        },
        {
          "@type": "Question",
          name: "What does a care plan include?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Every plan includes hosting, SSL, maintenance, backups and support. Starter ($70/mo) covers the essentials and does not include ongoing SEO. Growing ($120/mo) adds simple reporting, small monthly content updates and a quarterly check-in. Established ($200/mo) includes ongoing local SEO and search improvements, inquiry tracking, more content updates, integrations and a monthly planning call.",
          },
        },
      ],
    },
  ],
};

interface PricingTier {
  name: string;
  price: string;
  note: string;
  kicker?: string;
  leadIn?: string;
  features: string[];
  excluded?: string[];
  featured: boolean;
}

const tiers: PricingTier[] = [
  {
    name: "Starter",
    price: "$70",
    note: "Keep the website essentials online, secure, and maintained.",
    features: [
      "Up to 5 pages",
      "Hosting, SSL, backups + maintenance",
      "Accessibility + launch setup",
      "Contact form + email support",
    ],
    excluded: ["No ongoing SEO"],
    featured: false,
  },
  {
    name: "Growing",
    price: "$120",
    note: "Understand how your site performs and keep content fresh.",
    kicker: "Most popular",
    leadIn: "Everything in Starter, plus:",
    features: [
      "Up to about 10 pages",
      "Simple website reporting",
      "Small monthly content updates",
      "Quarterly check-in",
    ],
    featured: true,
  },
  {
    name: "Established",
    price: "$200",
    note: "Ongoing local SEO and steady improvements that drive leads.",
    kicker: "Includes SEO",
    leadIn: "Everything in Growing, plus:",
    features: [
      "Ongoing local SEO + search improvements",
      "Track customer inquiries",
      "More monthly content updates",
      "Integrations + monthly planning call",
    ],
    featured: false,
  },
];

const enterpriseTier = {
  name: "Enterprise",
  kicker: "Multi-location & custom",
  price: "Custom",
  note: "For larger or multi-location businesses that need custom scope, dedicated support, and ongoing SEO.",
  features: [
    "More than one location or website",
    "Custom integrations + reporting",
    "Dedicated support + SLA",
    "Ongoing local SEO + search improvements",
    "Track customer inquiries",
  ],
};

export default async function PricingPage({
  searchParams,
}: {
  searchParams?: Promise<{ plan?: string }>;
}) {
  const plan = (await searchParams)?.plan;
  const planMessage = plan
    ? `I'm interested in the ${plan} plan. Here's where my website stands: `
    : undefined;
  return (
    <main id="main-content" className="hobro-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pricingSchema) }}
      />
      <AgencyPageHero
        kicker="Pricing"
        title="Choose the level of website support that fits your business."
        lead={
          <>
            <p>
              These are monthly hosting and care plans, not the cost of
              building a new website. Every plan keeps your website online,
              secure, and maintained. Higher plans include more updates,
              simple reporting, and ongoing help with search visibility.
            </p>
            <div className="premium-actions pricing-hero-actions">
              <Link href="#contact" className="premium-button" data-track="pricing_hero_quote">
                Talk about a plan
              </Link>
              <a
                href="tel:+15594927402"
                className="premium-call-button"
                data-phone-location="pricing-hero"
              >
                Call (559) 492-7402
              </a>
            </div>
            <p>
              <strong>Need a new website first?</strong> That is a one-time
              build, quoted in one call. Most small-business sites launch in a
              few weeks. A care plan below then keeps it working.{" "}
              <Link href="#contact" className="hobro-text-link">
                Ask about a new build
              </Link>
            </p>
            <p>
              <strong>Not sure what you need?</strong>{" "}
              <Link href="/website-audit" className="hobro-text-link">
                Run the free audit first
              </Link>
            </p>
          </>
        }
      />

      <section className="hobro-white hobro-band" aria-labelledby="plans-heading">
        <div className="hobro-shell">
          <div className="hobro-offer-head">
            <p className="hobro-kicker">Care plans</p>
            <h2 id="plans-heading">Straightforward monthly support.</h2>
          </div>
          <div className="hobro-price-grid">
            {tiers.map((tier) => (
              <article
                key={tier.name}
                className={
                  tier.featured
                    ? "hobro-price-card hobro-price-card-featured"
                    : "hobro-price-card"
                }
              >
                <header className="hobro-price-head">
                  <div className="hobro-price-title-row">
                    <h3>{tier.name}</h3>
                    {tier.kicker ? (
                      <span className="hobro-price-badge">{tier.kicker}</span>
                    ) : null}
                  </div>
                  <p>{tier.note}</p>
                </header>

                <div className="hobro-price-amount">
                  <strong>
                    {tier.price}
                    <small>/mo</small>
                  </strong>
                  <span>Billed monthly · No annual lock-in</span>
                </div>

                <div className="hobro-price-body">
                  {tier.leadIn ? (
                    <p className="hobro-price-lead-in">{tier.leadIn}</p>
                  ) : null}
                  <ul className="hobro-price-features">
                    {tier.features.map((feature) => (
                      <li key={feature}>
                        <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ))}
                    {tier.excluded?.map((item) => (
                      <li key={item} className="hobro-price-excluded">
                        <Minus size={15} strokeWidth={2} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <footer className="hobro-price-foot">
                  <Link
                    href={`?plan=${encodeURIComponent(tier.name)}#contact`}
                    className={
                      tier.featured
                        ? "hobro-price-cta hobro-price-cta-featured"
                        : "hobro-price-cta"
                    }
                    data-track={`pricing_ask_${tier.name.toLowerCase()}`}
                  >
                    <span>Ask about {tier.name}</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                </footer>
              </article>
            ))}
          </div>

          <div className="hobro-price-enterprise-wrap">
            <article className="hobro-price-enterprise">
              <div className="hobro-price-enterprise-info">
                <span className="hobro-price-enterprise-kicker">
                  {enterpriseTier.kicker}
                </span>
                <div className="hobro-price-enterprise-heading">
                  <h3>{enterpriseTier.name}</h3>
                  <span className="hobro-price-enterprise-tag">
                    {enterpriseTier.price}
                  </span>
                </div>
                <p>{enterpriseTier.note}</p>
                <Link
                  href={`?plan=${encodeURIComponent(enterpriseTier.name)}#contact`}
                  className="hobro-price-cta hobro-price-cta-enterprise"
                  data-track="pricing_ask_enterprise"
                >
                  <span>Ask about {enterpriseTier.name}</span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <ul className="hobro-price-features hobro-price-enterprise-list">
                {enterpriseTier.features.map((feature) => (
                  <li key={feature}>
                    <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="hobro-white hobro-band">
        <div className="hobro-shell">
          <div className="hobro-offer-head">
            <p className="hobro-kicker">Terms</p>
            <h2>Clear scope. Easy upgrades. No annual lock-in.</h2>
          </div>
          <div className="hobro-terms">
            <p>
              <strong>Every plan includes</strong> hosting, SSL, maintenance,
              backups, and support.
            </p>
            <p>
              <strong>You own your domain and content.</strong> Care plans have
              no annual lock-in. Move up, down, or out when it makes sense.
            </p>
            <p>
              <strong>Need more help later?</strong> Move up when you are ready
              for more updates, reporting, or search support.
            </p>
            <p>
              <strong>Need something outside your plan?</strong> You will see
              the quote before the work starts.
            </p>
          </div>
        </div>
      </section>
      <section className="hobro-white hobro-band" aria-labelledby="pricing-questions-heading">
        <div className="hobro-shell">
          <div className="hobro-offer-head">
            <p className="hobro-kicker">Before you choose</p>
            <h2 id="pricing-questions-heading">Build costs and ongoing care.</h2>
          </div>
          <div className="hobro-terms">
            <div>
              <h3>Is a new website included in the monthly price?</h3>
              <p>
                No. A new website is a one-time build, quoted separately based
                on its pages, content and functionality. The monthly prices
                above are for ongoing care.{" "}
                <Link href="/website-design">Explore website design</Link> or{" "}
                <Link href="#contact">request a website quote</Link>.
              </p>
            </div>
            <div>
              <h3>What does a care plan include?</h3>
              <p>
                Every plan includes hosting, SSL, maintenance, backups and
                support. Starter ($70/mo) covers the essentials and does not
                include ongoing SEO. Growing ($120/mo) adds simple reporting,
                small monthly content updates and a quarterly check-in.
                Established ($200/mo) includes ongoing local SEO and search
                improvements, inquiry tracking, more content updates,
                integrations and a monthly planning call. Enterprise scope is
                agreed individually. The plan details above show the current
                inclusions.
              </p>
            </div>
          </div>
        </div>
      </section>
      <RelatedGuides
        hub="pricing"
        intro="What a website costs to build and keep running, and what you own if you leave."
      />
      <CtaSection initialMessage={planMessage} />
    </main>
  );
}
