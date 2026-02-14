import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { playbookEntries } from "@/lib/db/schema";
import { createId } from "@paralleldrive/cuid2";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (!Array.isArray(body.entries) || body.entries.length === 0) {
      return NextResponse.json(
        { error: "Entries array is required and must not be empty" },
        { status: 400 }
      );
    }

    const ids: string[] = [];

    for (const entry of body.entries) {
      if (!entry.category || !entry.clauseTitle || !entry.marketPosition || !entry.preferredPosition) {
        return NextResponse.json(
          { error: `Entry "${entry.clauseTitle || "unknown"}" is missing required fields (category, clauseTitle, marketPosition, preferredPosition)` },
          { status: 400 }
        );
      }

      const id = createId();
      ids.push(id);

      await db.insert(playbookEntries).values({
        id,
        category: entry.category,
        clauseTitle: entry.clauseTitle,
        contractType: entry.contractType || "saas_vendor",
        riskLevel: entry.riskLevel || "medium",
        marketPosition: entry.marketPosition,
        preferredPosition: entry.preferredPosition,
        fallbackPosition: entry.fallbackPosition || null,
        redLine: entry.redLine || null,
        rationale: entry.rationale || null,
        vendorPushback: entry.vendorPushback || null,
        counterArguments: entry.counterArguments || null,
        notes: entry.notes || null,
        sources: entry.sources || null,
        tags: entry.tags || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    return NextResponse.json({ ids }, { status: 201 });
  } catch (error) {
    console.error("Bulk create error:", error);
    return NextResponse.json(
      { error: "Failed to create playbook entries" },
      { status: 500 }
    );
  }
}
