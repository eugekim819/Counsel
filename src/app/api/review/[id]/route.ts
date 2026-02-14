import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { contractReviews, playbookBundles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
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

  // Resolve bundle name if bundleId exists
  let bundleName: string | null = null;
  if (review.bundleId) {
    const bundle = await db.query.playbookBundles.findFirst({
      where: eq(playbookBundles.id, review.bundleId),
    });
    bundleName = bundle?.name || null;
  }

  // Parse JSON fields
  const result = {
    ...review,
    analysisResult: review.analysisResult ? JSON.parse(review.analysisResult) : null,
    riskSummary: review.riskSummary ? JSON.parse(review.riskSummary) : null,
    bundleName,
  };

  return NextResponse.json(result);
}
