import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { contractReviews } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { analyzeContract } from "@/lib/ai/analyze-contract";

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const review = await db.query.contractReviews.findFirst({
    where: eq(contractReviews.id, params.id),
  });

  if (!review) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const provider = body.provider || "gemini";

  // Read stored context from original review
  let selectedEntryIds: string[] | null = null;
  if (review.selectedPlaybookEntryIds) {
    try {
      selectedEntryIds = JSON.parse(review.selectedPlaybookEntryIds as string);
    } catch {
      // ignore parse errors
    }
  }
  const customInstructions = (review.customInstructions as string) || null;

  // Reset status
  await db
    .update(contractReviews)
    .set({ status: "analyzing", errorMessage: null, updatedAt: new Date() })
    .where(eq(contractReviews.id, params.id));

  // Start analysis in background (preserves original context)
  analyzeContract(params.id, provider, selectedEntryIds, customInstructions).catch((err) => {
    console.error("Re-analysis failed for review", params.id, err);
  });

  return NextResponse.json({ status: "analyzing" });
}
