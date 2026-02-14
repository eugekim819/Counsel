"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Package, Sparkles, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface BundleItem {
  id: string;
  name: string;
  description: string | null;
  entryIds: string[];
  entryCount: number;
  isDefault: boolean;
  createdAt: string;
}

export default function BundlesPage() {
  const [bundles, setBundles] = useState<BundleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchBundles();
  }, []);

  async function fetchBundles() {
    try {
      const res = await fetch("/api/bundles");
      if (res.ok) {
        const data = await res.json();
        setBundles(data);
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/bundles/${id}`, { method: "DELETE" });
      if (res.ok) {
        setBundles((prev) => prev.filter((b) => b.id !== id));
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete");
      }
    } catch {
      alert("Failed to delete");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Playbook</h1>
          <p className="text-sm text-muted-foreground">
            Negotiation playbooks for different agreement types
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/bundles/generate">
            <Button variant="outline">
              <Sparkles className="mr-2 h-4 w-4" />
              Generate with AI
            </Button>
          </Link>
          <Link href="/bundles/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Bundle
            </Button>
          </Link>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted-foreground/30 border-t-muted-foreground" />
          <p className="mt-4 text-sm text-muted-foreground">Loading playbooks...</p>
        </div>
      ) : bundles.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
          <Package className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-medium">No playbooks yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate your first playbook to get started
          </p>
          <Link href="/bundles/generate" className="mt-4">
            <Button>
              <Sparkles className="mr-2 h-4 w-4" />
              Generate with AI
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {bundles.map((bundle) => (
            <Card key={bundle.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-5 pb-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/bundles/${bundle.id}`}
                    className="font-semibold text-blue-600 hover:underline leading-tight"
                  >
                    {bundle.name}
                  </Link>
                  <Badge
                    variant={bundle.isDefault ? "default" : "secondary"}
                    className="text-xs shrink-0"
                  >
                    {bundle.isDefault ? "Default" : "Custom"}
                  </Badge>
                </div>
                {bundle.description && (
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {bundle.description.length > 120
                      ? bundle.description.slice(0, 120) + "..."
                      : bundle.description}
                  </p>
                )}
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="text-xs">
                    {bundle.entryCount} {bundle.entryCount === 1 ? "clause" : "clauses"}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 h-7 px-2"
                    disabled={deletingId === bundle.id}
                    onClick={() => handleDelete(bundle.id, bundle.name)}
                  >
                    {deletingId === bundle.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
