import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getProvider } from "@/lib/ai/providers";
import { buildPlaybookGenerationPrompt } from "@/lib/ai/prompts";

export const maxDuration = 60;

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { contractType, perspective, provider: providerName, customNotes } = body;

    if (!contractType || !perspective) {
      return NextResponse.json(
        { error: "Contract type and perspective are required" },
        { status: 400 }
      );
    }

    if (!["buyer", "seller", "neutral"].includes(perspective)) {
      return NextResponse.json(
        { error: "Perspective must be buyer, seller, or neutral" },
        { status: 400 }
      );
    }

    // Build prompt and call AI
    const systemPrompt = buildPlaybookGenerationPrompt(contractType, perspective, customNotes);
    const aiProvider = getProvider(providerName || "gemini");
    const userContent = `Generate a complete negotiation playbook for: ${contractType} (${perspective} perspective). Return valid JSON with an "entries" array.`;

    console.log(`[generate] Calling ${aiProvider.name} for ${contractType} (${perspective})...`);
    const rawResult = await aiProvider.generate(systemPrompt, userContent);
    console.log(`[generate] Got response, length: ${rawResult.length}`);

    // Parse the result — handle potential markdown code fences
    let jsonString = rawResult.trim();
    if (jsonString.startsWith("```")) {
      jsonString = jsonString.replace(/^```(?:json)?\s*\n?/, "").replace(/\n?```\s*$/, "");
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch {
      console.error("[generate] JSON parse failed. Raw response (first 500 chars):", rawResult.slice(0, 500));
      return NextResponse.json(
        { error: "Failed to parse AI response. Please try again." },
        { status: 500 }
      );
    }

    // Validate entries array
    if (!parsed.entries || !Array.isArray(parsed.entries) || parsed.entries.length === 0) {
      console.error("[generate] No entries array in parsed response. Keys:", Object.keys(parsed));
      return NextResponse.json(
        { error: "AI response did not contain valid entries. Please try again." },
        { status: 500 }
      );
    }

    console.log(`[generate] Success — ${parsed.entries.length} entries generated`);
    return NextResponse.json({ entries: parsed.entries });
  } catch (error) {
    console.error("Playbook generation error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to generate playbook: ${message}` },
      { status: 500 }
    );
  }
}
