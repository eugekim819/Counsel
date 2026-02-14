"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Upload,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  X,
  ChevronDown,
  ChevronRight,
  Package,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  uploading: { label: "Uploading", color: "bg-blue-100 text-blue-800", icon: Clock },
  analyzing: { label: "Analyzing...", color: "bg-yellow-100 text-yellow-800", icon: Loader2 },
  complete: { label: "Complete", color: "bg-green-100 text-green-800", icon: CheckCircle2 },
  error: { label: "Error", color: "bg-red-100 text-red-800", icon: AlertCircle },
};

const MODELS = [
  { id: "gemini", label: "Gemini Flash", description: "Fast & free", color: "bg-blue-500" },
  { id: "openai", label: "GPT-4o", description: "Most capable", color: "bg-green-600" },
] as const;

const RISK_COLORS: Record<string, string> = {
  critical: "bg-red-100 text-red-800",
  high: "bg-orange-100 text-orange-800",
  medium: "bg-yellow-100 text-yellow-800",
  low: "bg-green-100 text-green-800",
};

interface BundleEntry {
  id: string;
  clauseTitle: string;
  category: string;
  riskLevel: string;
}

interface Bundle {
  id: string;
  name: string;
  description: string | null;
  entryIds: string[];
  entryCount: number;
  entries: BundleEntry[];
  isDefault: boolean;
}

interface Review {
  id: string;
  fileName: string;
  fileSize: number | null;
  status: string;
  provider: string | null;
  bundleName: string | null;
  riskSummary: { critical: number; high: number; medium: number; low: number } | null;
  createdAt: string;
}

export default function ReviewPage() {
  const router = useRouter();
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState<string>("gemini");

  // Two-phase upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [selectedBundleId, setSelectedBundleId] = useState<string | null>(null);
  const [customInstructions, setCustomInstructions] = useState("");
  const [isLoadingBundles, setIsLoadingBundles] = useState(false);
  const [showEntries, setShowEntries] = useState(false);

  useEffect(() => {
    fetchReviews();
  }, []);

  async function fetchReviews() {
    try {
      const res = await fetch("/api/review");
      if (res.ok) {
        const data = await res.json();
        setReviews(data);
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function fetchBundles() {
    setIsLoadingBundles(true);
    try {
      const res = await fetch("/api/bundles");
      if (res.ok) {
        const data = await res.json();
        setBundles(data);
        // Auto-select first default bundle
        const firstDefault = data.find((b: Bundle) => b.isDefault);
        if (firstDefault) {
          setSelectedBundleId(firstDefault.id);
        } else if (data.length > 0) {
          setSelectedBundleId(data[0].id);
        }
      }
    } finally {
      setIsLoadingBundles(false);
    }
  }

  function handleFileSelected(file: File) {
    const name = file.name.toLowerCase();
    if (!name.endsWith(".pdf") && !name.endsWith(".doc") && !name.endsWith(".docx")) {
      setError("Please upload a PDF, DOC, or DOCX file");
      return;
    }
    setError(null);
    setSelectedFile(file);
    fetchBundles();
  }

  const selectedBundle = bundles.find((b) => b.id === selectedBundleId) || null;

  async function handleStartReview() {
    if (!selectedFile || !selectedBundle) return;

    setIsUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("provider", selectedModel);
      formData.append("selectedEntryIds", JSON.stringify(selectedBundle.entryIds));
      formData.append("bundleId", selectedBundle.id);
      if (customInstructions.trim()) {
        formData.append("customInstructions", customInstructions.trim());
      }

      const res = await fetch("/api/review", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Upload failed");
      }

      const data = await res.json();
      router.push(`/review/${data.id}`);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.message);
      setIsUploading(false);
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelected(file);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  function formatFileSize(bytes: number | null) {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  // Group entries by category for the read-only list
  const entryCategories = selectedBundle
    ? Array.from(new Set(selectedBundle.entries.map((e) => e.category)))
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Review Contract</h1>
        <p className="text-sm text-muted-foreground">
          Upload a contract and select a review bundle
        </p>
      </div>

      {/* Upload Area (only when no file selected) */}
      {!selectedFile && (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-16 transition-colors ${
            isDragging
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 hover:border-gray-400"
          } cursor-pointer`}
          onClick={() => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = ".pdf,.doc,.docx";
            input.onchange = (e) => {
              const file = (e.target as HTMLInputElement).files?.[0];
              if (file) handleFileSelected(file);
            };
            input.click();
          }}
        >
          <Upload className="h-12 w-12 text-muted-foreground/50" />
          <p className="mt-4 text-sm font-medium">
            Drop a PDF or Word doc here, or click to browse
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Supports MSAs, DPAs, SOWs, NDAs, and other commercial agreements
          </p>
        </div>
      )}

      {/* Configuration Panel (shown after file is selected) */}
      {selectedFile && (
        <div className="space-y-6">
          {/* Selected File */}
          <div className="flex items-center gap-3 rounded-lg border bg-gray-50 px-4 py-3">
            <FileText className="h-6 w-6 text-blue-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{selectedFile.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
            <button
              onClick={() => {
                setSelectedFile(null);
                setCustomInstructions("");
                setSelectedBundleId(null);
                setShowEntries(false);
              }}
              className="rounded-full p-1 hover:bg-gray-200 transition-colors"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>

          {/* Model Picker */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
              AI Model
            </p>
            <div className="flex gap-3">
              {MODELS.map((model) => (
                <button
                  key={model.id}
                  onClick={() => setSelectedModel(model.id)}
                  className={`flex items-center gap-2.5 rounded-lg border-2 px-4 py-2.5 text-left transition-all ${
                    selectedModel === model.id
                      ? "border-blue-500 bg-blue-50 shadow-sm"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${model.color}`} />
                  <div>
                    <p className="text-sm font-medium">{model.label}</p>
                    <p className="text-xs text-muted-foreground">{model.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Bundle Picker */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
              Review Bundle
            </p>

            {isLoadingBundles ? (
              <div className="flex items-center justify-center py-8 border rounded-lg">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                <span className="ml-2 text-sm text-muted-foreground">Loading bundles...</span>
              </div>
            ) : (
              <div className="space-y-2">
                {bundles.map((bundle) => (
                  <button
                    key={bundle.id}
                    onClick={() => {
                      setSelectedBundleId(bundle.id);
                      setShowEntries(false);
                    }}
                    className={`w-full flex items-start gap-3 rounded-lg border-2 px-4 py-3 text-left transition-all ${
                      selectedBundleId === bundle.id
                        ? "border-blue-500 bg-blue-50 shadow-sm"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <Package className={`h-5 w-5 mt-0.5 shrink-0 ${
                      selectedBundleId === bundle.id ? "text-blue-600" : "text-muted-foreground"
                    }`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold">{bundle.name}</p>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          bundle.isDefault
                            ? "bg-slate-100 text-slate-600"
                            : "bg-purple-100 text-purple-700"
                        }`}>
                          {bundle.isDefault ? "Default" : "Custom"}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-700 px-2 py-0.5 text-[10px] font-medium">
                          {bundle.entryCount} {bundle.entryCount === 1 ? "clause" : "clauses"}
                        </span>
                      </div>
                      {bundle.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{bundle.description}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Read-only entry list for selected bundle */}
          {selectedBundle && selectedBundle.entries.length > 0 && (
            <div>
              <button
                onClick={() => setShowEntries(!showEntries)}
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors"
              >
                {showEntries ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
                {selectedBundle.entries.length} clauses across {entryCategories.length} categories
              </button>

              {showEntries && (
                <div className="mt-2 border rounded-lg divide-y">
                  {entryCategories.map((category) => {
                    const entriesInCat = selectedBundle.entries.filter((e) => e.category === category);
                    return (
                      <div key={category}>
                        <div className="px-4 py-2 bg-gray-50">
                          <span className="text-xs font-semibold">{category}</span>
                          <span className="text-xs text-muted-foreground ml-1.5">({entriesInCat.length})</span>
                        </div>
                        <div className="divide-y divide-gray-100">
                          {entriesInCat.map((entry) => (
                            <div key={entry.id} className="flex items-center gap-3 px-4 py-2 pl-8">
                              <span className="text-sm flex-1">{entry.clauseTitle}</span>
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                RISK_COLORS[entry.riskLevel] || RISK_COLORS.medium
                              }`}>
                                {entry.riskLevel}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Custom Instructions */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
              Custom Instructions (optional)
            </p>
            <textarea
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder={"Add context specific to this contract, e.g.:\n\n\u2022 This is a renewal \u2014 focus on pricing changes and auto-renewal terms\n\u2022 Counter-party is a Fortune 500, push harder on liability caps\n\u2022 We need HIPAA compliance \u2014 flag any gaps in data protection\n\u2022 Budget is $50K/year, flag anything that could increase costs"}
              rows={4}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder:text-muted-foreground/60 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none resize-y"
            />
          </div>

          {/* Start Review Button */}
          <button
            onClick={handleStartReview}
            disabled={isUploading || !selectedBundleId}
            className={`w-full rounded-lg px-4 py-3 text-sm font-semibold text-white transition-all ${
              isUploading || !selectedBundleId
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 shadow-sm hover:shadow-md"
            }`}
          >
            {isUploading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading and analyzing...
              </span>
            ) : selectedBundle ? (
              `Start Review with ${selectedBundle.name}`
            ) : (
              "Select a bundle to start"
            )}
          </button>
        </div>
      )}

      {/* Model Picker (only shown when no file selected) */}
      {!selectedFile && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
            AI Model
          </p>
          <div className="flex gap-3">
            {MODELS.map((model) => (
              <button
                key={model.id}
                onClick={() => setSelectedModel(model.id)}
                className={`flex items-center gap-2.5 rounded-lg border-2 px-4 py-2.5 text-left transition-all ${
                  selectedModel === model.id
                    ? "border-blue-500 bg-blue-50 shadow-sm"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${model.color}`} />
                <div>
                  <p className="text-sm font-medium">{model.label}</p>
                  <p className="text-xs text-muted-foreground">{model.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Past Reviews */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Past Reviews</h2>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
            <FileText className="h-10 w-10 text-muted-foreground/50" />
            <p className="mt-3 text-sm text-muted-foreground">
              No reviews yet. Upload a contract to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => {
              const statusConfig = STATUS_CONFIG[review.status] || STATUS_CONFIG.error;
              const risk = review.riskSummary;
              return (
                <Link key={review.id} href={`/review/${review.id}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="flex items-center gap-4 py-4">
                      <FileText className="h-8 w-8 text-blue-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{review.fileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(review.fileSize)}
                          {review.createdAt &&
                            ` \u00B7 ${new Date(review.createdAt).toLocaleDateString()}`}
                          {review.provider && ` \u00B7 ${review.provider === "openai" ? "GPT-4o" : review.provider === "gemini" ? "Gemini" : review.provider}`}
                          {review.bundleName && ` \u00B7 ${review.bundleName}`}
                        </p>
                      </div>
                      {risk && review.status === "complete" && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          {risk.critical > 0 && (
                            <span className="inline-flex items-center rounded-full bg-red-100 text-red-800 px-2 py-0.5 text-xs font-medium">
                              {risk.critical} critical
                            </span>
                          )}
                          {risk.high > 0 && (
                            <span className="inline-flex items-center rounded-full bg-orange-100 text-orange-800 px-2 py-0.5 text-xs font-medium">
                              {risk.high} high
                            </span>
                          )}
                          {(risk.medium > 0 || risk.low > 0) && (
                            <span className="inline-flex items-center rounded-full bg-yellow-100 text-yellow-800 px-2 py-0.5 text-xs font-medium">
                              +{risk.medium + risk.low} more
                            </span>
                          )}
                        </div>
                      )}
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium shrink-0 ${statusConfig.color}`}
                      >
                        {review.status === "analyzing" && (
                          <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                        )}
                        {statusConfig.label}
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
