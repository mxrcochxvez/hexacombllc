export type CaseId =
  "unreelviews" | "thebugdude" | "m5painting" | "aacpainters" | "ruiz";

export type CaseStudy = {
  id: CaseId;
  title: string;
  liveUrl: string;
  imageSrc: string;
  tags: string[];
  summary: string;
  city: string;
  isPreview?: boolean;
  storyPath?: string;
  clientDescription: string;
  solutionDescription: string;
  highlights: string[];
};

export const clientCaseStudies: CaseStudy[] = [
  {
    id: "aacpainters",
    title: "AAC Painters Inc.",
    liveUrl: "https://aac-painters.marcode-chavez-jr.workers.dev/",
    imageSrc: "/images/cases/aacpainters-home.jpg",
    tags: ["Painting", "Epoxy flooring", "Estimates"],
    summary:
      "A colorful home for painting, commercial finishes and epoxy flooring. Clear services, real project work, and an easy next step.",
    city: "Central Valley & Bay Area",
    isPreview: true,
    clientDescription:
      "AAC Painters offers residential and commercial painting, epoxy flooring and surface services across the Central Valley and Bay Area.",
    solutionDescription:
      "The website brings their services, project gallery and estimate request into one straightforward browsing experience.",
    highlights: [
      "Dedicated service pages",
      "Project photos and videos",
      "Clear estimate and phone links",
    ],
  },
  {
    id: "ruiz",
    title: "Ruiz Family Enterprises",
    liveUrl: "https://ruiz-ent.marcode-chavez-jr.workers.dev/",
    imageSrc: "/images/cases/ruiz-home.jpg",
    tags: ["Engineering", "Concrete", "Masonry"],
    summary:
      "Big plans, solid work. A practical showcase for general engineering, concrete and masonry, with the work front and center.",
    city: "Kingsburg, California",
    isPreview: true,
    clientDescription:
      "Ruiz Family Enterprises is based in Kingsburg and handles general engineering, concrete and masonry projects across the Central Valley.",
    solutionDescription:
      "The website organizes the service range and project work so visitors can find the right service and discuss their project.",
    highlights: [
      "Organized service categories",
      "Project work galleries",
      "Direct project inquiry links",
    ],
  },
  {
    id: "unreelviews",
    storyPath: "/work/unreelviews",
    title: "Unreelviews",
    liveUrl: "https://unreelviews.com/",
    imageSrc: "/images/cases/unreelviews-home.jpg",
    tags: ["Website design", "Development", "Portfolio"],
    summary:
      "A portfolio website designed and built by Hexacomb for a Fresno studio to showcase its own films.",
    city: "Fresno",
    clientDescription:
      "Unreelviews is a Fresno video production and brand-positioning studio working across the Central Valley and California. Its website puts films and the production process at the center of the experience.",
    solutionDescription:
      "The website brings selected films, creative strategy, production details and project inquiries into one browsing path, with a choice to skip the introduction and go straight to the work.",
    highlights: [
      "Selected films with individual playback controls",
      "Clear strategy, production and launch process",
      "Practical FAQs and direct project inquiry links",
    ],
  },
  {
    id: "thebugdude",
    storyPath: "/work/the-bug-dude",
    title: "The Bug Dude Fresno",
    liveUrl: "https://www.thebugdudepestcontrol.com/",
    imageSrc: "/images/cases/thebugdude-home.jpg",
    tags: ["Local search", "Web", "Calls"],
    summary:
      "Pest control in Fresno and Clovis. When something is in the house, the next tap is a phone call.",
    city: "Fresno",
    clientDescription:
      "A Fresno and Clovis pest-control company. People find them in a hurry, usually on a phone, usually after they have already seen the bug.",
    solutionDescription:
      "We designed a one-purpose site: prove they are local, show the service area, and put a call button where a thumb already is.",
    highlights: [
      "Direct call, text and booking links",
      "Service-area information for Fresno and Madera counties",
      "Pest-specific pages and clear local business information",
    ],
  },
  {
    id: "m5painting",
    storyPath: "/work/m5-painting",
    title: "M5 Painting",
    liveUrl: "https://m5painting.com/",
    imageSrc: "/images/cases/m5painting-redesign-2026.jpg",
    tags: ["Brand", "Web", "Estimates"],
    summary:
      "A Sanger painting contractor. Licensed, bonded, and easy to request an estimate from.",
    city: "Sanger",
    clientDescription:
      "M5 Painting is a family painting contractor in Sanger, working homes and commercial jobs across the Central Valley.",
    solutionDescription:
      "We gave them a site that leads with proof (license, insurance, reviews) and an estimate path that does not feel like a form gauntlet.",
    highlights: [
      "Estimate request form, phone and email links",
      "Trust credentials on the first screen",
      "Project media and dedicated painting service pages",
    ],
  },
];
