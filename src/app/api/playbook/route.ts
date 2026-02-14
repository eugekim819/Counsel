import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { playbookEntries } from "@/lib/db/schema";
import { createId } from "@paralleldrive/cuid2";
import { desc, eq, like, or, and } from "drizzle-orm";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const search = searchParams.get("search");

  const conditions = [];

  if (category) {
    conditions.push(eq(playbookEntries.category, category));
  }

  if (search) {
    const pattern = `%${search}%`;
    conditions.push(
      or(
        like(playbookEntries.clauseTitle, pattern),
        like(playbookEntries.category, pattern),
        like(playbookEntries.tags, pattern),
        like(playbookEntries.notes, pattern)
      )
    );
  }

  const entries = await db
    .select()
    .from(playbookEntries)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(playbookEntries.createdAt));

  return NextResponse.json(entries);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const id = createId();

  await db.insert(playbookEntries).values({
    id,
    category: body.category,
    clauseTitle: body.clauseTitle,
    contractType: body.contractType || "saas_vendor",
    riskLevel: body.riskLevel || "medium",
    marketPosition: body.marketPosition,
    preferredPosition: body.preferredPosition,
    fallbackPosition: body.fallbackPosition || null,
    redLine: body.redLine || null,
    rationale: body.rationale || null,
    vendorPushback: body.vendorPushback || null,
    counterArguments: body.counterArguments || null,
    notes: body.notes || null,
    sources: body.sources || null,
    negotiationWins: body.negotiationWins || 0,
    negotiationTotal: body.negotiationTotal || 0,
    tags: body.tags || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return NextResponse.json({ id }, { status: 201 });
}
