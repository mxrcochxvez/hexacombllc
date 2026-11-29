import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  CLIENT_PHASES,
  CONTRACT_STATUSES,
  DESIGN_DEMO_STATUSES,
  LEAD_STATUSES,
} from "./statuses";

export const leadStatus = v.union(
  v.literal(LEAD_STATUSES[0]),
  v.literal(LEAD_STATUSES[1]),
  v.literal(LEAD_STATUSES[2]),
  v.literal(LEAD_STATUSES[3]),
  v.literal(LEAD_STATUSES[4]),
  v.literal(LEAD_STATUSES[5]),
  v.literal(LEAD_STATUSES[6]),
  v.literal(LEAD_STATUSES[7]),
);

export const leadSource = v.union(v.literal("intake"), v.literal("contact"), v.literal("audit"));

export const leadTemperature = v.union(v.literal("warm"), v.literal("cool"));

export const utmAttribution = v.object({
  source: v.optional(v.string()),
  medium: v.optional(v.string()),
  campaign: v.optional(v.string()),
  content: v.optional(v.string()),
  term: v.optional(v.string()),
});

export const contractStatus = v.union(
  v.literal(CONTRACT_STATUSES[0]),
  v.literal(CONTRACT_STATUSES[1]),
  v.literal(CONTRACT_STATUSES[2]),
);

export const clientPhase = v.union(
  v.literal(CLIENT_PHASES[0]),
  v.literal(CLIENT_PHASES[1]),
  v.literal(CLIENT_PHASES[2]),
  v.literal(CLIENT_PHASES[3]),
  v.literal(CLIENT_PHASES[4]),
);

export const designDemoStatus = v.union(
  v.literal(DESIGN_DEMO_STATUSES[0]),
  v.literal(DESIGN_DEMO_STATUSES[1]),
  v.literal(DESIGN_DEMO_STATUSES[2]),
);

export const blogPostStatus = v.union(
  v.literal("draft"),
  v.literal("published"),
);

export const blogPostDocValidator = v.object({
  _id: v.id("blogPosts"),
  _creationTime: v.number(),
  title: v.string(),
  slug: v.string(),
  excerpt: v.string(),
  contentMarkdown: v.string(),
  status: blogPostStatus,
  author: v.string(),
  tags: v.array(v.string()),
  metaTitle: v.optional(v.string()),
  metaDescription: v.optional(v.string()),
  coverImageUrl: v.optional(v.string()),
  coverImageAlt: v.optional(v.string()),
  publishedAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const blogApiKeyDocValidator = v.object({
  _id: v.id("blogApiKeys"),
  _creationTime: v.number(),
  name: v.string(),
  keyHash: v.string(),
  keyPrefix: v.string(),
  canPublish: v.boolean(),
  lastUsedAt: v.optional(v.number()),
  revokedAt: v.optional(v.number()),
  createdAt: v.number(),
});

export const blogImageDocValidator = v.object({
  _id: v.id("blogImages"),
  _creationTime: v.number(),
  storageId: v.id("_storage"),
  filename: v.string(),
  contentType: v.string(),
  createdAt: v.number(),
});

export const leadDocValidator = v.object({
  _id: v.id("leads"),
  _creationTime: v.number(),
  name: v.string(),
  email: v.string(),
  phone: v.optional(v.string()),
  business: v.optional(v.string()),
  website: v.optional(v.string()),
  source: leadSource,
  attribution: v.optional(utmAttribution),
  temperature: leadTemperature,
  status: leadStatus,
  industry: v.optional(v.string()),
  hasExistingWebsite: v.optional(v.string()),
  goal: v.optional(v.string()),
  pageCount: v.optional(v.string()),
  visitors: v.optional(v.string()),
  features: v.optional(v.array(v.string())),
  timeline: v.optional(v.string()),
  notes: v.optional(v.string()),
  message: v.optional(v.string()),
  createdAt: v.number(),
  updatedAt: v.number(),
  statusChangedAt: v.number(),
});

export const contractDocValidator = v.object({
  _id: v.id("contracts"),
  _creationTime: v.number(),
  leadId: v.id("leads"),
  accessToken: v.string(),
  status: contractStatus,
  clientName: v.string(),
  maintenanceFeeMonthly: v.number(),
  agreementDate: v.optional(v.string()),
  hexacombSignerName: v.string(),
  hexacombSignerTitle: v.string(),
  hexacombSignedAt: v.optional(v.string()),
  clientSignerName: v.optional(v.string()),
  clientSignerTitle: v.optional(v.string()),
  clientSignedAt: v.optional(v.string()),
  acceptedTerms: v.optional(v.boolean()),
  sentAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const clientDocValidator = v.object({
  _id: v.id("clients"),
  _creationTime: v.number(),
  leadId: v.id("leads"),
  name: v.string(),
  email: v.string(),
  phase: clientPhase,
  designReviewUrl: v.optional(v.string()),
  productionUrl: v.optional(v.string()),
  goalsSummary: v.optional(v.string()),
  /** @deprecated Prefer clientNotes table; kept for legacy rows. */
  conversationNotes: v.optional(v.string()),
  /** Unguessable public feedback link token; backfilled for legacy rows. */
  feedbackToken: v.optional(v.string()),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const clientNoteDocValidator = v.object({
  _id: v.id("clientNotes"),
  _creationTime: v.number(),
  clientId: v.id("clients"),
  parentId: v.optional(v.id("clientNotes")),
  body: v.string(),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const clientFeedbackDocValidator = v.object({
  _id: v.id("clientFeedback"),
  _creationTime: v.number(),
  clientId: v.id("clients"),
  message: v.string(),
  rating: v.optional(v.number()),
  submitterName: v.optional(v.string()),
  createdAt: v.number(),
});

export const designDemoDocValidator = v.object({
  _id: v.id("designDemos"),
  _creationTime: v.number(),
  clientId: v.id("clients"),
  title: v.string(),
  demoUrl: v.string(),
  accessToken: v.string(),
  status: designDemoStatus,
  sentAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const designDemoCommentDocValidator = v.object({
  _id: v.id("designDemoComments"),
  _creationTime: v.number(),
  demoId: v.id("designDemos"),
  clientId: v.id("clients"),
  body: v.string(),
  /** @deprecated Pin feedback removed; kept optional for legacy rows. */
  xPercent: v.optional(v.number()),
  /** @deprecated Pin feedback removed; kept optional for legacy rows. */
  yPercent: v.optional(v.number()),
  screenshotStorageId: v.optional(v.id("_storage")),
  submitterName: v.optional(v.string()),
  createdAt: v.number(),
});

/** Query DTO: stored comment fields plus optional resolved storage URL. */
export const designDemoCommentWithUrlValidator = v.object({
  _id: v.id("designDemoComments"),
  _creationTime: v.number(),
  demoId: v.id("designDemos"),
  clientId: v.id("clients"),
  body: v.string(),
  xPercent: v.optional(v.number()),
  yPercent: v.optional(v.number()),
  screenshotStorageId: v.optional(v.id("_storage")),
  screenshotUrl: v.union(v.string(), v.null()),
  submitterName: v.optional(v.string()),
  createdAt: v.number(),
});

export default defineSchema({
  leads: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    business: v.optional(v.string()),
    website: v.optional(v.string()),
    source: leadSource,
    attribution: v.optional(utmAttribution),
    temperature: leadTemperature,
    status: leadStatus,
    industry: v.optional(v.string()),
    hasExistingWebsite: v.optional(v.string()),
    goal: v.optional(v.string()),
    pageCount: v.optional(v.string()),
    visitors: v.optional(v.string()),
    features: v.optional(v.array(v.string())),
    timeline: v.optional(v.string()),
    notes: v.optional(v.string()),
    message: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    statusChangedAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_email_and_source_and_website", ["email", "source", "website"])
    .index("by_status", ["status"])
    .index("by_source", ["source"])
    .index("by_createdAt", ["createdAt"]),

  contracts: defineTable({
    leadId: v.id("leads"),
    accessToken: v.string(),
    status: contractStatus,
    clientName: v.string(),
    maintenanceFeeMonthly: v.number(),
    agreementDate: v.optional(v.string()),
    hexacombSignerName: v.string(),
    hexacombSignerTitle: v.string(),
    hexacombSignedAt: v.optional(v.string()),
    clientSignerName: v.optional(v.string()),
    clientSignerTitle: v.optional(v.string()),
    clientSignedAt: v.optional(v.string()),
    acceptedTerms: v.optional(v.boolean()),
    sentAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_lead", ["leadId"])
    .index("by_accessToken", ["accessToken"])
    .index("by_status", ["status"]),

  clients: defineTable({
    leadId: v.id("leads"),
    name: v.string(),
    email: v.string(),
    phase: clientPhase,
    designReviewUrl: v.optional(v.string()),
    productionUrl: v.optional(v.string()),
    goalsSummary: v.optional(v.string()),
    /** @deprecated Prefer clientNotes table; kept for legacy rows. */
    conversationNotes: v.optional(v.string()),
    /** Unguessable public feedback link token; backfilled for legacy rows. */
    feedbackToken: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_lead", ["leadId"])
    .index("by_createdAt", ["createdAt"])
    .index("by_phase", ["phase"])
    .index("by_feedbackToken", ["feedbackToken"]),

  clientNotes: defineTable({
    clientId: v.id("clients"),
    parentId: v.optional(v.id("clientNotes")),
    body: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_client", ["clientId"])
    .index("by_client_and_createdAt", ["clientId", "createdAt"])
    .index("by_parent", ["parentId"]),

  clientFeedback: defineTable({
    clientId: v.id("clients"),
    message: v.string(),
    rating: v.optional(v.number()),
    submitterName: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_client_and_createdAt", ["clientId", "createdAt"]),

  designDemos: defineTable({
    clientId: v.id("clients"),
    title: v.string(),
    demoUrl: v.string(),
    accessToken: v.string(),
    status: designDemoStatus,
    sentAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_client", ["clientId"])
    .index("by_accessToken", ["accessToken"])
    .index("by_client_and_createdAt", ["clientId", "createdAt"]),

  designDemoComments: defineTable({
    demoId: v.id("designDemos"),
    clientId: v.id("clients"),
    body: v.string(),
    /** @deprecated Pin feedback removed; kept optional for legacy rows. */
    xPercent: v.optional(v.number()),
    /** @deprecated Pin feedback removed; kept optional for legacy rows. */
    yPercent: v.optional(v.number()),
    screenshotStorageId: v.optional(v.id("_storage")),
    submitterName: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_demo", ["demoId"])
    .index("by_client_and_createdAt", ["clientId", "createdAt"]),

  blogPosts: defineTable({
    title: v.string(),
    slug: v.string(),
    excerpt: v.string(),
    contentMarkdown: v.string(),
    status: blogPostStatus,
    author: v.string(),
    tags: v.array(v.string()),
    metaTitle: v.optional(v.string()),
    metaDescription: v.optional(v.string()),
    coverImageUrl: v.optional(v.string()),
    coverImageAlt: v.optional(v.string()),
    publishedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_status_and_publishedAt", ["status", "publishedAt"])
    .index("by_updatedAt", ["updatedAt"]),

  blogApiKeys: defineTable({
    name: v.string(),
    keyHash: v.string(),
    keyPrefix: v.string(),
    canPublish: v.boolean(),
    lastUsedAt: v.optional(v.number()),
    revokedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_keyHash", ["keyHash"])
    .index("by_createdAt", ["createdAt"]),

  blogImages: defineTable({
    storageId: v.id("_storage"),
    filename: v.string(),
    contentType: v.string(),
    createdAt: v.number(),
  }).index("by_createdAt", ["createdAt"]),
});
