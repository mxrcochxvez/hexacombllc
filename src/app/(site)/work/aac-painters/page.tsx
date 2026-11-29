import type { Metadata } from "next";
import ProjectStory from "@/components/ProjectStory";
import { projectStories } from "@/lib/project-stories";
import { pageSocialMetadata } from "@/lib/seo";
const project = projectStories["aac-painters"];
const title = `${project.name} Website & Local SEO Case Study`;
export const metadata: Metadata = {
  title,
  description: project.description,
  alternates: { canonical: "/work/aac-painters" },
  ...pageSocialMetadata(
    "/work/aac-painters",
    `${title} | Hexacomb`,
    project.description,
  ),
};
export default function Page() {
  return <ProjectStory slug="aac-painters" />;
}
