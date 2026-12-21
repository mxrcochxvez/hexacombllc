# Moving the three subdomain guides to hexacombllc.com/blog

These files are the three guides from the retired blog subdomain, ready to publish as posts on the apex blog. Copy was taken from the live pages on 2026-12-20. Nothing here is loaded into Convex yet.

| File | Public URL once published |
|---|---|
| `small-business-website-cost-fresno-clovis.md` | `/blog/small-business-website-cost-fresno-clovis` |
| `who-owns-my-domain-and-website-if-i-leave-my-web-designer.md` | `/blog/who-owns-my-domain-and-website-if-i-leave-my-web-designer` |
| `google-ads-or-fix-my-website-first-fresno-clovis.md` | `/blog/google-ads-or-fix-my-website-first-fresno-clovis` |

Each file has a front-matter block (between the `---` lines) that maps to the fields of the dashboard blog editor, then the post body in Markdown.

## What changed from the subdomain versions

- **Cost guide prices** now match `/pricing`: $70, $120 and $200 a month (short answer, chart, chart alt text, painting example, comparison table). The only `$50` left is CS Designs' own hosting price.
- **Cost chart** is `fixes/07-website-costs.svg` from the audit, committed at `public/images/blog/website-costs.svg`. The M5 Painting screenshot is at `public/images/blog/m5-painting.jpg`.
- **"Checked" dates:** Hexacomb's prices say "checked December 20, 2026", the day the prices were confirmed. Competitor prices keep their own date (November 21, 2026), because they were not re-checked. If you publish on a later day, change the two "December 20, 2026" mentions in the cost guide to the publish date. Re-check the Boostify, CS Designs and Polanco prices before you change their date.
- **Interactive bits became plain Markdown:** the "three things to check" diagram and the checkbox list in the domain guide are now bullet lists. The "short answer" box is a quote block.
- **Links** to hexacombllc.com pages are now site-relative (`/pricing`, `/work/m5-painting`), and each guide ends with a "Related" list linking its hub page and sibling posts.
- **Author** is "Marco Chavez". The post template now shows a "Marco Chavez, founder" byline and emits the Person author in JSON-LD whatever this field says.
- `dateModified` in the post JSON-LD comes from the post's last update in Convex, so it will be the publish day automatically. `datePublished` will also be the publish day (the editor cannot backdate to 2026-11-21).

## Publishing steps

Do these in order. Steps 1 and 2 matter: the posts reference images and table styling that only exist once this branch is live.

1. **Merge and deploy this branch** (`claude/seo-audit-fixes-42e84c`) the usual way. Before you publish the posts, check that these return 200:
   - https://hexacombllc.com/images/blog/website-costs.svg
   - https://hexacombllc.com/images/blog/m5-painting.jpg
2. **Open the blog dashboard:** sign in at https://hexacombllc.com/dashboard and go to **Blog**.
3. **For each of the three files**, click **New post** and fill in:
   - **Title:** `title` from the front matter (without the quotes).
   - **URL slug:** `slug`, exactly as written. The redirects in step 5 depend on it.
   - **Author:** `Marco Chavez`.
   - **Status:** Published (or Draft first, if you want to preview).
   - **Excerpt:** `excerpt`.
   - **Cover image URL / alt:** leave empty. The cost guide's chart sits in the body.
   - **Post content:** everything after the second `---` line.
   - **Tags:** the value inside `tags: [...]`.
   - **SEO title / description:** leave empty unless you want to override the title and excerpt.
   - Save.
4. **Check each live post** on a phone and a laptop:
   - https://hexacombllc.com/blog/small-business-website-cost-fresno-clovis: the chart shows $70/$120/$200, and the comparison table is a real table.
   - https://hexacombllc.com/blog/who-owns-my-domain-and-website-if-i-leave-my-web-designer
   - https://hexacombllc.com/blog/google-ads-or-fix-my-website-first-fresno-clovis
   - All three appear in https://hexacombllc.com/sitemap.xml.
   - The `/pricing` and `/website-design` "Related guides" links no longer 404.
5. **Add the Cloudflare 301 redirects** from `fixes/06-redirects-and-headers.md` section B (blog home and the three guide URLs, plus `feed.xml` to `/blog`). Then stop publishing to the subdomain from the external blog tool.
6. **Request indexing** for the three new URLs in Search Console once the property is verified.

If you would rather load the posts through the blog MCP endpoint (`/api/mcp`, `blog_create_post`) with a publish-enabled API key, the same fields apply: `title`, `slug`, `excerpt`, `contentMarkdown` (the body), `author`, `tags`, `status`.
