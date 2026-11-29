export const projectStories = {
  unreelviews: {
    name: "Unreelviews",
    title: "Website design for Unreelviews, a Fresno video studio.",
    description: "How Hexacomb designed and built the Unreelviews website to showcase the Fresno studio’s films and give prospective clients a direct way to get in touch.",
    city: "Fresno, California",
    sector: "Video production & brand positioning",
    url: "https://unreelviews.com/",
    image: "/images/cases/unreelviews-home.jpg",
    intro: "Unreelviews created the films in its portfolio. I designed and built the website where prospective clients can watch that work, learn about the Fresno studio and send a project inquiry.",
    focus: "Some visitors want an introduction to the studio. Others arrive ready to look at its portfolio. I made the intro skippable so a returning visitor can get straight to the work.",
    decisions: [
      {
        heading: "Let visitors choose what to watch.",
        body: "I organized the studio’s selected films into a browsable portfolio with individual playback controls. A visitor can open a relevant example or return to a favorite without sitting through an entire reel.",
      },
      {
        heading: "Explain how to hire the studio.",
        body: "I gave the studio’s production process its own place on the site. After watching a film, a prospective client can read how Unreelviews approaches strategy, production and launch.",
      },
      {
        heading: "Connect the portfolio to a project inquiry.",
        body: "The navigation includes a direct “Start a project” link. Visitors can reach the studio when they’re ready, and consult the FAQs if they still have questions.",
      },
    ],
    takeaway: "The website gives the Fresno studio one place to send prospective clients. They can explore Unreelviews’ films and reach the team from the same site.",
    relatedSlug: "m5-painting",
    relatedName: "M5 Painting",
  },
  "m5-painting": {
    name: "M5 Painting",
    title: "A painting website with a clear path to an estimate.",
    description:
      "How the M5 Painting website brings painting services, project work and estimate requests together for a Sanger-based business.",
    city: "Sanger, California",
    sector: "Residential & commercial painting",
    url: "https://m5painting.com/",
    image: "/images/cases/m5painting-redesign-2026.jpg",
    intro:
      "M5 Painting is a family-owned painting business based in Sanger, serving the Central Valley. The website connects a homeowner or commercial customer with the information they need before asking for an estimate.",
    focus:
      "Painting is visual, but photos alone do not answer every question. A visitor also needs to know which services are available, where the company works and how to discuss a job. The site puts those pieces in one browsing path.",
    decisions: [
      {
        heading: "Make the service range easy to find.",
        body: "Dedicated pages explain interior, exterior, residential and commercial painting. The service-area page helps visitors check whether the company covers their location before making contact.",
      },
      {
        heading: "Put the work beside the business information.",
        body: "Project media, a customer-review section and displayed business credentials give visitors more context than a short service list alone. The FAQ adds practical answers without requiring a call for every initial question.",
      },
      {
        heading: "Offer more than one way to ask for an estimate.",
        body: "The website includes an estimate contact form, telephone and email links. This is a request path for discussing the work—not an instant price calculator or a promise of a fixed painting price.",
      },
    ],
    takeaway:
      "For a local contractor, useful website content connects the service, the evidence of the work and the next step. M5’s site shows that pattern through service pages, project media and direct estimate options.",
    relatedSlug: "the-bug-dude",
    relatedName: "The Bug Dude Fresno",
  },
  "the-bug-dude": {
    name: "The Bug Dude Fresno",
    title: "Local pest-control information. Direct ways to get help.",
    description:
      "A look at The Bug Dude website: pest and property-service pages, coverage information and direct call, text, booking and estimate options.",
    city: "Fresno & Madera counties",
    sector: "Pest control",
    url: "https://www.thebugdudepestcontrol.com/",
    image: "/images/cases/thebugdude-home.jpg",
    intro:
      "The Bug Dude serves homes, rentals and commercial properties in Fresno and Madera counties. Its website gives visitors different ways to explore a pest problem, check the service area and contact the business.",
    focus:
      "A homeowner with a pest problem and a commercial property manager do not necessarily need the same information. The website separates service details while keeping direct contact options available.",
    decisions: [
      {
        heading: "Organize by the work people need.",
        body: "The site includes commercial services, a general services page and pest-specific pages for problems such as bed bugs, cockroaches and rodents. These pages give a visitor a more useful starting point than a single generic pest-control description.",
      },
      {
        heading: "Show where the company works.",
        body: "Service-area information identifies Fresno and Madera counties. Field photos and video, frequently asked questions and links to Google and Yelp reviews add context about the business and its work.",
      },
      {
        heading: "Keep the next step direct.",
        body: "Call, text and booking links sit alongside an estimate request form. A visitor can choose a contact method instead of being forced through one long route before reaching the company.",
      },
    ],
    takeaway:
      "A service website can support different customers without making navigation complicated. Clear service categories, honest coverage information and practical contact options are the useful pattern here—not an unverified promise about rankings or lead volume.",
    relatedSlug: "m5-painting",
    relatedName: "M5 Painting",
  },
} as const;
export type ProjectStorySlug = keyof typeof projectStories;
