"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, AlertTriangle, CheckCircle2, Shield, FileText, ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const RISK_COLORS: Record<string, string> = {
  critical: "bg-red-100 text-red-800 border-red-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  low: "bg-green-100 text-green-800 border-green-200",
};

const PRIORITY_COLORS: Record<string, string> = {
  "must-have": "bg-red-600 text-white",
  "nice-to-have": "bg-blue-600 text-white",
  "watchpoint": "bg-gray-600 text-white",
};

interface Issue {
  clauseTitle: string;
  riskLevel: string;
  section: string;
  vendorLanguage: string;
  issue: string;
  marketPosition: string;
  recommendedRedline: string;
  deletedText?: string;
  insertedText?: string;
  rationale: string;
  playbookCategory: string;
  fallbackPosition: string;
  priority: string;
}

interface MissingClause {
  clauseTitle: string;
  riskLevel: string;
  recommendation: string;
  rationale: string;
}

interface Analysis {
  contractSummary: {
    parties: string;
    contractType: string;
    effectiveDate: string;
    termLength: string;
    overallRisk: string;
  };
  riskSummary: { critical: number; high: number; medium: number; low: number };
  issues: Issue[];
  missingClauses: MissingClause[];
  positiveFindings: string[];
}

interface ReviewData {
  id: string;
  fileName: string;
  fileSize: number | null;
  status: string;
  provider: string | null;
  analysisResult: Analysis | null;
  riskSummary: { critical: number; high: number; medium: number; low: number } | null;
  errorMessage: string | null;
  selectedPlaybookEntryIds: string | null;
  customInstructions: string | null;
  bundleName: string | null;
  createdAt: string;
}

const MODEL_LABELS: Record<string, string> = {
  gemini: "Gemini Flash",
  openai: "GPT-4o",
  anthropic: "Claude",
};

// Word-level diff for redline rendering
type DiffPart = { type: "equal" | "delete" | "insert"; text: string };

function computeWordDiff(original: string, revised: string): DiffPart[] {
  // Normalize whitespace for comparison
  const norm = (s: string) => s.replace(/\s+/g, " ").trim();
  const origWords = norm(original).split(" ");
  const revWords = norm(revised).split(" ");

  // LCS-based diff (longest common subsequence)
  const m = origWords.length;
  const n = revWords.length;

  // Build LCS table
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (origWords[i - 1].toLowerCase() === revWords[j - 1].toLowerCase()) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack to build diff
  const parts: DiffPart[] = [];
  let i = m, j = n;
  const rawParts: DiffPart[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && origWords[i - 1].toLowerCase() === revWords[j - 1].toLowerCase()) {
      rawParts.unshift({ type: "equal", text: revWords[j - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      rawParts.unshift({ type: "insert", text: revWords[j - 1] });
      j--;
    } else {
      rawParts.unshift({ type: "delete", text: origWords[i - 1] });
      i--;
    }
  }

  // Merge consecutive same-type parts
  for (const part of rawParts) {
    if (parts.length > 0 && parts[parts.length - 1].type === part.type) {
      parts[parts.length - 1].text += " " + part.text;
    } else {
      parts.push({ ...part });
    }
  }

  return parts;
}

function RedlineDisplay({ vendorLanguage, recommendedRedline }: { vendorLanguage: string; recommendedRedline: string }) {
  const parts = computeWordDiff(vendorLanguage, recommendedRedline);
  const hasChanges = parts.some((p) => p.type !== "equal");

  if (!hasChanges) {
    return <p className="text-sm text-gray-600 italic">No changes — recommended language matches vendor language.</p>;
  }

  return (
    <p className="text-sm leading-relaxed">
      {parts.map((part, i) => {
        if (part.type === "delete") {
          return (
            <span key={i} className="bg-red-100 text-red-800 line-through decoration-red-400 decoration-2">
              {part.text}
            </span>
          );
        }
        if (part.type === "insert") {
          return (
            <span key={i} className="bg-green-100 text-green-800 underline decoration-green-400 decoration-2">
              {part.text}
            </span>
          );
        }
        return <span key={i}>{part.text} </span>;
      })}
    </p>
  );
}

function IssueCard({ issue, index }: { issue: Issue; index: number }) {
  const [expanded, setExpanded] = useState(index < 3); // First 3 auto-expanded

  return (
    <Card className={`border-l-4 ${
      issue.riskLevel === "critical" ? "border-l-red-500" :
      issue.riskLevel === "high" ? "border-l-orange-500" :
      issue.riskLevel === "medium" ? "border-l-yellow-500" :
      "border-l-green-500"
    }`}>
      <CardContent className="pt-4 pb-3">
        {/* Header — always visible */}
        <div
          className="flex items-start justify-between gap-3 cursor-pointer"
          onClick={() => setExpanded(!expanded)}
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-sm">{issue.clauseTitle}</h3>
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${RISK_COLORS[issue.riskLevel] || ""}`}>
                {issue.riskLevel}
              </span>
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${PRIORITY_COLORS[issue.priority] || PRIORITY_COLORS.watchpoint}`}>
                {issue.priority}
              </span>
              {issue.section && (
                <span className="text-xs text-muted-foreground">&sect; {issue.section}</span>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">{issue.issue}</p>
          </div>
          <Button variant="ghost" size="sm" className="shrink-0">
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>

        {/* Expanded details */}
        {expanded && (
          <div className="mt-4 space-y-4">
            <Separator />

            {/* Redline — inline diff comparing vendor language → recommended */}
            <div>
              <div className="flex items-center gap-3 mb-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Redline
                </p>
                <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className="inline-block w-3 h-0.5 bg-red-400 line-through" /> removed
                </span>
                <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className="inline-block w-3 h-0.5 bg-green-400" /> added
                </span>
              </div>
              <div className="rounded-md bg-white border border-gray-200 px-4 py-3">
                <RedlineDisplay
                  vendorLanguage={issue.vendorLanguage}
                  recommendedRedline={issue.recommendedRedline}
                />
              </div>
            </div>

            {/* Rationale */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                Rationale
              </p>
              <p className="text-sm">{issue.rationale}</p>
            </div>

            {/* Market Position */}
            {issue.marketPosition && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                  Market Position
                </p>
                <p className="text-sm text-muted-foreground">{issue.marketPosition}</p>
              </div>
            )}

            {/* Fallback */}
            {issue.fallbackPosition && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                  Fallback (Plan B)
                </p>
                <p className="text-sm text-muted-foreground">{issue.fallbackPosition}</p>
              </div>
            )}

            {/* Playbook Category */}
            {issue.playbookCategory && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Playbook:</span>
                <Badge variant="secondary" className="text-xs">{issue.playbookCategory}</Badge>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function ReviewDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [review, setReview] = useState<ReviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isReanalyzing, setIsReanalyzing] = useState(false);

  async function handleReanalyze(provider: string) {
    setIsReanalyzing(true);
    try {
      const res = await fetch(`/api/review/${id}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      if (res.ok) {
        // Reset to analyzing state so the polling picks it up
        setReview((prev) => prev ? { ...prev, status: "analyzing" } : prev);
      }
    } finally {
      setIsReanalyzing(false);
    }
  }

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    let stopped = false;

    async function fetchReview() {
      try {
        const res = await fetch(`/api/review/${id}`);
        if (res.ok) {
          const data = await res.json();
          setReview(data);
          setIsLoading(false);

          // Stop polling once complete or error
          if ((data.status === "complete" || data.status === "error") && !stopped) {
            stopped = true;
            if (interval) clearInterval(interval);
          }
        }
      } catch {
        setIsLoading(false);
      }
    }

    fetchReview();
    interval = setInterval(fetchReview, 3000);

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [id]);

  // Restart polling when status goes back to analyzing (re-analyze)
  useEffect(() => {
    if (review?.status !== "analyzing") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/review/${id}`);
        if (res.ok) {
          const data = await res.json();
          setReview(data);
          if (data.status === "complete" || data.status === "error") {
            clearInterval(interval);
          }
        }
      } catch { /* ignore */ }
    }, 3000);

    return () => clearInterval(interval);
  }, [id, review?.status]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        <p className="mt-4 text-sm text-muted-foreground">Loading review...</p>
      </div>
    );
  }

  if (!review) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertTriangle className="h-10 w-10 text-red-500" />
        <p className="mt-4 text-sm text-muted-foreground">Review not found</p>
      </div>
    );
  }

  // Analyzing state
  if (review.status === "analyzing") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/review">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{review.fileName}</h1>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
          <p className="mt-4 text-lg font-medium">Analyzing contract...</p>
          <p className="mt-2 text-sm text-muted-foreground max-w-md text-center">
            AI is reviewing every clause against your playbook. This typically takes 30-60 seconds.
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (review.status === "error") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/review">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{review.fileName}</h1>
          </div>
        </div>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="flex items-center gap-3 py-6">
            <AlertTriangle className="h-8 w-8 text-red-500 shrink-0" />
            <div>
              <p className="font-medium text-red-900">Analysis Failed</p>
              <p className="text-sm text-red-700 mt-1">{review.errorMessage || "An unknown error occurred"}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Complete — show results
  const analysis = review.analysisResult;
  if (!analysis) return null;

  const totalIssues = analysis.issues.length;
  const risk = analysis.riskSummary;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/review">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{review.fileName}</h1>
          <p className="text-sm text-muted-foreground">
            {analysis.contractSummary?.contractType || "Contract"} &middot; {totalIssues} issues found
            {review.provider && (
              <> &middot; Analyzed by <span className="font-medium">{MODEL_LABELS[review.provider] || review.provider}</span></>
            )}
            {review.bundleName ? (
              <> &middot; <span className="font-medium">{review.bundleName}</span> bundle</>
            ) : review.selectedPlaybookEntryIds && (
              <> &middot; {(() => { try { return JSON.parse(review.selectedPlaybookEntryIds).length; } catch { return 0; } })()} playbook entries</>
            )}
            {review.customInstructions && (
              <> &middot; <span className="text-blue-600">Custom instructions applied</span></>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {/* Re-analyze buttons */}
          {review.provider !== "openai" && (
            <Button
              variant="outline"
              size="sm"
              disabled={isReanalyzing}
              onClick={() => handleReanalyze("openai")}
            >
              {isReanalyzing ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : <RotateCcw className="mr-1.5 h-3 w-3" />}
              Re-analyze with GPT-4o
            </Button>
          )}
          {review.provider !== "gemini" && (
            <Button
              variant="outline"
              size="sm"
              disabled={isReanalyzing}
              onClick={() => handleReanalyze("gemini")}
            >
              {isReanalyzing ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : <RotateCcw className="mr-1.5 h-3 w-3" />}
              Re-analyze with Gemini
            </Button>
          )}
        </div>
      </div>

      {/* Contract Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Contract Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Parties</p>
            <p className="text-sm">{analysis.contractSummary?.parties || "\u2014"}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Type</p>
            <p className="text-sm">{analysis.contractSummary?.contractType || "\u2014"}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Term</p>
            <p className="text-sm">{analysis.contractSummary?.termLength || "\u2014"}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Overall Risk</p>
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${RISK_COLORS[analysis.contractSummary?.overallRisk || "medium"]}`}>
              {analysis.contractSummary?.overallRisk || "medium"}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Risk Summary Bar */}
      <div className="grid grid-cols-4 gap-3">
        <Card className="border-red-200">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-red-600">{risk.critical}</p>
            <p className="text-xs text-muted-foreground">Critical</p>
          </CardContent>
        </Card>
        <Card className="border-orange-200">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-orange-600">{risk.high}</p>
            <p className="text-xs text-muted-foreground">High</p>
          </CardContent>
        </Card>
        <Card className="border-yellow-200">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-yellow-600">{risk.medium}</p>
            <p className="text-xs text-muted-foreground">Medium</p>
          </CardContent>
        </Card>
        <Card className="border-green-200">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-green-600">{risk.low}</p>
            <p className="text-xs text-muted-foreground">Low</p>
          </CardContent>
        </Card>
      </div>

      {/* Issues */}
      {analysis.issues.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Issues ({analysis.issues.length})
          </h2>
          <div className="space-y-3">
            {analysis.issues.map((issue, i) => (
              <IssueCard key={i} issue={issue} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* Missing Clauses */}
      {analysis.missingClauses && analysis.missingClauses.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            Missing Clauses ({analysis.missingClauses.length})
          </h2>
          <div className="space-y-3">
            {analysis.missingClauses.map((clause, i) => (
              <Card key={i} className="border-l-4 border-l-orange-400">
                <CardContent className="pt-4 pb-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-sm">{clause.clauseTitle}</h3>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${RISK_COLORS[clause.riskLevel] || ""}`}>
                      {clause.riskLevel}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{clause.rationale}</p>
                  <div className="rounded-md bg-blue-50 border border-blue-200 px-3 py-2 mt-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-800 mb-1">Recommended Addition</p>
                    <p className="text-sm text-blue-900">{clause.recommendation}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Positive Findings */}
      {analysis.positiveFindings && analysis.positiveFindings.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            Favorable Clauses ({analysis.positiveFindings.length})
          </h2>
          <Card>
            <CardContent className="pt-4 pb-3">
              <ul className="space-y-2">
                {analysis.positiveFindings.map((finding, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                    <span>{finding}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
