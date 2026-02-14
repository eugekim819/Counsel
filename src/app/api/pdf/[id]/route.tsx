import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { documents, auditLog } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { renderToBuffer } from "@react-pdf/renderer";
import { createId } from "@paralleldrive/cuid2";
import { NDAPdfDocument } from "@/components/pdf/nda-pdf-template";
import { NDAFormValues } from "@/lib/templates/types";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const doc = await db.query.documents.findFirst({
    where: eq(documents.id, params.id),
  });

  if (!doc) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const values: NDAFormValues = {
    disclosingPartyName: doc.disclosingPartyName,
    disclosingPartyAddress: doc.disclosingPartyAddress || "",
    disclosingPartySignatory: doc.disclosingPartySignatory || "",
    disclosingPartyTitle: doc.disclosingPartyTitle || "",
    counterpartyName: doc.counterpartyName,
    counterpartyAddress: doc.counterpartyAddress || "",
    counterpartySignatory: doc.counterpartySignatory || "",
    counterpartyTitle: doc.counterpartyTitle || "",
    effectiveDate: doc.effectiveDate,
    confidentialityPeriod: doc.confidentialityPeriod,
    governingLawState: doc.governingLawState,
    purpose: doc.purpose || "",
  };

  try {
    const pdfBuffer = await renderToBuffer(
      <NDAPdfDocument values={values} />
    );

    // Log the download
    await db.insert(auditLog).values({
      id: createId(),
      documentId: doc.id,
      userId: session.user?.id as string,
      action: "downloaded",
      createdAt: new Date(),
    });

    const filename = `NDA-${doc.counterpartyName.replace(/\s+/g, "_")}-${doc.effectiveDate}.pdf`;

    return new Response(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("PDF generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF" },
      { status: 500 }
    );
  }
}
