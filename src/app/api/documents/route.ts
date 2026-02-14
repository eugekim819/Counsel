import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { documents, auditLog } from "@/lib/db/schema";
import { createId } from "@paralleldrive/cuid2";
import { desc } from "drizzle-orm";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const docs = await db.select().from(documents).orderBy(desc(documents.createdAt));
  return NextResponse.json(docs);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const id = createId();
  const userId = session.user?.id as string;

  await db.insert(documents).values({
    id,
    templateType: "mutual_nda",
    status: "draft",
    disclosingPartyName: body.disclosingPartyName || "Zora Labs, Inc.",
    disclosingPartyAddress: body.disclosingPartyAddress || null,
    disclosingPartySignatory: body.disclosingPartySignatory || null,
    disclosingPartyTitle: body.disclosingPartyTitle || null,
    counterpartyName: body.counterpartyName,
    counterpartyAddress: body.counterpartyAddress || null,
    counterpartySignatory: body.counterpartySignatory || null,
    counterpartyTitle: body.counterpartyTitle || null,
    effectiveDate: body.effectiveDate,
    confidentialityPeriod: body.confidentialityPeriod || 24,
    governingLawState: body.governingLawState || "Delaware",
    purpose: body.purpose || null,
    createdById: userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await db.insert(auditLog).values({
    id: createId(),
    documentId: id,
    userId: userId,
    action: "created",
    details: JSON.stringify({ counterpartyName: body.counterpartyName }),
    createdAt: new Date(),
  });

  return NextResponse.json({ id }, { status: 201 });
}
