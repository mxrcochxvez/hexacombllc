import "./project-hero.css";
import Link from "next/link";
import ArrowIcon from "@/components/ArrowIcon";
import MeltGallery from "@/components/ui/melt-gallery";
import { clientCaseStudies } from "@/lib/cases";

const images = clientCaseStudies.map(({ id }) => `/images/hero-projects/${id}.webp`);

export default function ProjectHero() {
  return (
    <section className="melt-hero" aria-labelledby="home-title">
      <MeltGallery images={images}>
        <h1 id="home-title" className="melt-hero-title">
          Website design and local SEO for Clovis and Fresno businesses
        </h1>
        <p className="premium-hero-slogan">
          Outshine the big guys.
          <br />
          <em>Stay proudly local.</em>
        </p>
        <p className="melt-hero-lead">Real websites I’ve built for Central Valley businesses.</p>
        <div className="premium-actions">
          <Link className="premium-button" href="#contact" data-track="homepage_hero_quote">
            Talk about your website <ArrowIcon />
          </Link>
          <a
            className="premium-call-button"
            href="tel:+15594927402"
            data-phone-location="hero"
            data-track="homepage_hero_call"
          >
            Call (559) 492-7402
          </a>
        </div>
      </MeltGallery>
    </section>
  );
}
