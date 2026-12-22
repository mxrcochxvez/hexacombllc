import "./search-crowd.css";
import Link from "next/link";
import ArrowIcon from "@/components/ArrowIcon";
import SearchCrowdStage from "@/components/ui/search-crowd-stage";
import type { SearchStory } from "@/lib/search-crowd-scene";

// Example searches for the trades Hexacomb works with, not customer records.
const stories: SearchStory[] = [
  { search: "house painter in Clovis", answer: "Interior and exterior painting", tag: "New call", reply: "Can you come by Thursday?" },
  { search: "pest control near me", answer: "Serving Clovis and Fresno", tag: "New message", reply: "Do you cover my neighborhood?" },
  { search: "kitchen remodel Fresno", answer: "See our recent kitchens", tag: "Quote request", reply: "I’d love an estimate" },
  { search: "who fixes fences near me", answer: "Repairs and new fences", tag: "New call", reply: "Are you free this week?" },
];

/** Server-rendered copy and links; only the illustration below them is client-side. */
export default function SearchCrowdSection() {
  return (
    <section className="search-crowd premium-section" aria-labelledby="search-crowd-title">
      <div className="premium-shell search-crowd-copy">
        <div>
          <p className="premium-eyebrow">YOUR NEXT CUSTOMER IS NEARBY</p>
          <h2 id="search-crowd-title">
            They’re already looking.
            <br />
            <em>Be the one they call.</em>
          </h2>
        </div>
        <div>
          <p className="premium-section-intro">
            When someone in Clovis or Fresno searches for the work you do, your
            website should be easy to find and worth a call. I build pages
            around the jobs you want, the towns you serve, and the work you’re
            proud of.
          </p>
          <Link href="/local-seo" className="premium-text-link" data-track="homepage_crowd_local_seo">
            Explore local SEO <ArrowIcon />
          </Link>
        </div>
      </div>
      <SearchCrowdStage stories={stories} />
    </section>
  );
}
