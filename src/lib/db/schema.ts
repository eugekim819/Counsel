import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "user"] }).notNull().default("user"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey(),
  templateType: text("template_type", { enum: ["mutual_nda"] }).notNull(),
  status: text("status", { enum: ["draft", "finalized", "sent", "signed", "expired"] }).notNull().default("draft"),

  disclosingPartyName: text("disclosing_party_name").notNull().default("Zora Labs, Inc."),
  disclosingPartyAddress: text("disclosing_party_address"),
  disclosingPartySignatory: text("disclosing_party_signatory"),
  disclosingPartyTitle: text("disclosing_party_title"),

  counterpartyName: text("counterparty_name").notNull(),
  counterpartyAddress: text("counterparty_address"),
  counterpartySignatory: text("counterparty_signatory"),
  counterpartyTitle: text("counterparty_title"),

  effectiveDate: text("effective_date").notNull(),
  confidentialityPeriod: integer("confidentiality_period").notNull().default(24),
  governingLawState: text("governing_law_state").notNull().default("Delaware"),
  purpose: text("purpose"),

  createdById: text("created_by_id").notNull().references(() => users.id),
  pdfPath: text("pdf_path"),
  notes: text("notes"),

  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const auditLog = sqliteTable("audit_log", {
  id: text("id").primaryKey(),
  documentId: text("document_id").notNull().references(() => documents.id),
  userId: text("user_id").notNull().references(() => users.id),
  action: text("action", { enum: ["created", "updated", "finalized", "downloaded", "status_changed"] }).notNull(),
  details: text("details"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const playbookEntries = sqliteTable("playbook_entries", {
  id: text("id").primaryKey(),
  category: text("category").notNull(),
  clauseTitle: text("clause_title").notNull(),
  contractType: text("contract_type").notNull().default("saas_vendor"),
  riskLevel: text("risk_level", { enum: ["low", "medium", "high", "critical"] }).notNull().default("medium"),
  marketPosition: text("market_position").notNull(),
  preferredPosition: text("preferred_position").notNull(),
  fallbackPosition: text("fallback_position"),
  redLine: text("red_line"),
  rationale: text("rationale"),
  vendorPushback: text("vendor_pushback"),
  counterArguments: text("counter_arguments"),
  notes: text("notes"),
  sources: text("sources"),
  negotiationWins: integer("negotiation_wins").default(0),
  negotiationTotal: integer("negotiation_total").default(0),
  tags: text("tags"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const playbookBundles = sqliteTable("playbook_bundles", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  entryIds: text("entry_ids").notNull(), // JSON array of playbook entry IDs
  isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
  createdById: text("created_by_id").references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const contractReviews = sqliteTable("contract_reviews", {
  id: text("id").primaryKey(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size"),
  contractText: text("contract_text").notNull(),
  contractType: text("contract_type").default("saas_vendor"),
  provider: text("provider", { enum: ["openai", "anthropic", "gemini"] }).notNull().default("gemini"),
  status: text("status", { enum: ["uploading", "analyzing", "complete", "error"] }).notNull().default("uploading"),
  analysisResult: text("analysis_result"),
  riskSummary: text("risk_summary"),
  errorMessage: text("error_message"),
  selectedPlaybookEntryIds: text("selected_playbook_entry_ids"),
  customInstructions: text("custom_instructions"),
  bundleId: text("bundle_id").references(() => playbookBundles.id),
  createdById: text("created_by_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});
