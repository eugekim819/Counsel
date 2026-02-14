import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { contractReviews, playbookBundles } from "@/lib/db/schema";
import { createId } from "@paralleldrive/cuid2";
import { desc } from "drizzle-orm";
import { analyzeContract } from "@/lib/ai/analyze-contract";
import mammoth from "mammoth";

export const dynamic = "force-dynamic";

const SUPPORTED_EXTENSIONS = [".pdf", ".doc", ".docx"];

function getFileExtension(name: string): string {
  return name.toLowerCase().slice(name.lastIndexOf("."));
}

async function extractText(buffer: Buffer, extension: string): Promise<string> {
  if (extension === ".pdf") {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfModule = await import("pdf-parse") as any;
    const pdfParse = pdfModule.default || pdfModule;
    const pdfData = await pdfParse(buffer);
    return pdfData.text;
  }

  if (extension === ".docx" || extension === ".doc") {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  throw new Error("Unsupported file type");
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const ext = getFileExtension(file.name);
    if (!SUPPORTED_EXTENSIONS.includes(ext)) {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload a PDF, DOC, or DOCX file." },
        { status: 400 }
      );
    }

    // Extract text from file
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contractText = await extractText(buffer, ext);

    if (!contractText || contractText.trim().length < 100) {
      return NextResponse.json(
        { error: "Could not extract sufficient text from the file. It may be scanned/image-based or empty." },
        { status: 400 }
      );
    }

    // Get provider selection and review context from form data
    const provider = (formData.get("provider") as string) || "gemini";
    const selectedEntryIdsRaw = formData.get("selectedEntryIds") as string | null;
    const customInstructions = (formData.get("customInstructions") as string) || null;
    const bundleId = (formData.get("bundleId") as string) || null;

    // Parse selected entry IDs (JSON array string)
    let selectedEntryIds: string[] | null = null;
    if (selectedEntryIdsRaw) {
      try {
        selectedEntryIds = JSON.parse(selectedEntryIdsRaw);
      } catch {
        // ignore parse errors, will use all entries
      }
    }

    // Create review record
    const id = createId();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userId = (session.user as any).id as string;

    await db.insert(contractReviews).values({
      id,
      fileName: file.name,
      fileSize: file.size,
      contractText,
      status: "analyzing",
      selectedPlaybookEntryIds: selectedEntryIds ? JSON.stringify(selectedEntryIds) : null,
      customInstructions,
      bundleId,
      createdById: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Start analysis (don't await — let it run in background)
    analyzeContract(id, provider, selectedEntryIds, customInstructions).catch((err) => {
      console.error("Analysis failed for review", id, err);
    });

    return NextResponse.json({ id, status: "analyzing" }, { status: 201 });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to process the uploaded file" },
      { status: 500 }
    );
  }
}

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const reviews = await db
    .select({
      id: contractReviews.id,
      fileName: contractReviews.fileName,
      fileSize: contractReviews.fileSize,
      contractType: contractReviews.contractType,
      provider: contractReviews.provider,
      status: contractReviews.status,
      riskSummary: contractReviews.riskSummary,
      errorMessage: contractReviews.errorMessage,
      bundleId: contractReviews.bundleId,
      createdAt: contractReviews.createdAt,
    })
    .from(contractReviews)
    .orderBy(desc(contractReviews.createdAt));

  // Build bundle name lookup map
  const allBundles = await db
    .select({ id: playbookBundles.id, name: playbookBundles.name })
    .from(playbookBundles);
  const bundleMap = new Map(allBundles.map((b) => [b.id, b.name]));

  const enriched = reviews.map((r) => ({
    ...r,
    bundleName: r.bundleId ? bundleMap.get(r.bundleId) || null : null,
  }));

  return NextResponse.json(enriched);
}
