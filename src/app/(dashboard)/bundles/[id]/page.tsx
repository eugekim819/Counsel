"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Pencil, Trash2, Loader2, Package, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const RISK_COLORS: Record<string, string> = {
  low: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800",
  critical: "bg-red-100 text-red-800",
};

interface BundleEntry {
  id: string;
  clauseTitle: string;
  category: string;
  riskLevel: string;
}

interface BundleData {
  id: string;
  name: string;
  description: string | null;
  entryIds: string[];
  entryCount: number;
  isDefault: boolean;
  entries: BundleEntry[];
  createdAt: string;
  updatedAt: string;
}

export default function BundleDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [bundle, setBundle] = useState<BundleData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    async function fetchBundle() {
      try {
        const res = await fetch(`/api/bundles/${id}`);
        if (res.ok) {
          const data = await res.json();
          setBundle(data);
        }
      } finally {
        setIsLoading(false);
      }
    }
    fetchBundle();
  }, [id]);

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this bundle?")) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/bundles/${id}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/bundles");
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete bundle");
        setIsDeleting(false);
      }
    } catch {
      alert("Failed to delete bundle");
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        <p className="mt-4 text-sm text-muted-foreground">Loading bundle...</p>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Package className="h-10 w-10 text-muted-foreground" />
        <p className="mt-4 text-sm text-muted-foreground">Bundle not found</p>
      </div>
    );
  }

  // Group entries by category
  const grouped: Record<string, BundleEntry[]> = {};
  for (const entry of bundle.entries) {
    if (!grouped[entry.category]) {
      grouped[entry.category] = [];
    }
    grouped[entry.category].push(entry);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/bundles">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{bundle.name}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={bundle.isDefault ? "default" : "secondary"} className="text-xs">
              {bundle.isDefault ? "Default" : "Custom"}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {bundle.entryCount} {bundle.entryCount === 1 ? "clause" : "clauses"}
            </Badge>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/bundles/generate?type=${encodeURIComponent(bundle.name)}`}>
            <Button variant="outline" size="sm">
              <Sparkles className="mr-2 h-4 w-4" />
              Regenerate with AI
            </Button>
          </Link>
          {!bundle.isDefault && (
            <Link href={`/bundles/${bundle.id}/edit`}>
              <Button variant="outline" size="sm">
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Button>
            </Link>
          )}
          <Button
            variant="outline"
            size="sm"
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
            disabled={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="mr-2 h-4 w-4" />
            )}
            Delete
          </Button>
        </div>
      </div>

      {/* Description */}
      {bundle.description && (
        <Card>
          <CardContent className="pt-5 pb-4">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {bundle.description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Entry List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Included Playbook Entries</CardTitle>
        </CardHeader>
        <CardContent>
          {bundle.entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">No entries in this bundle.</p>
          ) : (
            <div className="space-y-6">
              {Object.entries(grouped).map(([category, categoryEntries]) => (
                <div key={category}>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                    {category}
                  </p>
                  <div className="space-y-1">
                    {categoryEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center gap-3 rounded-md px-3 py-2"
                      >
                        <Link
                          href={`/playbook/${entry.id}`}
                          className="text-sm text-blue-600 hover:underline flex-1"
                        >
                          {entry.clauseTitle}
                        </Link>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            RISK_COLORS[entry.riskLevel] || ""
                          }`}
                        >
                          {entry.riskLevel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
