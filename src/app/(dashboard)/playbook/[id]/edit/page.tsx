"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const RISK_LEVELS = ["low", "medium", "high", "critical"] as const;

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
];

export default function EditPlaybookEntryPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState("");
  const [clauseTitle, setClauseTitle] = useState("");
  const [riskLevel, setRiskLevel] = useState<string>("medium");
  const [marketPosition, setMarketPosition] = useState("");
  const [preferredPosition, setPreferredPosition] = useState("");
  const [fallbackPosition, setFallbackPosition] = useState("");
  const [redLine, setRedLine] = useState("");
  const [rationale, setRationale] = useState("");
  const [vendorPushback, setVendorPushback] = useState("");
  const [counterArguments, setCounterArguments] = useState("");
  const [notes, setNotes] = useState("");
  const [sources, setSources] = useState("");
  const [tags, setTags] = useState("");

  useEffect(() => {
    async function fetchEntry() {
      try {
        const res = await fetch(`/api/playbook/${id}`);
        if (!res.ok) throw new Error("Failed to fetch entry");
        const data = await res.json();

        setCategory(data.category || "");
        setClauseTitle(data.clauseTitle || "");
        setRiskLevel(data.riskLevel || "medium");
        setMarketPosition(data.marketPosition || "");
        setPreferredPosition(data.preferredPosition || "");
        setFallbackPosition(data.fallbackPosition || "");
        setRedLine(data.redLine || "");
        setRationale(data.rationale || "");
        setVendorPushback(data.vendorPushback || "");
        setCounterArguments(data.counterArguments || "");
        setNotes(data.notes || "");
        setSources(data.sources || "");
        setTags(data.tags || "");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }
    fetchEntry();
  }, [id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/playbook/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: category.trim(),
          clauseTitle: clauseTitle.trim(),
          riskLevel,
          marketPosition: marketPosition.trim(),
          preferredPosition: preferredPosition.trim(),
          fallbackPosition: fallbackPosition.trim() || null,
          redLine: redLine.trim() || null,
          rationale: rationale.trim() || null,
          vendorPushback: vendorPushback.trim() || null,
          counterArguments: counterArguments.trim() || null,
          notes: notes.trim() || null,
          sources: sources.trim() || null,
          tags: tags.trim() || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update entry");
      }

      router.push(`/playbook/${id}`);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.message);
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/playbook/${id}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Edit Playbook Entry</h1>
          <p className="text-sm text-muted-foreground">
            Update negotiation position details
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <input
                  id="category"
                  list="category-suggestions"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  placeholder="e.g. Indemnification"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
                <datalist id="category-suggestions">
                  {SUGGESTED_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-2">
                <Label htmlFor="clauseTitle">Clause Title</Label>
                <Input
                  id="clauseTitle"
                  value={clauseTitle}
                  onChange={(e) => setClauseTitle(e.target.value)}
                  required
                  placeholder="e.g. Limitation of Liability Cap"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="riskLevel">Risk Level</Label>
                <select
                  id="riskLevel"
                  value={riskLevel}
                  onChange={(e) => setRiskLevel(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {RISK_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">Tags</Label>
                <Input
                  id="tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="Comma-separated, e.g. SaaS, vendor, data"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Positions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Positions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="marketPosition">
                Market Position <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="marketPosition"
                value={marketPosition}
                onChange={(e) => setMarketPosition(e.target.value)}
                required
                rows={3}
                placeholder="What is standard in the market for this clause?"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="preferredPosition">
                Our Preferred Position <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="preferredPosition"
                value={preferredPosition}
                onChange={(e) => setPreferredPosition(e.target.value)}
                required
                rows={3}
                placeholder="What position do we ideally want?"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fallbackPosition">Fallback Position</Label>
              <Textarea
                id="fallbackPosition"
                value={fallbackPosition}
                onChange={(e) => setFallbackPosition(e.target.value)}
                rows={3}
                placeholder="What would we accept as a compromise?"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="redLine">Red Line</Label>
              <Textarea
                id="redLine"
                value={redLine}
                onChange={(e) => setRedLine(e.target.value)}
                rows={3}
                placeholder="What is our absolute walk-away position?"
              />
            </div>
          </CardContent>
        </Card>

        {/* Reasoning */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Reasoning & Intelligence</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rationale">Rationale</Label>
              <Textarea
                id="rationale"
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                rows={3}
                placeholder="Why do we take this position?"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="vendorPushback">Vendor Pushback</Label>
              <Textarea
                id="vendorPushback"
                value={vendorPushback}
                onChange={(e) => setVendorPushback(e.target.value)}
                rows={3}
                placeholder="What pushback do we typically hear from vendors?"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="counterArguments">Counter-Arguments</Label>
              <Textarea
                id="counterArguments"
                value={counterArguments}
                onChange={(e) => setCounterArguments(e.target.value)}
                rows={3}
                placeholder="How do we respond to vendor pushback?"
              />
            </div>
          </CardContent>
        </Card>

        {/* Notes & Sources */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Additional Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Any additional notes or context"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sources">Sources</Label>
              <Textarea
                id="sources"
                value={sources}
                onChange={(e) => setSources(e.target.value)}
                rows={2}
                placeholder="References, links, or citations"
              />
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
          <Link href={`/playbook/${id}`}>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
