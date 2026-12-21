import Link from "next/link";
import { relatedGuides, type HubKey } from "@/lib/blogHubs";
import "./RelatedGuides.css";

/** "Related guides" block linking a service page to its blog posts. */
export default function RelatedGuides({ hub, intro }: { hub: HubKey; intro?: string }) {
  const headingId = `related-guides-${hub}`;
  return (
    <section className="related-guides" aria-labelledby={headingId}>
      <div className="premium-shell">
        <h2 id={headingId}>Related guides</h2>
        {intro ? <p className="related-guides-intro">{intro}</p> : null}
        <ul>
          {relatedGuides[hub].map((guide) => (
            <li key={guide.slug}>
              <Link href={`/blog/${guide.slug}`}>{guide.title}</Link>
            </li>
          ))}
        </ul>
        <Link className="related-guides-all" href="/blog">
          All small-business website guides
        </Link>
      </div>
    </section>
  );
}
