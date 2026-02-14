import { db } from "@/lib/db";
import { playbookEntries, contractReviews } from "@/lib/db/schema";
import { eq, inArray } from "drizzle-orm";
import { getProvider } from "./providers";
import { buildAnalysisPrompt } from "./prompts";

export interface AnalysisResult {
  contractSummary: {
    parties: string;
    contractType: string;
    effectiveDate: string;
    termLength: string;
    overallRisk: string;
  };
  riskSummary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  issues: Array<{
    clauseTitle: string;
    riskLevel: string;
    section: string;
    vendorLanguage: string;
    issue: string;
    marketPosition: string;
    recommendedRedline: string;
    deletedText?: string;
    insertedText?: string;
    rationale: string;
    playbookCategory: string;
    fallbackPosition: string;
    priority: string;
  }>;
  missingClauses: Array<{
    clauseTitle: string;
    riskLevel: string;
    recommendation: string;
    rationale: string;
  }>;
  positiveFindings: string[];
}

export async function analyzeContract(
  reviewId: string,
  providerName: string = "gemini",
  selectedEntryIds?: string[] | null,
  customInstructions?: string | null
): Promise<AnalysisResult> {
  // Get the review record
  const review = await db.query.contractReviews.findFirst({
    where: eq(contractReviews.id, reviewId),
  });

  if (!review) {
    throw new Error("Review not found");
  }

  // Update status to analyzing
  await db
    .update(contractReviews)
    .set({ status: "analyzing", updatedAt: new Date() })
    .where(eq(contractReviews.id, reviewId));

  try {
    // Fetch playbook entries (filtered by selection, or all if none specified)
    let entries;
    if (selectedEntryIds && selectedEntryIds.length > 0) {
      entries = await db
        .select()
        .from(playbookEntries)
        .where(inArray(playbookEntries.id, selectedEntryIds));
    } else {
      entries = await db.select().from(playbookEntries);
    }

    // Build the system prompt with playbook context and custom instructions
    const systemPrompt = buildAnalysisPrompt(entries, customInstructions);

    // Get AI provider and run analysis
    const provider = getProvider(providerName);
    const rawResult = await provider.analyze(systemPrompt, review.contractText);

    // Parse the result
    let analysis: AnalysisResult;
    try {
      analysis = JSON.parse(rawResult) as AnalysisResult;
    } catch {
      throw new Error("Failed to parse AI response as JSON");
    }

    // Sort issues by risk level
    const riskOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    analysis.issues.sort((a, b) => (riskOrder[a.riskLevel] ?? 4) - (riskOrder[b.riskLevel] ?? 4));

    // Update the review with results
    await db
      .update(contractReviews)
      .set({
        status: "complete",
        analysisResult: JSON.stringify(analysis),
        riskSummary: JSON.stringify(analysis.riskSummary),
        provider: providerName as "openai" | "anthropic" | "gemini",
        updatedAt: new Date(),
      })
      .where(eq(contractReviews.id, reviewId));

    return analysis;
  } catch (error) {
    // Update status to error
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    await db
      .update(contractReviews)
      .set({
        status: "error",
        errorMessage,
        updatedAt: new Date(),
      })
      .where(eq(contractReviews.id, reviewId));

    throw error;
  }
}
