import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import { createId } from "@paralleldrive/cuid2";
import path from "path";
import fs from "fs";

const dbPath = path.join(process.cwd(), "data", "nda-generator.db");
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    template_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    disclosing_party_name TEXT NOT NULL DEFAULT 'Zora Labs, Inc.',
    disclosing_party_address TEXT,
    disclosing_party_signatory TEXT,
    disclosing_party_title TEXT,
    counterparty_name TEXT NOT NULL,
    counterparty_address TEXT,
    counterparty_signatory TEXT,
    counterparty_title TEXT,
    effective_date TEXT NOT NULL,
    confidentiality_period INTEGER NOT NULL DEFAULT 24,
    governing_law_state TEXT NOT NULL DEFAULT 'Delaware',
    purpose TEXT,
    created_by_id TEXT NOT NULL REFERENCES users(id),
    pdf_path TEXT,
    notes TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL REFERENCES documents(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    action TEXT NOT NULL,
    details TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS contract_reviews (
    id TEXT PRIMARY KEY,
    file_name TEXT NOT NULL,
    file_size INTEGER,
    contract_text TEXT NOT NULL,
    contract_type TEXT DEFAULT 'saas_vendor',
    provider TEXT NOT NULL DEFAULT 'openai',
    status TEXT NOT NULL DEFAULT 'uploading',
    analysis_result TEXT,
    risk_summary TEXT,
    error_message TEXT,
    selected_playbook_entry_ids TEXT,
    custom_instructions TEXT,
    created_by_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS playbook_entries (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    clause_title TEXT NOT NULL,
    contract_type TEXT NOT NULL DEFAULT 'saas_vendor',
    risk_level TEXT NOT NULL DEFAULT 'medium',
    market_position TEXT NOT NULL,
    preferred_position TEXT NOT NULL,
    fallback_position TEXT,
    red_line TEXT,
    rationale TEXT,
    vendor_pushback TEXT,
    counter_arguments TEXT,
    notes TEXT,
    sources TEXT,
    negotiation_wins INTEGER DEFAULT 0,
    negotiation_total INTEGER DEFAULT 0,
    tags TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS playbook_bundles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    entry_ids TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0,
    created_by_id TEXT REFERENCES users(id),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
`);

// --- Migrations for existing databases ---
try {
  db.exec(`ALTER TABLE contract_reviews ADD COLUMN selected_playbook_entry_ids TEXT`);
  console.log("Added selected_playbook_entry_ids column");
} catch {
  // Column already exists
}

try {
  db.exec(`ALTER TABLE contract_reviews ADD COLUMN custom_instructions TEXT`);
  console.log("Added custom_instructions column");
} catch {
  // Column already exists
}

try {
  db.exec(`ALTER TABLE contract_reviews ADD COLUMN bundle_id TEXT REFERENCES playbook_bundles(id)`);
  console.log("Added bundle_id column to contract_reviews");
} catch {
  // Column already exists
}

const passwordHash = bcrypt.hashSync("changeme123", 12);
const now = Date.now();

// Check if admin already exists
const existing = db.prepare("SELECT id FROM users WHERE email = ?").get("gc@zoralabs.com");

if (!existing) {
  db.prepare(
    "INSERT INTO users (id, email, name, password_hash, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(createId(), "gc@zoralabs.com", "General Counsel", passwordHash, "admin", now, now);
  console.log("Admin user created: gc@zoralabs.com / changeme123");
} else {
  console.log("Admin user already exists");
}

// -------------------------------------------------------------------
// Seed Playbook Entries — SaaS Vendor Agreement Positions
// -------------------------------------------------------------------

interface PlaybookEntry {
  category: string;
  clauseTitle: string;
  contractType: string;
  riskLevel: string;
  marketPosition: string;
  preferredPosition: string;
  fallbackPosition: string | null;
  redLine: string | null;
  rationale: string | null;
  vendorPushback: string | null;
  counterArguments: string | null;
  notes: string | null;
  sources: string | null;
  tags: string;
}

const entries: PlaybookEntry[] = [
  // 1. Limitation of Liability — Cap
  {
    category: "Liability",
    clauseTitle: "Limitation of Liability — Aggregate Cap",
    contractType: "saas_vendor",
    riskLevel: "critical",
    marketPosition:
      "Market standard for SaaS agreements is to cap aggregate liability at 12 months of fees paid or payable. Enterprise deals with higher risk profiles (data-heavy, regulated industries) often see caps at 24 months. Uncapped liability is rare and typically reserved for specific carve-outs only.",
    preferredPosition:
      "Cap vendor's aggregate liability at the greater of (a) 24 months of fees paid or payable, or (b) $2,000,000. Ensure the cap is mutual. Carve out IP infringement indemnity, data breach, confidentiality breaches, and willful misconduct from the general cap.",
    fallbackPosition:
      "Accept 12 months of fees paid or payable as the cap, provided that data breach liability, IP infringement indemnity, and confidentiality breaches are carved out with a separate super-cap of at least 2x the general cap.",
    redLine:
      "Reject any cap below 12 months of fees. Reject any structure that lumps data breach and IP infringement under the general cap with no carve-out. Walk away if vendor insists on capping data breach liability at the general cap amount.",
    rationale:
      "The liability cap directly determines maximum recovery in a loss scenario. A 12-month floor ensures meaningful recourse. Carve-outs for data breach and IP claims are essential because those exposures routinely exceed general operational liability, particularly in regulated sectors.",
    vendorPushback:
      "Vendors commonly argue that uncapped or super-capped carve-outs create unpredictable exposure for their business and are not reflected in pricing. They may claim their insurance does not cover unlimited exposure and push for all liability under one cap.",
    counterArguments:
      "Respond that the super-cap is not unlimited — it is a defined multiple (2x). Emphasize that the customer bears disproportionate risk in a data breach scenario (regulatory fines, class actions, reputational damage). Note that major SaaS vendors (Salesforce, AWS, Microsoft) routinely agree to carve-out structures in enterprise deals. Insurance availability is the vendor's business decision, not the customer's problem.",
    notes:
      "Always check if vendor's form agreement uses 'fees paid' vs 'fees paid or payable' — the latter ensures the cap reflects the full contract value, not just amounts invoiced to date. For multi-year deals, this distinction is significant.",
    sources:
      "ABA Model SaaS Agreement Commentary; ACC Chief Legal Officers Survey 2024; Gartner SaaS Negotiation Guide",
    tags: "SaaS, liability, cap, carve-out, enterprise",
  },

  // 2. Limitation of Liability — Consequential Damages
  {
    category: "Liability",
    clauseTitle: "Limitation of Liability — Consequential Damages Waiver",
    contractType: "saas_vendor",
    riskLevel: "high",
    marketPosition:
      "Most SaaS agreements include a mutual waiver of indirect, consequential, special, and incidental damages. However, market practice carves out key categories from this waiver: IP infringement indemnity obligations, breaches of confidentiality, data protection obligations, and willful or grossly negligent conduct.",
    preferredPosition:
      "Accept a mutual consequential damages waiver with explicit carve-outs for: (i) vendor's data breach / security incident obligations, (ii) breach of confidentiality, (iii) IP infringement indemnity, (iv) willful misconduct or gross negligence, and (v) violations of applicable law.",
    fallbackPosition:
      "Accept the mutual waiver with carve-outs limited to data breach, confidentiality breach, and IP indemnity. Drop willful misconduct carve-out if vendor provides enhanced data protection commitments.",
    redLine:
      "Reject a blanket consequential damages waiver with zero carve-outs. If vendor's data breach causes regulatory fines or third-party claims, those must not be shielded by the consequential damages waiver.",
    rationale:
      "Without carve-outs, the consequential damages waiver can effectively eliminate meaningful recovery for the most damaging breach scenarios. Regulatory fines from data breaches and costs of IP litigation are inherently 'consequential' — waiving them leaves the customer fully exposed.",
    vendorPushback:
      "Vendors argue that carving out consequential damages makes the waiver meaningless and that pricing does not account for unlimited consequential exposure. Some vendors claim their insurance carriers require a clean waiver.",
    counterArguments:
      "The carve-outs are narrow and specifically targeted at scenarios where the vendor's actions (or failures) cause outsized harm. This is not 'unlimited' — it is subject to the super-cap. Point out that the customer's downstream exposure to its own customers and regulators makes these carve-outs a baseline requirement, not a negotiation luxury.",
    notes:
      "Pay attention to whether the waiver language says 'regardless of the form of action' or 'whether in contract, tort, or otherwise' — broad form-of-action language can inadvertently waive claims you intend to preserve.",
    sources:
      "ABA Business Law Section — Cloud Computing Committee; Practical Law Standard Clauses",
    tags: "SaaS, liability, consequential damages, waiver, carve-out",
  },

  // 3. Indemnification
  {
    category: "Indemnification",
    clauseTitle: "IP Indemnification",
    contractType: "saas_vendor",
    riskLevel: "high",
    marketPosition:
      "Market standard requires the vendor to indemnify the customer against third-party IP infringement claims arising from the customer's authorized use of the service. The vendor should have a duty to defend (not just indemnify). Customer-side indemnity for misuse, unauthorized modifications, or combination with non-vendor products is accepted.",
    preferredPosition:
      "Vendor provides full IP indemnification with a duty to defend and hold harmless against any third-party claim alleging that the customer's authorized use of the service infringes any patent, copyright, trademark, or trade secret. Vendor bears costs of defense including reasonable attorneys' fees. Vendor may, at its option, procure a license, modify the service, or provide a functionally equivalent replacement. Refund right as a last resort (pro-rata for prepaid unused fees).",
    fallbackPosition:
      "Accept vendor indemnity limited to patents and copyrights (dropping trademark/trade secret) if vendor's service is purely SaaS-delivered. Accept reasonable control-of-defense provisions where vendor selects counsel but must keep customer informed.",
    redLine:
      "Reject any agreement with no vendor IP indemnity. Reject language that limits indemnity to only 'adjudicated' infringement (must cover claims, not just judgments). Reject sole remedy of termination and refund without the duty to defend interim costs.",
    rationale:
      "Customers have zero control over the vendor's technology stack and supply chain. IP infringement risk is entirely created by the vendor. The duty to defend is critical because defense costs in patent litigation alone can exceed $3-5M. Without it, the customer funds litigation even if the vendor's product caused the problem.",
    vendorPushback:
      "Vendors may argue that broad IP indemnity increases their risk profile, that trade secret claims are inherently unpredictable, or that they should only indemnify for 'knowing' infringement.",
    counterArguments:
      "Customer has no visibility into vendor's development process or third-party code usage. 'Knowing' infringement standard is unworkable — most infringement is unintentional. Point to vendor's own IP representations and warranties as evidence they should stand behind their product. Major SaaS providers routinely provide this protection.",
    notes:
      "Ensure the indemnity survives termination. Check whether the vendor's cure right (modify/replace service) includes a requirement for 'materially equivalent functionality' — without this, the vendor could gut the product.",
    sources:
      "ACC Model IP Indemnification Clause; ABA SaaS Agreement Commentary",
    tags: "SaaS, indemnification, IP, duty to defend, patent",
  },

  // 4. Data Protection / DPA
  {
    category: "Data Protection",
    clauseTitle: "Data Processing Agreement — Core Terms",
    contractType: "saas_vendor",
    riskLevel: "critical",
    marketPosition:
      "For any SaaS vendor processing personal data, a comprehensive DPA is market standard. Key terms include: data processed only per documented instructions, 72-hour breach notification, prior written consent for sub-processors with 30-day notice of changes, annual SOC 2 Type II audit reports, data deletion or return upon termination, and clear allocation of controller/processor roles.",
    preferredPosition:
      "Require a standalone DPA (not buried in terms of service) with: (1) Processing strictly limited to documented customer instructions; (2) 48-hour breach notification with detailed incident report; (3) 30-day advance notice of new sub-processors with right to object and terminate without penalty; (4) Annual SOC 2 Type II report provided at no cost; (5) Customer audit rights with reasonable notice; (6) Data return in standard format + certified deletion within 30 days of termination; (7) Data localization commitments where required.",
    fallbackPosition:
      "Accept 72-hour breach notification (GDPR standard). Accept 30-day sub-processor notice without termination right, provided customer can object and vendor must address objection in good faith. Accept SOC 2 report as substitute for direct audit rights.",
    redLine:
      "Reject any DPA that allows vendor to process data for its own purposes (analytics, product improvement, benchmarking) beyond what is strictly necessary for service delivery. Reject sub-processor changes without any advance notice. Reject breach notification timelines exceeding 72 hours.",
    rationale:
      "Data protection failures create direct regulatory exposure (GDPR fines up to 4% of global revenue, CCPA statutory damages). The customer is the controller and bears primary regulatory liability even when the processor causes the breach. Short notification timelines are essential for the customer to meet its own regulatory notification obligations.",
    vendorPushback:
      "Vendors argue that 48-hour notification is operationally impractical, that sub-processor flexibility is needed for business continuity, and that direct audit rights are disruptive and costly.",
    counterArguments:
      "48 hours is achievable — GDPR already requires controller notification within 72 hours, and the processor must give the controller time to assess and report. Sub-processor changes should be a collaborative process, not a unilateral decision. SOC 2 reports as audit substitute is a reasonable middle ground. Vendor's data processing for its own benefit (analytics, ML training) is a hard no — it changes the legal relationship and creates additional regulatory exposure.",
    notes:
      "Always verify whether the vendor's standard DPA is GDPR-compliant, CCPA-compliant, or both. Check for Standard Contractual Clauses (SCCs) if cross-border transfers are involved. Review the sub-processor list before signing.",
    sources:
      "GDPR Articles 28-32; IAPP DPA Checklist; ACC Data Privacy Toolkit",
    tags: "SaaS, data protection, DPA, GDPR, CCPA, breach notification, sub-processor",
  },

  // 5. Confidentiality
  {
    category: "Confidentiality",
    clauseTitle: "Confidentiality Obligations",
    contractType: "saas_vendor",
    riskLevel: "medium",
    marketPosition:
      "Market standard is a mutual confidentiality clause with a 3-5 year survival period post-termination. Trade secrets should remain protected indefinitely. Standard of care is at least the same degree of care the receiving party uses for its own confidential information, but no less than reasonable care. Exceptions for information that is publicly available, independently developed, rightfully received from third parties, or required by law.",
    preferredPosition:
      "Mutual confidentiality obligations with 5-year post-termination survival for general confidential information and indefinite protection for trade secrets. Reasonable care standard (not 'same degree of care' which can be gamed). Require prior written notice before any legally compelled disclosure, with opportunity to seek protective order. Vendor must limit access to personnel with need-to-know and ensure they are bound by equivalent obligations.",
    fallbackPosition:
      "Accept 3-year survival period. Accept 'same degree of care, but no less than reasonable care' formulation. Accept that compelled disclosure notice may be limited by applicable law (e.g., grand jury subpoenas).",
    redLine:
      "Reject any confidentiality term shorter than 2 years post-termination. Reject provisions that allow vendor to use customer data for case studies, marketing, or PR without separate written consent. Reject any carve-out that permits vendor employees to retain customer data after departure.",
    rationale:
      "Confidentiality protections safeguard business-critical information shared during the vendor relationship. Short survival periods leave information unprotected during the period when competitive harm is most likely (immediately after the relationship ends). Marketing use carve-outs can inadvertently disclose deal terms or customer identity.",
    vendorPushback:
      "Vendors may argue that long survival periods create compliance burdens, that 'reasonable care' is too vague, and that they need marketing rights to grow their business.",
    counterArguments:
      "5 years is well within market range and vendor should have data retention policies regardless. 'Reasonable care' is a well-understood legal standard with extensive case law. Marketing consent should be handled through a separate release, not embedded in the MSA confidentiality clause.",
    notes:
      "Review whether the definition of 'Confidential Information' is broad enough to cover customer data, pricing terms, and technical integrations. Some vendor forms narrowly define it to exclude information shared verbally.",
    sources:
      "ABA Model Confidentiality Clauses; Practical Law Confidentiality Toolkit",
    tags: "SaaS, confidentiality, trade secrets, NDA, survival",
  },

  // 6. IP Ownership
  {
    category: "Intellectual Property",
    clauseTitle: "IP Ownership & Customer Data Rights",
    contractType: "saas_vendor",
    riskLevel: "high",
    marketPosition:
      "Market standard clearly delineates that the customer retains all rights in its data and any pre-existing IP. The vendor retains ownership of the service, platform, and any improvements. Key issue is treatment of aggregated/anonymized data and any customizations or configurations built for the customer.",
    preferredPosition:
      "Customer retains all right, title, and interest in customer data at all times. Vendor receives only a limited, non-exclusive license to process customer data solely to provide the service. Any customizations, configurations, or integrations built specifically for the customer are either owned by customer or licensed to customer perpetually. Vendor may not use customer data to train ML models or generate aggregated analytics without separate written consent.",
    fallbackPosition:
      "Accept vendor ownership of customizations provided customer receives a perpetual, irrevocable, royalty-free license to use them (including post-termination). Accept aggregated/anonymized data use if truly de-identified per NIST/ISO standards and not re-identifiable.",
    redLine:
      "Reject any provision where the vendor claims ownership or a broad license to customer data beyond service delivery. Reject provisions that grant vendor rights to customer's pre-existing IP. Reject any language that assigns customer's feedback or feature requests to the vendor without limitation.",
    rationale:
      "Customer data is the crown jewel. Vendor access must be strictly scoped to service delivery. Ownership ambiguity creates risk in M&A due diligence, regulatory audits, and competitive scenarios. Uncontrolled aggregation use can leak competitive intelligence even in 'anonymized' form.",
    vendorPushback:
      "Vendors argue they need aggregated data rights to improve their product for all customers and that restricting this stifles innovation. They may claim customizations contain their proprietary code and cannot be separated.",
    counterArguments:
      "Product improvement can be achieved through opt-in anonymized telemetry, not blanket data rights. If customizations contain vendor proprietary code, the customer needs a perpetual license to avoid lock-in. The customer's feedback drives product value — a blanket IP assignment for feature requests is overreaching.",
    notes:
      "Pay special attention to 'Usage Data' definitions — vendors often define this broadly to include metadata about how customers use the service, which can reveal business patterns and competitive intelligence.",
    sources:
      "ABA Cloud Computing Committee; ACC Technology Contracting Handbook",
    tags: "SaaS, IP, ownership, customer data, aggregated data, customizations",
  },

  // 7. Termination for Convenience
  {
    category: "Termination",
    clauseTitle: "Termination for Convenience",
    contractType: "saas_vendor",
    riskLevel: "medium",
    marketPosition:
      "Market standard for SaaS agreements is to allow either party to terminate for convenience with 30-60 days written notice, though many vendor forms only permit termination at the end of the current term (no mid-term convenience termination). Customer-favorable deals include pro-rata refund of prepaid unused fees upon termination for convenience.",
    preferredPosition:
      "Either party may terminate for convenience upon 60 days prior written notice. Upon customer's termination for convenience, vendor refunds all prepaid fees attributable to the unused portion of the then-current term on a pro-rata basis. Vendor must provide transition assistance for 90 days post-termination (at then-current rates or at no charge for data export).",
    fallbackPosition:
      "Accept termination for convenience effective only at end of current term with 60 days notice before renewal. Accept that no pro-rata refund applies for mid-term convenience termination, provided customer can terminate for cause (with refund) and has a short initial term (e.g., 1 year).",
    redLine:
      "Reject any contract with no termination right at all — perpetual lock-in with no exit mechanism is unacceptable. Reject provisions where vendor can terminate for convenience but customer cannot.",
    rationale:
      "Business needs change. Budget cuts, strategic pivots, M&A activity, and vendor performance issues that don't rise to 'cause' all create legitimate reasons to exit. One-sided termination rights create a power imbalance that leaves the customer captive.",
    vendorPushback:
      "Vendors argue that mid-term convenience termination undermines revenue predictability and that they structured pricing based on committed term length.",
    counterArguments:
      "Pro-rata refund makes the vendor whole for services delivered. Revenue predictability is the vendor's business model challenge, not the customer's contractual obligation. Suggest meeting in the middle with a termination fee (e.g., 3 months of fees) rather than full lock-in.",
    notes:
      "For multi-year deals, consider a termination fee structure that decreases over time (e.g., 6 months in year 1, 3 months in year 2, none in year 3) rather than a flat lock-in.",
    sources:
      "ACC SaaS Contracting Playbook; Gartner SaaS Negotiation Best Practices",
    tags: "SaaS, termination, convenience, refund, exit",
  },

  // 8. Termination for Cause / Cure Period
  {
    category: "Termination",
    clauseTitle: "Termination for Cause — Cure Period",
    contractType: "saas_vendor",
    riskLevel: "medium",
    marketPosition:
      "Market standard allows either party to terminate for material breach with a 30-day written cure period. Some agreements provide shorter cure periods (15 days) for payment defaults. Insolvency, assignment for benefit of creditors, and bankruptcy filings are typically immediate termination triggers without a cure period.",
    preferredPosition:
      "Either party may terminate for material breach upon 30 days written notice specifying the breach in reasonable detail. Cure period does not apply to breaches of confidentiality, data protection obligations, or IP infringement (these are immediate termination events). Insolvency/bankruptcy triggers immediate termination. Upon termination for vendor's breach, customer receives full refund of prepaid unused fees plus any damages.",
    fallbackPosition:
      "Accept a uniform 30-day cure period for all breaches including data and confidentiality, provided that repeated breaches of the same obligation (3+ occurrences in 12 months) trigger immediate termination without further cure opportunity.",
    redLine:
      "Reject cure periods longer than 30 days for any breach. Reject structures where only vendor has termination-for-cause rights. Reject any provision that waives the customer's right to damages upon termination for vendor breach.",
    rationale:
      "A reasonable cure period balances the interests of both parties by preventing termination for minor or quickly fixable issues. However, certain breaches (data security, confidentiality) cause irreparable harm that cannot be 'cured' in any meaningful sense — the data is already exposed. Immediate termination rights for those categories protect against ongoing exposure.",
    vendorPushback:
      "Vendors argue they need cure opportunities for data incidents because investigation takes time and immediate termination is disruptive.",
    counterArguments:
      "Investigation time does not require a cure period — the customer is not obligated to terminate immediately, only to have the right to do so. The cure period for a data breach would mean the customer is contractually locked in during an active security incident. That creates untenable regulatory and business risk.",
    notes:
      "Ensure the notice of breach must specify the nature of the breach in 'reasonable detail' — vague notices should not trigger termination or start the cure clock.",
    sources:
      "ABA Business Law Section; Practical Law Termination Clauses",
    tags: "SaaS, termination, cause, cure period, breach",
  },

  // 9. Auto-Renewal
  {
    category: "Termination",
    clauseTitle: "Auto-Renewal Terms",
    contractType: "saas_vendor",
    riskLevel: "medium",
    marketPosition:
      "Most SaaS agreements auto-renew for successive 1-year terms unless either party provides written notice of non-renewal 30-60 days before the end of the current term. Increasingly, state laws (e.g., California, New York, Illinois) impose specific requirements on auto-renewal disclosures and opt-out mechanisms. Renewal price increases are a common friction point.",
    preferredPosition:
      "Agreement auto-renews for successive 1-year terms unless either party provides written non-renewal notice at least 60 days before the end of the then-current term. Renewal pricing may not increase by more than 3-5% (or CPI, whichever is less) annually without customer's prior written consent. Vendor must provide written reminder of upcoming renewal and non-renewal deadline at least 90 days before term expiration.",
    fallbackPosition:
      "Accept 30-day non-renewal notice window. Accept CPI-based price increases without a hard cap, provided increases are disclosed at least 60 days before renewal.",
    redLine:
      "Reject non-renewal windows shorter than 30 days — these are designed to create missed deadlines. Reject uncapped renewal pricing (vendor should not be able to double the price upon renewal with no recourse). Reject multi-year auto-renewal terms.",
    rationale:
      "Auto-renewal is convenient for both parties but becomes predatory when combined with short opt-out windows and uncapped pricing. Several states now regulate auto-renewal as a consumer/business protection issue. Missed opt-out deadlines can lock customers into unwanted renewals at inflated prices.",
    vendorPushback:
      "Vendors argue that price caps limit their ability to adjust pricing to reflect market conditions, product improvements, and increased costs.",
    counterArguments:
      "CPI-based increases with a reasonable cap (5%) provide the vendor with fair adjustment while protecting the customer from sticker shock. If the vendor improves the product significantly, that should be reflected in an upgrade tier or add-on, not a forced price increase on the existing service. Reminder notices are low-cost and high-trust gestures.",
    notes:
      "Track all renewal dates in a calendar system with 90-day advance alerts. Many legal departments lose money simply by missing opt-out deadlines. This is a process issue as much as a contractual one.",
    sources:
      "ACC Auto-Renewal Best Practices; California Auto-Renewal Law (ARL); NY GBL Section 527-a",
    tags: "SaaS, auto-renewal, pricing, opt-out, renewal cap",
  },

  // 10. SLA / Warranty
  {
    category: "SLA",
    clauseTitle: "Service Level Agreement — Uptime & Credits",
    contractType: "saas_vendor",
    riskLevel: "high",
    marketPosition:
      "Market standard SLAs for enterprise SaaS commit to 99.9% monthly uptime (roughly 43 minutes of downtime per month). Service credits are the standard remedy, typically 5-10% of monthly fees for each percentage point below the SLA target. Leading vendors offer 99.95% or 99.99% for mission-critical services. SLA exclusions for scheduled maintenance, force majeure, and customer-caused issues are standard.",
    preferredPosition:
      "99.9% monthly uptime commitment with service credits: 10% of monthly fees for uptime between 99.0% and 99.9%, 25% for uptime between 95.0% and 99.0%, 50% for uptime below 95.0%. Credits should be automatic (not require customer claim). Scheduled maintenance windows must be during off-peak hours with 48+ hours advance notice. Chronic failure clause: if SLA is missed for 3 consecutive months, customer may terminate without penalty and receive pro-rata refund.",
    fallbackPosition:
      "Accept 99.5% uptime for non-critical services. Accept credit-upon-request model (vs. automatic) if credit process is simple (email request). Accept 24-hour advance notice for scheduled maintenance.",
    redLine:
      "Reject SLAs with no service credits (uptime 'target' only, with no remedy for failure). Reject SLAs where credits are capped at 5% of monthly fees regardless of severity. Reject SLAs that exclude all planned maintenance from uptime calculations without reasonable limits on maintenance frequency/duration.",
    rationale:
      "SLAs without teeth are marketing materials, not commitments. Service credits create financial incentives for the vendor to invest in reliability. The chronic failure termination right is essential — accumulating small credits while suffering persistent outages is not adequate remedy.",
    vendorPushback:
      "Vendors argue that automatic credits create administrative complexity, that chronic failure termination is unfair when they are investing in fixes, and that higher SLA tiers should come at premium pricing.",
    counterArguments:
      "Automatic credits are trivially implementable with modern billing systems. Chronic failure termination is a safety valve, not a punishment — if the vendor cannot deliver reliable service after 3 months of failure, the customer needs an exit. Higher pricing for higher SLAs is acceptable, but the baseline SLA should still have meaningful remedies.",
    notes:
      "Request the vendor's actual historical uptime data before signing. Many vendors publish status pages. Compare the SLA commitment against historical performance — if they promise 99.9% but have achieved 99.5% historically, the SLA is aspirational.",
    sources:
      "Gartner SaaS SLA Benchmarks; Uptime Institute Standards; ACC Technology Contracting Guide",
    tags: "SaaS, SLA, uptime, service credits, availability, maintenance",
  },

  // 11. Insurance
  {
    category: "Insurance",
    clauseTitle: "Vendor Insurance Requirements",
    contractType: "saas_vendor",
    riskLevel: "medium",
    marketPosition:
      "Market standard requires SaaS vendors to maintain: Commercial General Liability ($1-2M per occurrence), Professional Liability / E&O ($2-5M), Cyber Liability / Network Security ($5-10M for enterprise vendors), Workers' Compensation (statutory minimums), and Umbrella/Excess ($5M+). Cyber insurance requirements have increased significantly since 2020 and are now considered essential for any vendor handling personal data.",
    preferredPosition:
      "Vendor maintains throughout the term: (1) CGL at $2M per occurrence / $4M aggregate; (2) Professional Liability/E&O at $5M; (3) Cyber/Network Security at $10M; (4) Workers' Comp at statutory limits; (5) Umbrella at $5M. Customer named as additional insured on CGL. Certificates of insurance provided annually and upon request. 30-day prior notice of material policy changes or cancellation.",
    fallbackPosition:
      "Accept lower cyber coverage ($5M) for vendors with limited data exposure. Accept vendor's standard insurance package if it meets minimum thresholds. Waive additional insured requirement if vendor provides adequate indemnification.",
    redLine:
      "Reject vendors handling personal data or sensitive business data with no cyber insurance or cyber insurance below $2M. Reject vendors who refuse to provide certificates of insurance.",
    rationale:
      "Insurance is the backstop when indemnification obligations exceed the vendor's balance sheet. A vendor with strong contractual indemnities but no insurance to back them up provides illusory protection. Cyber insurance specifically covers the costs that matter most in a data breach — forensic investigation, notification, credit monitoring, regulatory defense.",
    vendorPushback:
      "Vendors, especially startups, argue that high insurance requirements are cost-prohibitive and that their standard coverage is adequate.",
    counterArguments:
      "Insurance requirements should be proportional to risk. For startups handling limited data, lower thresholds are acceptable. But for any vendor processing PII at scale, $5M+ cyber coverage is a baseline cost of doing business. If the vendor cannot afford insurance adequate for the risk, that itself is a risk signal.",
    notes:
      "Insurance requirements should be proportional to deal size and data sensitivity. A $50K/year SaaS tool for project management does not need the same insurance as a $500K/year platform processing employee health data.",
    sources:
      "ACC Insurance Requirements Guide; Marsh Cyber Insurance Benchmarks",
    tags: "SaaS, insurance, cyber liability, E&O, risk management",
  },

  // 12. Assignment / Change of Control
  {
    category: "Assignment",
    clauseTitle: "Assignment & Change of Control",
    contractType: "saas_vendor",
    riskLevel: "medium",
    marketPosition:
      "Market standard prohibits assignment by either party without the other's prior written consent, except in connection with a merger, acquisition, or sale of substantially all assets. Change of control provisions vary — some require consent, others merely require notice. The key customer concern is that a vendor acquisition by a competitor could compromise data security or service continuity.",
    preferredPosition:
      "Neither party may assign without prior written consent (not to be unreasonably withheld). Customer may assign freely to affiliates and in connection with M&A. Vendor change of control (merger, acquisition, sale of all/substantially all assets) requires 90 days prior written notice to customer and grants customer a right to terminate without penalty if the acquiring entity is a direct competitor or if the acquisition materially changes the vendor's ability to perform.",
    fallbackPosition:
      "Accept mutual assignment with consent for all transfers. Accept 30-day notice for vendor change of control with termination right (without the 'competitor' trigger). Accept that affiliate assignments do not require consent for either party.",
    redLine:
      "Reject provisions where vendor can freely assign without customer consent. Reject any structure where a competitor acquires the vendor and customer has no exit right. Reject provisions where assignment releases the assignor from its obligations.",
    rationale:
      "Vendor M&A is common in the SaaS market. When a vendor is acquired, the customer's data and service continuity are at risk. A competitor acquisition creates a direct conflict of interest. The customer needs the contractual right to exit cleanly when the vendor relationship fundamentally changes.",
    vendorPushback:
      "Vendors argue that assignment restrictions complicate M&A deals and that acquirers will honor existing contracts regardless.",
    counterArguments:
      "The customer's concern is not whether the contract is honored in letter, but whether the spirit of the relationship changes. A competitor acquiring the vendor has clear incentives to deprioritize or sunset the service. The termination right is narrowly scoped and only applies in genuinely concerning scenarios.",
    notes:
      "Always include anti-assignment language that says 'any assignment in violation of this section shall be void' — without this, an unauthorized assignment may be merely a breach rather than void.",
    sources:
      "ABA M&A Contract Provisions; ACC Change of Control Checklist",
    tags: "SaaS, assignment, change of control, M&A, competitor",
  },

  // 13. Governing Law / Dispute Resolution
  {
    category: "Governing Law",
    clauseTitle: "Governing Law & Dispute Resolution",
    contractType: "saas_vendor",
    riskLevel: "low",
    marketPosition:
      "Most SaaS agreements select the vendor's home state as governing law and exclusive jurisdiction. Customer-favorable positions select a neutral jurisdiction or the customer's home state. Delaware and New York are common choices due to well-developed commercial law. Mandatory arbitration clauses are increasingly common and can be advantageous (speed, confidentiality) or disadvantageous (limited discovery, limited appeal rights) depending on the context.",
    preferredPosition:
      "Governing law: Delaware (well-developed commercial case law, predictable outcomes). Exclusive jurisdiction: federal and state courts in Delaware. No mandatory arbitration for claims above $250K — preserve right to full litigation for significant disputes. Either party may seek injunctive relief in any court of competent jurisdiction without waiving the exclusive forum selection.",
    fallbackPosition:
      "Accept vendor's home state if it has developed commercial law (NY, CA, DE, TX, IL). Accept mandatory arbitration under AAA Commercial Rules for all disputes if arbitration clause includes: (1) at least limited discovery, (2) reasoned written award, and (3) prevailing party attorneys' fees.",
    redLine:
      "Reject governing law selection of a foreign country (customer should not litigate in Singapore or Ireland). Reject mandatory arbitration with no discovery rights. Reject class action waivers in consumer-facing contexts.",
    rationale:
      "Governing law determines the substantive rules that apply to contract interpretation and disputes. Selecting a jurisdiction with predictable, well-developed commercial law reduces uncertainty. Preserving litigation rights for large disputes ensures access to full discovery and appeal, which are critical for complex commercial claims.",
    vendorPushback:
      "Vendors insist on their home jurisdiction for convenience and cost. They argue arbitration is faster and more efficient for both parties.",
    counterArguments:
      "Most vendor-side disputes will involve a customer going to the vendor's jurisdiction anyway. The governing law choice is more important than venue for most practical purposes. If the vendor insists on arbitration, ensure it includes meaningful procedural protections — otherwise it is a one-sided advantage.",
    notes:
      "Check whether the vendor's form includes a jury trial waiver — this is separate from arbitration and should be evaluated independently. Jury waivers are enforceable in most states but not all.",
    sources:
      "ABA Dispute Resolution Section; Practical Law Governing Law Toolkit",
    tags: "SaaS, governing law, jurisdiction, arbitration, dispute resolution",
  },

  // 14. Force Majeure
  {
    category: "Force Majeure",
    clauseTitle: "Force Majeure",
    contractType: "saas_vendor",
    riskLevel: "low",
    marketPosition:
      "Post-COVID, force majeure clauses have received significantly more attention. Market standard excuses performance delays (not payment obligations) due to events beyond reasonable control, typically for a defined period (90-180 days) after which either party may terminate. Pandemic, epidemic, and government orders are now commonly listed. Payment obligations are almost never excused.",
    preferredPosition:
      "Force majeure excuses affected party's non-monetary obligations for events genuinely beyond reasonable control. Customer's payment obligations are never excused by vendor's force majeure. If force majeure continues for more than 90 days, either party may terminate with pro-rata refund of prepaid fees. Vendor must use commercially reasonable efforts to resume performance and provide regular status updates. Vendor must maintain and test a disaster recovery plan.",
    fallbackPosition:
      "Accept 180-day force majeure period before termination right triggers. Accept that vendor need only use 'reasonable efforts' (instead of 'commercially reasonable efforts') to resume performance.",
    redLine:
      "Reject force majeure clauses that excuse payment obligations. Reject force majeure clauses with no termination right at any point (indefinite suspension of performance). Reject clauses that include 'economic hardship' or 'market conditions' as force majeure events.",
    rationale:
      "Force majeure is a mutual protection for genuinely unforeseeable events. The 90-day termination trigger ensures neither party is locked in indefinitely during extended disruptions. Payment should never be excused because the vendor's force majeure does not create a force majeure for the customer's budget obligations. Economic conditions are business risks, not force majeure events.",
    vendorPushback:
      "Vendors argue that longer force majeure periods give them time to recover without losing the customer relationship, and that infrastructure disruptions require more than 90 days to resolve.",
    counterArguments:
      "90 days is generous for genuine emergency recovery. If the vendor cannot resume service within 90 days, the customer has legitimate business needs that cannot wait. The customer is paying for a service, not financing the vendor's disaster recovery. Extended outages beyond 90 days are effectively service failure, not force majeure.",
    notes:
      "Post-COVID, ensure that 'pandemic' or 'epidemic' language does not create a standing excuse for future health-related disruptions. Consider whether the clause should require the event to be unforeseeable at the time of contracting.",
    sources:
      "ABA Force Majeure Task Force Report; ACC Post-COVID Contracting Guidance",
    tags: "SaaS, force majeure, pandemic, termination, disaster recovery",
  },

  // 15. Audit Rights
  {
    category: "Audit Rights",
    clauseTitle: "Audit Rights & Compliance Verification",
    contractType: "saas_vendor",
    riskLevel: "medium",
    marketPosition:
      "Market standard provides the customer with some form of verification right, most commonly through the vendor's SOC 2 Type II report or ISO 27001 certification rather than direct on-site audits. Direct audit rights are more common in regulated industries (financial services, healthcare) and larger enterprise deals. Frequency is typically annual with reasonable advance notice.",
    preferredPosition:
      "Vendor provides SOC 2 Type II audit report annually at no cost, covering the full scope of services. Customer retains the right to conduct or commission a third-party audit upon 30 days written notice, no more than once per year, at customer's expense (unless the audit reveals material non-compliance, in which case vendor bears the cost). Vendor cooperates fully and provides access to relevant systems, personnel, and records. For data protection: customer audit rights as required by GDPR Article 28(3)(h).",
    fallbackPosition:
      "Accept SOC 2 Type II report as the sole verification method for general compliance, but preserve direct audit rights specifically for data protection compliance (GDPR/CCPA). Accept that audits may be limited to vendor's premises during business hours with confidentiality obligations.",
    redLine:
      "Reject agreements with no audit or verification rights whatsoever. Reject vendors who refuse to provide any third-party compliance report (SOC 2, ISO 27001, or equivalent). For regulated industries, reject the absence of direct audit rights for regulatory compliance verification.",
    rationale:
      "Trust but verify. SOC 2 reports provide standardized independent verification at low cost and disruption. Direct audit rights serve as a safety valve and may be required by regulators (financial services regulators, data protection authorities). The cost-shifting mechanism for non-compliance audits incentivizes the vendor to maintain compliance proactively.",
    vendorPushback:
      "Vendors argue that on-site audits are disruptive, expensive, and that SOC 2 reports should be sufficient. Multi-tenant SaaS environments make customer-specific audits impractical.",
    counterArguments:
      "SOC 2 is sufficient for routine verification — we agree. The direct audit right is a backstop for serious concerns and regulatory requirements, not routine use. Annual frequency with advance notice is minimally disruptive. Cost-shifting for non-compliance audits aligns incentives correctly. Regulatory requirements (particularly GDPR) may mandate direct audit access regardless of vendor preference.",
    notes:
      "Always review the scope of the SOC 2 report — some vendors' reports cover only a subset of their services. Ensure the report covers the specific service you are purchasing, not just the vendor's core platform.",
    sources:
      "AICPA SOC 2 Framework; GDPR Article 28(3)(h); ISACA Vendor Audit Guide",
    tags: "SaaS, audit, SOC 2, compliance, GDPR, verification",
  },
];

// Insert playbook entries
const existingCount = db.prepare("SELECT COUNT(*) as count FROM playbook_entries").get() as { count: number };

if (existingCount.count === 0) {
  const insert = db.prepare(`
    INSERT INTO playbook_entries (
      id, category, clause_title, contract_type, risk_level,
      market_position, preferred_position, fallback_position, red_line,
      rationale, vendor_pushback, counter_arguments,
      notes, sources, negotiation_wins, negotiation_total, tags,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((entries: PlaybookEntry[]) => {
    for (const e of entries) {
      insert.run(
        createId(),
        e.category,
        e.clauseTitle,
        e.contractType,
        e.riskLevel,
        e.marketPosition,
        e.preferredPosition,
        e.fallbackPosition,
        e.redLine,
        e.rationale,
        e.vendorPushback,
        e.counterArguments,
        e.notes,
        e.sources,
        0,
        0,
        e.tags,
        now,
        now
      );
    }
  });

  insertMany(entries);
  console.log(`Seeded ${entries.length} playbook entries`);
} else {
  console.log(`Playbook already has ${existingCount.count} entries — skipping seed`);
}

// -------------------------------------------------------------------
// Seed Default Bundles
// -------------------------------------------------------------------

const existingBundles = db.prepare("SELECT COUNT(*) as count FROM playbook_bundles").get() as { count: number };

if (existingBundles.count === 0) {
  // Query all playbook entries to resolve IDs by clause title
  const allEntries = db.prepare("SELECT id, clause_title, category FROM playbook_entries").all() as Array<{ id: string; clause_title: string; category: string }>;

  const findIds = (titleSubstrings: string[]) =>
    allEntries.filter((e) => titleSubstrings.some((t) => e.clause_title.includes(t))).map((e) => e.id);

  const allIds = allEntries.map((e) => e.id);

  const defaultBundles = [
    {
      name: "SaaS Vendor Agreement",
      description: "Full review for SaaS/software vendor agreements — covers liability, indemnification, data protection, IP, termination, SLA, insurance, and more.",
      entryIds: JSON.stringify(allIds),
    },
    {
      name: "NDA / Confidentiality Agreement",
      description: "Focused review for standalone NDAs and confidentiality agreements.",
      entryIds: JSON.stringify(findIds(["Confidentiality Obligations", "IP Ownership"])),
    },
    {
      name: "Data Processing Agreement (DPA)",
      description: "Review for DPAs covering data protection obligations, audit rights, and confidentiality.",
      entryIds: JSON.stringify(findIds(["Data Processing Agreement", "Audit Rights", "Confidentiality Obligations"])),
    },
  ];

  const insertBundle = db.prepare(`
    INSERT INTO playbook_bundles (id, name, description, entry_ids, is_default, created_by_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, 1, NULL, ?, ?)
  `);

  for (const b of defaultBundles) {
    insertBundle.run(createId(), b.name, b.description, b.entryIds, now, now);
  }
  console.log(`Seeded ${defaultBundles.length} default bundles`);
} else {
  console.log(`Bundles already exist (${existingBundles.count}) — skipping seed`);
}

db.close();
console.log("Done!");
