import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { playbookBundles, playbookEntries } from "@/lib/db/schema";
import { eq, inArray } from "drizzle-orm";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bundle = await db.query.playbookBundles.findFirst({
    where: eq(playbookBundles.id, params.id),
  });

  if (!bundle) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const entryIds: string[] = JSON.parse(bundle.entryIds);

  // Resolve entry details
  let entries: { id: string; clauseTitle: string; category: string; riskLevel: string }[] = [];
  if (entryIds.length > 0) {
    entries = await db
      .select({
        id: playbookEntries.id,
        clauseTitle: playbookEntries.clauseTitle,
        category: playbookEntries.category,
        riskLevel: playbookEntries.riskLevel,
      })
      .from(playbookEntries)
      .where(inArray(playbookEntries.id, entryIds));
  }

  return NextResponse.json({
    ...bundle,
    entryIds,
    entryCount: entryIds.length,
    entries,
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bundle = await db.query.playbookBundles.findFirst({
    where: eq(playbookBundles.id, params.id),
  });

  if (!bundle) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (bundle.isDefault) {
    return NextResponse.json(
      { error: "Cannot edit default bundles" },
      { status: 403 }
    );
  }

  const body = await request.json();

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (body.name) updates.name = body.name;
  if (body.description !== undefined) updates.description = body.description;
  if (body.entryIds && Array.isArray(body.entryIds)) {
    updates.entryIds = JSON.stringify(body.entryIds);
  }

  await db
    .update(playbookBundles)
    .set(updates)
    .where(eq(playbookBundles.id, params.id));

  return NextResponse.json({ success: true });
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bundle = await db.query.playbookBundles.findFirst({
    where: eq(playbookBundles.id, params.id),
  });

  if (!bundle) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await db.delete(playbookBundles).where(eq(playbookBundles.id, params.id));

  return NextResponse.json({ success: true });
}
