"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Sparkles,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const RISK_LEVELS = ["low", "medium", "high", "critical"] as const;

const RISK_COLORS: Record<string, string> = {
  low: "bg-green-100 text-green-800 border-green-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  critical: "bg-red-100 text-red-800 border-red-200",
};

const SUGGESTED_CONTRACT_TYPES = [
  "NDA / Non-Disclosure Agreement",
  "MSA / Master Service Agreement",
  "SaaS Subscription Agreement",
  "Employment Agreement",
  "Independent Contractor Agreement",
  "Data Processing Agreement (DPA)",
  "Software License Agreement",
  "Statement of Work (SOW)",
  "Professional Services Agreement",
  "Partnership Agreement",
  "Consulting Agreement",
  "Reseller Agreement",
];

const SUGGESTED_CATEGORIES = [
  "Confidentiality",
  "Data Protection",
  "Indemnification",
  "Intellectual Property",
  "Liability",
  "Non-Compete",
  "Non-Solicitation",
  "Payment Terms",
  "SLA",
  "Termination",
  "Warranty",
  "Scope of Work",
  "Representations",
  "Insurance",
  "Governing Law",
  "Assignment",
  "Force Majeure",
];

interface GeneratedEntry {
  tempId: string;
  category: string;
  clauseTitle: string;
  contractType: string;
  riskLevel: string;
  marketPosition: string;
  preferredPosition: string;
  fallbackPosition: string;
  redLine: string;
  rationale: string;
  vendorPushback: string;
  counterArguments: string;
  notes: string;
  tags: string;
}

type Phase = "input" | "review";

export default function GenerateBundlePageWrapper() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted-foreground/30 border-t-muted-foreground" />
        <p className="mt-4 text-sm text-muted-foreground">Loading...</p>
      </div>
    }>
      <GenerateBundlePage />
    </Suspense>
  );
}

function GenerateBundlePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillType = searchParams?.get("type") || "";

  // Phase control
  const [phase, setPhase] = useState<Phase>("input");

  // Input phase state
  const [contractType, setContractType] = useState(prefillType);
  const [perspective, setPerspective] = useState<"buyer" | "seller" | "neutral">("buyer");
  const [selectedModel, setSelectedModel] = useState<string>("gemini");
  const [customNotes, setCustomNotes] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Review phase state
  const [generatedEntries, setGeneratedEntries] = useState<GeneratedEntry[]>([]);
  const [bundleName, setBundleName] = useState("");
  const [bundleDescription, setBundleDescription] = useState("");
  const [expandedEntries, setExpandedEntries] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);

  // --- Input Phase Handlers ---

  async function handleGenerate() {
    if (!contractType.trim()) {
      setError("Please enter a contract type");
      return;
    }
    setIsGenerating(true);
    setError(null);

    try {
      const res = await fetch("/api/bundles/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractType: contractType.trim(),
          perspective,
          provider: selectedModel,
          customNotes: customNotes.trim() || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Generation failed");
      }

      const data = await res.json();

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const entries: GeneratedEntry[] = data.entries.map((entry: any) => ({
        tempId: crypto.randomUUID(),
        category: entry.category || "",
        clauseTitle: entry.clauseTitle || "",
        contractType: entry.contractType || contractType.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""),
        riskLevel: entry.riskLevel || "medium",
        marketPosition: entry.marketPosition || "",
        preferredPosition: entry.preferredPosition || "",
        fallbackPosition: entry.fallbackPosition || "",
        redLine: entry.redLine || "",
        rationale: entry.rationale || "",
        vendorPushback: entry.vendorPushback || "",
        counterArguments: entry.counterArguments || "",
        notes: entry.notes || "",
        tags: entry.tags || "",
      }));

      setGeneratedEntries(entries);
      setBundleName(contractType.trim());
      setBundleDescription(`Playbook for ${contractType.trim()} agreements (${perspective} perspective)`);
      // Expand first 3 entries by default
      setExpandedEntries(new Set(entries.slice(0, 3).map((e) => e.tempId)));
      setPhase("review");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Generation failed";
      setError(message);
    } finally {
      setIsGenerating(false);
    }
  }

  // --- Review Phase Handlers ---

  function updateEntry(tempId: string, field: keyof GeneratedEntry, value: string) {
    setGeneratedEntries((prev) =>
      prev.map((entry) =>
        entry.tempId === tempId ? { ...entry, [field]: value } : entry
      )
    );
  }

  function deleteEntry(tempId: string) {
    setGeneratedEntries((prev) => prev.filter((entry) => entry.tempId !== tempId));
    setExpandedEntries((prev) => {
      const next = new Set(prev);
      next.delete(tempId);
      return next;
    });
  }

  function toggleExpand(tempId: string) {
    setExpandedEntries((prev) => {
      const next = new Set(prev);
      if (next.has(tempId)) next.delete(tempId);
      else next.add(tempId);
      return next;
    });
  }

  function expandAll() {
    setExpandedEntries(new Set(generatedEntries.map((e) => e.tempId)));
  }

  function collapseAll() {
    setExpandedEntries(new Set());
  }

  async function handleSave() {
    if (generatedEntries.length === 0) {
      setError("No entries to save");
      return;
    }
    if (!bundleName.trim()) {
      setError("Please provide a bundle name");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      // Step 1: Bulk create all playbook entries
      const bulkRes = await fetch("/api/playbook/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entries: generatedEntries.map((entry) => ({
            category: entry.category.trim(),
            clauseTitle: entry.clauseTitle.trim(),
            contractType: entry.contractType.trim(),
            riskLevel: entry.riskLevel,
            marketPosition: entry.marketPosition.trim(),
            preferredPosition: entry.preferredPosition.trim(),
            fallbackPosition: entry.fallbackPosition.trim() || null,
            redLine: entry.redLine.trim() || null,
            rationale: entry.rationale.trim() || null,
            vendorPushback: entry.vendorPushback.trim() || null,
            counterArguments: entry.counterArguments.trim() || null,
            notes: entry.notes.trim() || null,
            tags: entry.tags.trim() || null,
          })),
        }),
      });

      if (!bulkRes.ok) {
        const data = await bulkRes.json();
        throw new Error(data.error || "Failed to save playbook entries");
      }

      const { ids: entryIds } = await bulkRes.json();

      // Step 2: Create the bundle
      const bundleRes = await fetch("/api/bundles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bundleName.trim(),
          description: bundleDescription.trim() || null,
          entryIds,
        }),
      });

      if (!bundleRes.ok) {
        throw new Error("Failed to create bundle");
      }

      router.push("/bundles");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Save failed";
      setError(message);
      setIsSaving(false);
    }
  }

  // ==========================================
  // RENDER: Input Phase
  // ==========================================
  if (phase === "input") {
    return (
      <div className="space-y-6 max-w-3xl">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/bundles">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Generate Playbook Bundle</h1>
            <p className="text-sm text-muted-foreground">
              Use AI to generate a complete set of playbook entries for any contract type
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* Contract Type */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Contract Type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="contractType">
                What type of agreement is this playbook for?
              </Label>
              <input
                id="contractType"
                list="contract-type-suggestions"
                value={contractType}
                onChange={(e) => setContractType(e.target.value)}
                placeholder="e.g., NDA / Non-Disclosure Agreement"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
              <datalist id="contract-type-suggestions">
                {SUGGESTED_CONTRACT_TYPES.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
          </CardContent>
        </Card>

        {/* Perspective */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Perspective</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Which side of the deal are you on?
            </p>
            <div className="grid grid-cols-3 gap-3">
              {([
                { value: "buyer", label: "Buyer", desc: "Customer / purchasing party" },
                { value: "seller", label: "Seller", desc: "Vendor / service provider" },
                { value: "neutral", label: "Neutral", desc: "Balanced for both sides" },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPerspective(opt.value)}
                  className={`rounded-lg border-2 p-4 text-left transition-colors ${
                    perspective === opt.value
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <p className="font-semibold text-sm">{opt.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{opt.desc}</p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Model Picker */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">AI Model</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedModel("gemini")}
                className={`rounded-lg border-2 p-4 text-left transition-colors ${
                  selectedModel === "gemini"
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <p className="font-semibold text-sm">Gemini Flash</p>
                <p className="text-xs text-muted-foreground mt-1">Fast & cost-effective</p>
              </button>
              <button
                type="button"
                onClick={() => setSelectedModel("openai")}
                className={`rounded-lg border-2 p-4 text-left transition-colors ${
                  selectedModel === "openai"
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <p className="font-semibold text-sm">GPT-4o</p>
                <p className="text-xs text-muted-foreground mt-1">Highest quality</p>
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Custom Notes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Custom Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="customNotes">
                Any specific instructions or context for the AI?
              </Label>
              <Textarea
                id="customNotes"
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                rows={3}
                placeholder="e.g., We're a Series B SaaS startup. Focus on IP protection. Our risk tolerance is moderate. We typically deal with enterprise vendors."
              />
              <p className="text-xs text-muted-foreground">
                Optional — helps the AI tailor positions to your specific situation
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={isGenerating || !contractType.trim()}
          className="w-full"
          size="lg"
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Generating playbook...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-5 w-5" />
              Generate Playbook
            </>
          )}
        </Button>
      </div>
    );
  }

  // ==========================================
  // RENDER: Review & Edit Phase
  // ==========================================
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => setPhase("input")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Review Generated Entries</h1>
          <p className="text-sm text-muted-foreground">
            {generatedEntries.length} entries generated for {contractType} &middot; Edit anything below before saving
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={expandAll}>
            Expand All
          </Button>
          <Button variant="ghost" size="sm" onClick={collapseAll}>
            Collapse All
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Bundle Name & Description */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bundle Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bundleName">
              Bundle Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="bundleName"
              value={bundleName}
              onChange={(e) => setBundleName(e.target.value)}
              placeholder="e.g., NDA / Non-Disclosure Agreement"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bundleDescription">Description</Label>
            <Textarea
              id="bundleDescription"
              value={bundleDescription}
              onChange={(e) => setBundleDescription(e.target.value)}
              rows={2}
              placeholder="Brief description of this bundle"
            />
          </div>
        </CardContent>
      </Card>

      {/* Risk Summary */}
      <div className="grid grid-cols-4 gap-3">
        {(["critical", "high", "medium", "low"] as const).map((level) => {
          const count = generatedEntries.filter((e) => e.riskLevel === level).length;
          const colors: Record<string, string> = {
            critical: "border-red-200 text-red-600",
            high: "border-orange-200 text-orange-600",
            medium: "border-yellow-200 text-yellow-600",
            low: "border-green-200 text-green-600",
          };
          return (
            <Card key={level} className={colors[level]}>
              <CardContent className="py-3 text-center">
                <p className="text-2xl font-bold">{count}</p>
                <p className="text-xs text-muted-foreground capitalize">{level}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Separator />

      {/* Entry Cards */}
      <div className="space-y-4">
        {generatedEntries.map((entry, index) => {
          const isExpanded = expandedEntries.has(entry.tempId);
          return (
            <Card
              key={entry.tempId}
              className={`border-l-4 ${
                entry.riskLevel === "critical" ? "border-l-red-500" :
                entry.riskLevel === "high" ? "border-l-orange-500" :
                entry.riskLevel === "medium" ? "border-l-yellow-500" :
                "border-l-green-500"
              }`}
            >
              <CardContent className="pt-4 pb-3">
                {/* Collapsed header */}
                <div
                  className="flex items-center gap-3 cursor-pointer"
                  onClick={() => toggleExpand(entry.tempId)}
                >
                  <span className="text-sm font-medium text-muted-foreground w-6">
                    {index + 1}.
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm">{entry.clauseTitle || "Untitled"}</span>
                      <Badge variant="secondary" className="text-[10px]">
                        {entry.category || "Uncategorized"}
                      </Badge>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          RISK_COLORS[entry.riskLevel] || ""
                        }`}
                      >
                        {entry.riskLevel}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteEntry(entry.tempId);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="shrink-0">
                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </div>

                {/* Expanded form */}
                {isExpanded && (
                  <div className="mt-4 space-y-4">
                    <Separator />

                    {/* Row: Title, Category, Risk */}
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Clause Title</Label>
                        <Input
                          value={entry.clauseTitle}
                          onChange={(e) => updateEntry(entry.tempId, "clauseTitle", e.target.value)}
                          placeholder="Clause title"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Category</Label>
                        <input
                          list={`cat-${entry.tempId}`}
                          value={entry.category}
                          onChange={(e) => updateEntry(entry.tempId, "category", e.target.value)}
                          placeholder="Category"
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        />
                        <datalist id={`cat-${entry.tempId}`}>
                          {SUGGESTED_CATEGORIES.map((c) => (
                            <option key={c} value={c} />
                          ))}
                        </datalist>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Risk Level</Label>
                        <select
                          value={entry.riskLevel}
                          onChange={(e) => updateEntry(entry.tempId, "riskLevel", e.target.value)}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          {RISK_LEVELS.map((level) => (
                            <option key={level} value={level}>
                              {level.charAt(0).toUpperCase() + level.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Positions */}
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">
                          Market Position <span className="text-red-500">*</span>
                        </Label>
                        <Textarea
                          value={entry.marketPosition}
                          onChange={(e) => updateEntry(entry.tempId, "marketPosition", e.target.value)}
                          rows={3}
                          placeholder="What is standard in the market?"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">
                          Preferred Position <span className="text-red-500">*</span>
                        </Label>
                        <Textarea
                          value={entry.preferredPosition}
                          onChange={(e) => updateEntry(entry.tempId, "preferredPosition", e.target.value)}
                          rows={3}
                          placeholder="Our ideal position"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Fallback Position</Label>
                        <Textarea
                          value={entry.fallbackPosition}
                          onChange={(e) => updateEntry(entry.tempId, "fallbackPosition", e.target.value)}
                          rows={3}
                          placeholder="Acceptable compromise"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Red Line</Label>
                        <Textarea
                          value={entry.redLine}
                          onChange={(e) => updateEntry(entry.tempId, "redLine", e.target.value)}
                          rows={3}
                          placeholder="Walk-away position"
                        />
                      </div>
                    </div>

                    {/* Intelligence */}
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Rationale</Label>
                        <Textarea
                          value={entry.rationale}
                          onChange={(e) => updateEntry(entry.tempId, "rationale", e.target.value)}
                          rows={3}
                          placeholder="Why this position matters"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Vendor Pushback</Label>
                        <Textarea
                          value={entry.vendorPushback}
                          onChange={(e) => updateEntry(entry.tempId, "vendorPushback", e.target.value)}
                          rows={3}
                          placeholder="Typical counterparty objections"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Counter-Arguments</Label>
                        <Textarea
                          value={entry.counterArguments}
                          onChange={(e) => updateEntry(entry.tempId, "counterArguments", e.target.value)}
                          rows={3}
                          placeholder="How to respond"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Notes</Label>
                        <Textarea
                          value={entry.notes}
                          onChange={(e) => updateEntry(entry.tempId, "notes", e.target.value)}
                          rows={3}
                          placeholder="Additional context"
                        />
                      </div>
                    </div>

                    {/* Tags */}
                    <div className="space-y-1">
                      <Label className="text-xs">Tags</Label>
                      <Input
                        value={entry.tags}
                        onChange={(e) => updateEntry(entry.tempId, "tags", e.target.value)}
                        placeholder="Comma-separated tags, e.g., liability, cap, indemnity"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Save Bar */}
      <div className="sticky bottom-0 bg-white border-t py-4 -mx-6 px-6 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {generatedEntries.length} {generatedEntries.length === 1 ? "entry" : "entries"} will be saved to your playbook
        </p>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setPhase("input")}>
            Start Over
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving || generatedEntries.length === 0 || !bundleName.trim()}
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                Save Bundle ({generatedEntries.length} entries)
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
