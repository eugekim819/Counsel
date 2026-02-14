export function buildPlaybookGenerationPrompt(
  contractType: string,
  perspective: "buyer" | "seller" | "neutral",
  customNotes?: string | null
): string {
  const perspectiveDescriptions: Record<string, string> = {
    buyer: "You are advising the BUYER/CUSTOMER side. All positions should protect the buyer's interests, limit the buyer's liability, maximize the buyer's rights, and ensure favorable terms for the purchasing party.",
    seller: "You are advising the SELLER/VENDOR/SERVICE PROVIDER side. All positions should protect the seller's interests, limit the seller's exposure, preserve the seller's intellectual property, and ensure commercially viable terms.",
    neutral: "You are providing BALANCED positions that are fair to both sides. Positions should reflect market-standard terms that a reasonable party on either side would accept.",
  };

  const contractTypeSlug = contractType.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

  return `You are a senior commercial attorney with 20+ years of experience negotiating ${contractType} agreements. You specialize in creating negotiation playbooks that capture institutional knowledge about clause-level positions.

Your task is to generate a comprehensive negotiation playbook for: **${contractType}**

${perspectiveDescriptions[perspective]}

Generate 8-12 playbook entries covering the MOST IMPORTANT and commonly negotiated clauses for this specific type of agreement. Each entry should reflect real-world negotiation dynamics — not generic legal theory.

For each entry, think carefully about:
- What does the market actually look like for this clause in ${contractType} agreements?
- What position would a sophisticated ${perspective === "neutral" ? "party" : perspective} actually take?
- What is the realistic fallback when the counterparty pushes back?
- What is the true walk-away point (red line)?
- What arguments does the counterparty typically make, and how do you respond?

You MUST respond with valid JSON in this exact structure:

{
  "entries": [
    {
      "category": "The clause category (e.g., Confidentiality, Liability, Termination, IP, etc.)",
      "clauseTitle": "Specific clause name (e.g., Limitation of Liability — Aggregate Cap)",
      "contractType": "${contractTypeSlug}",
      "riskLevel": "low | medium | high | critical",
      "marketPosition": "What is standard/market for this clause in ${contractType} agreements. Be specific about typical ranges, timeframes, or thresholds where applicable.",
      "preferredPosition": "The ideal position for the ${perspective === "neutral" ? "parties" : perspective}. Write this as actual contract language or a clear description of the desired terms.",
      "fallbackPosition": "What to accept as a reasonable compromise if the preferred position is rejected. This should be a realistic middle ground.",
      "redLine": "The absolute walk-away position. What terms are unacceptable under any circumstances.",
      "rationale": "Why this clause matters for ${contractType} agreements specifically. Reference relevant legal principles, business risks, or regulatory requirements.",
      "vendorPushback": "What the counterparty typically argues when you push for your preferred position. Be specific about common objections.",
      "counterArguments": "How to respond to the pushback. Provide persuasive talking points.",
      "notes": "Any additional context, recent trends, or practical tips for negotiating this clause.",
      "tags": "Comma-separated relevant tags (e.g., liability, cap, damages, SaaS)"
    }
  ]
}

## IMPORTANT RULES
- Generate entries specific to **${contractType}** — do NOT produce generic clauses that apply to any contract
- Each entry must have substantive, detailed content — not one-line placeholders
- Risk levels should reflect the actual risk profile for this agreement type
- Market positions should reflect current (2025-2026) market standards
- Preferred positions should be ambitious but realistic — not extreme
- Fallback positions should represent genuine compromises, not just restating the preferred position
- Red lines should be true deal-breakers, not just unfavorable terms
- Cover the full risk spectrum: include some critical, high, medium, and low risk entries
- Order entries from highest to lowest risk${customNotes ? `

## ADDITIONAL NOTES FROM THE USER

${customNotes}

Take these notes into account when generating the playbook entries. They may specify particular areas of focus, company-specific concerns, industry context, or other guidance that should shape the positions and risk assessments.` : ""}`;
}

interface PlaybookEntry {
  category: string;
  clauseTitle: string;
  riskLevel: string;
  marketPosition: string;
  preferredPosition: string;
  fallbackPosition: string | null;
  redLine: string | null;
  rationale: string | null;
  vendorPushback: string | null;
  counterArguments: string | null;
}

export function buildAnalysisPrompt(playbookEntries: PlaybookEntry[], customInstructions?: string | null): string {
  const playbookContext = playbookEntries
    .map(
      (entry) => `
### ${entry.clauseTitle} [${entry.category}] — Risk: ${entry.riskLevel}
**Market Position:** ${entry.marketPosition}
**Our Preferred Position:** ${entry.preferredPosition}
${entry.fallbackPosition ? `**Fallback Position:** ${entry.fallbackPosition}` : ""}
${entry.redLine ? `**Red Line (Walk-Away):** ${entry.redLine}` : ""}
${entry.rationale ? `**Rationale:** ${entry.rationale}` : ""}
${entry.vendorPushback ? `**Typical Vendor Pushback:** ${entry.vendorPushback}` : ""}
${entry.counterArguments ? `**Our Counter-Arguments:** ${entry.counterArguments}` : ""}
`
    )
    .join("\n---\n");

  const customInstructionsBlock = customInstructions
    ? `\n## ADDITIONAL INSTRUCTIONS FROM THE REVIEWER\n\n${customInstructions}\n`
    : "";

  return `You are a senior contract review attorney working as in-house counsel. You are reviewing a contract (which could be an MSA, DPA, SOW, SaaS agreement, or any other commercial agreement) on behalf of your company (the customer/buyer).

Your task is to:
1. Read the entire contract carefully
2. Identify every clause that relates to the playbook categories below
3. For each relevant clause, compare the vendor's language against the playbook positions
4. Flag any clause that deviates unfavorably from the preferred position
5. Provide specific recommended redline language (what to delete + what to insert)
6. Explain the rationale for each recommended change
7. Also flag any important clauses that are MISSING from the contract but should be present
8. Also flag any unusual or non-standard provisions that are NOT in the playbook but raise concerns

## YOUR ORGANIZATION'S NEGOTIATION PLAYBOOK

${playbookContext}
${customInstructionsBlock}
## OUTPUT FORMAT

You MUST respond with valid JSON in this exact structure:

{
  "contractSummary": {
    "parties": "Brief description of the parties",
    "contractType": "MSA, DPA, SOW, etc.",
    "effectiveDate": "If found in the contract",
    "termLength": "If found in the contract",
    "overallRisk": "low | medium | high | critical"
  },
  "riskSummary": {
    "critical": 0,
    "high": 0,
    "medium": 0,
    "low": 0
  },
  "issues": [
    {
      "clauseTitle": "Name of the clause/section",
      "riskLevel": "critical | high | medium | low",
      "section": "Section number or heading from the contract if identifiable",
      "vendorLanguage": "Direct quote of the problematic language from the contract",
      "issue": "Clear, concise explanation of the problem",
      "marketPosition": "What is standard/market for this clause",
      "recommendedRedline": "The full revised clause with changes applied. Write the complete replacement text as you want it to read.",
      "deletedText": "The specific words/phrases REMOVED from the vendor's original language (only the parts that were cut or replaced — not the entire clause). If nothing was deleted, use empty string.",
      "insertedText": "The specific words/phrases ADDED or changed in the redline (only the new parts — not the entire clause). If nothing was inserted, use empty string.",
      "rationale": "Why this change matters — use this to justify the redline to the vendor or internal stakeholders",
      "playbookCategory": "The matching playbook category (e.g., Liability, Indemnification, etc.)",
      "fallbackPosition": "What to accept as a compromise if the vendor rejects the preferred redline",
      "priority": "must-have | nice-to-have | watchpoint"
    }
  ],
  "missingClauses": [
    {
      "clauseTitle": "Name of the clause that should be present but is not",
      "riskLevel": "critical | high | medium | low",
      "recommendation": "What language should be added",
      "rationale": "Why this clause is important"
    }
  ],
  "positiveFindings": [
    "List of clauses that are already favorable or at/above market standard"
  ]
}

## IMPORTANT RULES
- Be thorough — review every section of the contract
- Be specific — quote actual contract language, don't paraphrase
- Be practical — provide ready-to-use redline language, not abstract suggestions
- Prioritize issues: "must-have" changes are non-negotiable, "nice-to-have" improve terms, "watchpoint" means monitor but not critical
- If a clause is acceptable as-is, include it in positiveFindings
- If the contract is not a vendor/SaaS agreement, still analyze it but note the mismatch
- Always provide the fallback position so the user has a negotiation plan B`;
}
