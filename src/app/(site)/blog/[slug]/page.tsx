import { blogMetadataTitle, privatePageRobots } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import CtaSection from "@/components/CtaSection";
import { MarkdownContent } from "@/components/MarkdownContent";
import {
  getBlogCover,
  isUnoptimizedCover,
  stripLeadingCoverImage,
} from "@/lib/blogCover";
import { hubForPost } from "@/lib/blogHubs";
import { getPublishedBlogPost } from "@/lib/convex";
import "../blog-article.css";

export const dynamic = "force-dynamic";

const siteUrl = "https://hexacombllc.com";

/** ISO 8601 in UTC without milliseconds, e.g. 2026-09-02T06:06:50Z. */
function isoSeconds(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedBlogPost(slug).catch(() => null);
  if (!post) return { title: "Post not found", robots: privatePageRobots };
  const cover = getBlogCover(post);
  const title = post.metaTitle || post.title;
  const description = post.metaDescription || post.excerpt;
  const images = cover ? [{ url: cover.url }] : undefined;
  return {
    title: blogMetadataTitle(title),
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/blog/${post.slug}`,
      publishedTime: post.publishedAt
        ? new Date(post.publishedAt).toISOString()
        : undefined,
      authors: ["Marco Chavez"],
      tags: post.tags,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedBlogPost(slug).catch(() => null);
  if (!post) notFound();
  const published = new Date(post.publishedAt ?? post.createdAt);
  const cover = getBlogCover(post);
  const hub = hubForPost(post.slug);
  const postUrl = `${siteUrl}/blog/${post.slug}`;
  const imageUrl = cover ? new URL(cover.url, siteUrl).href : undefined;
  // BlogPosting + BreadcrumbList pattern from audit fix 02a: Person author and
  // publisher by @id from the site-wide graph, ISO dates without milliseconds.
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${postUrl}#article`,
        headline: post.title,
        description: post.metaDescription || post.excerpt,
        image: imageUrl,
        datePublished: isoSeconds(published),
        dateModified: isoSeconds(new Date(post.updatedAt)),
        author: { "@id": `${siteUrl}/#marco` },
        publisher: { "@id": `${siteUrl}/#organization` },
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntityOfPage: { "@type": "WebPage", "@id": postUrl },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl}/blog` },
          { "@type": "ListItem", position: 3, name: post.title, item: postUrl },
        ],
      },
    ],
  };
  return (
    <main id="main-content" className="hobro-page">
      <article className="blog-article">
        <div className="blog-article__shell">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
            }}
          />
          <p className="blog-article__kicker">
            <Link href="/blog">← All articles</Link>
          </p>
          <header className="blog-article__header">
            <div className="blog-article__meta">
              <time dateTime={published.toISOString()}>
                {published.toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </time>
              <span className="blog-article__byline">
                By <Link href="/about" rel="author">Marco Chavez, founder</Link>
              </span>
            </div>
            <h1>{post.title}</h1>
            {post.excerpt ? (
              <p className="blog-article__dek">{post.excerpt}</p>
            ) : null}
            {post.tags.length ? (
              <ul className="blog-tags" aria-label="Topics">
                {post.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            ) : null}
          </header>
          {cover ? (
            <figure className="blog-article__cover">
              {!isUnoptimizedCover(cover.url) ? (
                <Image
                  src={cover.url}
                  alt={cover.alt}
                  fill
                  priority
                  sizes="(max-width: 720px) 100vw, 42rem"
                  style={{ objectFit: "cover" }}
                />
              ) : (
                <img src={cover.url} alt={cover.alt} />
              )}
            </figure>
          ) : null}
          <MarkdownContent
            markdown={stripLeadingCoverImage(post.contentMarkdown)}
          />
        </div>
      </article>
      <aside
        className="premium-shell service-section"
        aria-label="Website design help"
      >
        <h2>Put the ideas to work.</h2>
        {hub ? (
          <p className="service-support">
            This guide is part of our advice on{" "}
            <Link href={hub.href}>{hub.label.charAt(0).toLowerCase() + hub.label.slice(1)}</Link>.
          </p>
        ) : null}
        <p className="service-support">
          Explore{" "}
          <Link href="/website-design">
            website design for Fresno and Clovis businesses
          </Link>
          , or see the practical website choices in the{" "}
          <Link href="/work/m5-painting">M5 Painting project</Link> and{" "}
          <Link href="/work/the-bug-dude">The Bug Dude project</Link>.
        </p>
      </aside>
      <CtaSection />
    </main>
  );
}
