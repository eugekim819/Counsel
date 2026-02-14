"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const RISK_COLORS: Record<string, string> = {
  low: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800",
  critical: "bg-red-100 text-red-800",
};

interface PlaybookEntry {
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
  isDefault: boolean;
}

export default function EditBundlePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedEntryIds, setSelectedEntryIds] = useState<Set<string>>(new Set());

  const [entries, setEntries] = useState<PlaybookEntry[]>([]);
  const [isDefault, setIsDefault] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const [bundleRes, entriesRes] = await Promise.all([
          fetch(`/api/bundles/${id}`),
          fetch("/api/playbook"),
        ]);

        if (bundleRes.ok) {
          const bundleData: BundleData = await bundleRes.json();

          if (bundleData.isDefault) {
            // Default bundles cannot be edited — redirect to detail
            router.push(`/bundles/${id}`);
            return;
          }

          setName(bundleData.name);
          setDescription(bundleData.description || "");
          setSelectedEntryIds(new Set(bundleData.entryIds));
          setIsDefault(bundleData.isDefault);
        }

        if (entriesRes.ok) {
          const entriesData = await entriesRes.json();
          setEntries(entriesData);
        }
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [id, router]);

  // Group entries by category
  const grouped: Record<string, PlaybookEntry[]> = {};
  for (const entry of entries) {
    if (!grouped[entry.category]) {
      grouped[entry.category] = [];
    }
    grouped[entry.category].push(entry);
  }

  function toggleEntry(entryId: string) {
    setSelectedEntryIds((prev) => {
      const next = new Set(prev);
      if (next.has(entryId)) {
        next.delete(entryId);
      } else {
        next.add(entryId);
      }
      return next;
    });
  }

  function selectAll() {
    setSelectedEntryIds(new Set(entries.map((e) => e.id)));
  }

  function deselectAll() {
    setSelectedEntryIds(new Set());
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedEntryIds.size === 0) {
      setError("Please select at least one playbook entry");
      return;
    }
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/bundles/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          entryIds: Array.from(selectedEntryIds),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update bundle");
      }

      router.push(`/bundles/${id}`);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.message);
      setIsSubmitting(false);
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

  if (isDefault) {
    return null; // Will redirect
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/bundles/${id}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Edit Bundle</h1>
          <p className="text-sm text-muted-foreground">
            Update the bundle name, description, and entries
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Bundle Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Bundle Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g. SaaS Vendor Agreement"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="What types of contracts is this bundle for?"
              />
            </div>
          </CardContent>
        </Card>

        {/* Entry Picker */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                Select Playbook Entries ({selectedEntryIds.size} selected)
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={selectAll}>
                  Select All
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={deselectAll}>
                  Deselect All
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {entries.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-6">
                {Object.entries(grouped).map(([category, categoryEntries]) => (
                  <div key={category}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                      {category}
                    </p>
                    <div className="space-y-1">
                      {categoryEntries.map((entry) => (
                        <label
                          key={entry.id}
                          className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-gray-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedEntryIds.has(entry.id)}
                            onChange={() => toggleEntry(entry.id)}
                            className="h-4 w-4 rounded border-gray-300"
                          />
                          <span className="text-sm flex-1">{entry.clauseTitle}</span>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              RISK_COLORS[entry.riskLevel] || ""
                            }`}
                          >
                            {entry.riskLevel}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={isSubmitting || selectedEntryIds.size === 0}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
          <Link href={`/bundles/${id}`}>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
