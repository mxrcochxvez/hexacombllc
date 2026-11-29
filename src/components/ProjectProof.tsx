import { projectStories, type ProjectStorySlug } from "@/lib/project-stories";
import { testimonials } from "@/lib/testimonials";

export default function ProjectProof({ slug }: { slug: ProjectStorySlug }) {
  const project = projectStories[slug];
  if ("ranking" in project) {
    return <p className="service-project-quote">{project.ranking}</p>;
  }

  const review = testimonials.find(
    (item) => item.approvedForPublication && item.name === project.reviewer,
  );
  if (!review) return null;

  return (
    <figure className="service-project-quote">
      <blockquote>“{review.quote}”</blockquote>
      <figcaption>{[review.name, review.company].filter(Boolean).join(", ")}</figcaption>
    </figure>
  );
}
