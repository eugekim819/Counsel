import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { playbookBundles, playbookEntries } from "@/lib/db/schema";
import { createId } from "@paralleldrive/cuid2";
import { desc, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bundles = await db
    .select()
    .from(playbookBundles)
    .orderBy(desc(playbookBundles.isDefault), desc(playbookBundles.createdAt));

  // Resolve entry details for each bundle
  const allEntryIds = new Set<string>();
  const parsedBundles = bundles.map((b) => {
    const entryIds: string[] = JSON.parse(b.entryIds);
    entryIds.forEach((id) => allEntryIds.add(id));
    return { ...b, entryIds };
  });

  // Fetch all referenced entries in one query
  let entryMap: Record<string, { id: string; clauseTitle: string; category: string; riskLevel: string }> = {};
  if (allEntryIds.size > 0) {
    const entries = await db
      .select({
        id: playbookEntries.id,
        clauseTitle: playbookEntries.clauseTitle,
        category: playbookEntries.category,
        riskLevel: playbookEntries.riskLevel,
      })
      .from(playbookEntries)
      .where(inArray(playbookEntries.id, Array.from(allEntryIds)));

    entryMap = Object.fromEntries(entries.map((e) => [e.id, e]));
  }

  const result = parsedBundles.map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    entryIds: b.entryIds,
    entryCount: b.entryIds.length,
    entries: b.entryIds
      .map((id) => entryMap[id])
      .filter(Boolean),
    isDefault: b.isDefault,
    createdAt: b.createdAt,
  }));

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  if (!body.name || !body.entryIds || !Array.isArray(body.entryIds) || body.entryIds.length === 0) {
    return NextResponse.json(
      { error: "Name and at least one entry are required" },
      { status: 400 }
    );
  }

  const id = createId();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const userId = (session.user as any).id as string;

  await db.insert(playbookBundles).values({
    id,
    name: body.name,
    description: body.description || null,
    entryIds: JSON.stringify(body.entryIds),
    isDefault: false,
    createdById: userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return NextResponse.json({ id }, { status: 201 });
}
