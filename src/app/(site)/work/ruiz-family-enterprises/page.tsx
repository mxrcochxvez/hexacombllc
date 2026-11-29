import type { Metadata } from "next";
import ProjectStory from "@/components/ProjectStory";
import { projectStories } from "@/lib/project-stories";
import { pageSocialMetadata } from "@/lib/seo";
const project = projectStories["ruiz-family-enterprises"];
const title = `${project.name} Website & Local SEO Case Study`;
export const metadata: Metadata = {
  title,
  description: project.description,
  alternates: { canonical: "/work/ruiz-family-enterprises" },
  ...pageSocialMetadata(
    "/work/ruiz-family-enterprises",
    `${title} | Hexacomb`,
    project.description,
  ),
};
export default function Page() {
  return <ProjectStory slug="ruiz-family-enterprises" />;
}
