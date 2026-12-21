"use client";
import Link from "next/link";
import ArrowIcon from "@/components/ArrowIcon";
import { BLOG_URL } from "@/lib/blogNavigation";
const links = [
  { href: "/website-design", label: "Website design" },
  { href: "/local-seo", label: "Local SEO" },
  { href: "/work", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/pricing", label: "Pricing" },
  { href: BLOG_URL, label: "Blog" },
];
export default function Navbar() {
  return (
    <div className="premium-nav">
      <div className="premium-shell premium-nav-inner">
        <Link href="/" className="premium-logo" aria-label="Hexacomb home">
          <svg viewBox="0 0 28 30" aria-hidden="true" fill="none">
            <path
              d="M14 2 26 9v13l-12 7L2 22V9Z"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M8 11v10m12-10v10M8 16h12"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
          <span>HEXACOMB</span>
        </Link>
        <nav aria-label="Main" className="premium-desktop-nav">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
          <Link href="/#contact" className="premium-nav-cta">
            Contact <ArrowIcon />
          </Link>
        </nav>
        <a
          className="premium-nav-call"
          href="tel:+15594927402"
          data-phone-location="header"
          aria-label="Call (559) 492-7402"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
            <path
              d="M5 3h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 7.1 7.1l1.4-2.3L21 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
          Call
        </a>
        <details className="premium-mobile-nav">
          <summary>
            Menu <span aria-hidden="true">+</span>
          </summary>
          <nav aria-label="Mobile">
            {[...links, { href: "/#contact", label: "Contact" }].map((l) => (
              <Link
                href={l.href}
                key={l.href}
                onClick={(e) =>
                  e.currentTarget.closest("details")?.removeAttribute("open")
                }
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </div>
  );
}
