"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, BookOpen, Search, ChevronDown, ChevronUp, Package, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const RISK_COLORS: Record<string, string> = {
  low: "bg-green-100 text-green-800 border-green-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  critical: "bg-red-100 text-red-800 border-red-200",
};

interface PlaybookEntry {
  id: string;
  category: string;
  clauseTitle: string;
  contractType: string;
  riskLevel: string;
  marketPosition: string;
  preferredPosition: string;
  fallbackPosition: string | null;
  redLine: string | null;
  rationale: string | null;
  vendorPushback: string | null;
  counterArguments: string | null;
  notes: string | null;
  tags: string | null;
  negotiationWins: number | null;
  negotiationTotal: number | null;
  createdAt: string;
}

interface BundleInfo {
  id: string;
  name: string;
  description: string | null;
  entryIds: string[];
  entryCount: number;
  isDefault: boolean;
  createdAt: string;
}

export default function PlaybookPage() {
  const [bundles, setBundles] = useState<BundleInfo[]>([]);
  const [allEntries, setAllEntries] = useState<PlaybookEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [collapsedBundles, setCollapsedBundles] = useState<Set<string>>(new Set());
  const [searchFilter, setSearchFilter] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        const [bundlesRes, entriesRes] = await Promise.all([
          fetch("/api/bundles"),
          fetch("/api/playbook"),
        ]);
        if (bundlesRes.ok) {
          const data = await bundlesRes.json();
          setBundles(data);
        }
        if (entriesRes.ok) {
          const data = await entriesRes.json();
          setAllEntries(data);
        }
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleBundle(id: string) {
    setCollapsedBundles((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Build entry lookup map
  const entryMap = new Map<string, PlaybookEntry>();
  for (const entry of allEntries) {
    entryMap.set(entry.id, entry);
  }

  // Figure out which entries are in bundles and which are unbundled
  const bundledEntryIds = new Set<string>();
  for (const bundle of bundles) {
    for (const id of bundle.entryIds) {
      bundledEntryIds.add(id);
    }
  }
  const unbundledEntries = allEntries.filter((e) => !bundledEntryIds.has(e.id));

  // Search filter helper
  function matchesSearch(entry: PlaybookEntry): boolean {
    if (!searchFilter) return true;
    const q = searchFilter.toLowerCase();
    return (
      entry.clauseTitle.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q) ||
      (entry.tags || "").toLowerCase().includes(q)
    );
  }

  function renderEntry(entry: PlaybookEntry) {
    const isExpanded = expandedIds.has(entry.id);
    const tags = entry.tags
      ? entry.tags.split(",").map((t) => t.trim()).filter(Boolean)
      : [];

    return (
      <Card
        key={entry.id}
        className={`border-l-4 ${
          entry.riskLevel === "critical" ? "border-l-red-500" :
          entry.riskLevel === "high" ? "border-l-orange-500" :
          entry.riskLevel === "medium" ? "border-l-yellow-500" :
          "border-l-green-500"
        }`}
      >
        <CardContent className="pt-4 pb-3">
          {/* Clickable header */}
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => toggleExpand(entry.id)}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm">{entry.clauseTitle}</span>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    RISK_COLORS[entry.riskLevel] || ""
                  }`}
                >
                  {entry.riskLevel}
                </span>
                {tags.slice(0, 3).map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="text-[10px] px-1.5 py-0"
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={`/playbook/${entry.id}/edit`}
                className="text-xs text-blue-600 hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                Edit
              </Link>
              <Button variant="ghost" size="sm">
                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {/* Expanded content */}
          {isExpanded && (
            <div className="mt-4 space-y-4">
              <Separator />

              <div className="grid gap-4 md:grid-cols-2">
                {/* Market Position */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                    Market Position
                  </p>
                  <p className="text-sm leading-relaxed">{entry.marketPosition}</p>
                </div>

                {/* Our Position */}
                <div className="rounded-md bg-blue-50 border border-blue-200 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-800 mb-1">
                    Our Preferred Position
                  </p>
                  <p className="text-sm leading-relaxed text-blue-900">
                    {entry.preferredPosition}
                  </p>
                </div>

                {/* Fallback */}
                {entry.fallbackPosition && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                      Fallback Position
                    </p>
                    <p className="text-sm leading-relaxed">{entry.fallbackPosition}</p>
                  </div>
                )}

                {/* Red Line */}
                {entry.redLine && (
                  <div className="rounded-md bg-red-50 border border-red-200 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-red-800 mb-1">
                      Red Line
                    </p>
                    <p className="text-sm leading-relaxed text-red-900">
                      {entry.redLine}
                    </p>
                  </div>
                )}
              </div>

              {/* Rationale + Pushback */}
              {(entry.rationale || entry.vendorPushback || entry.counterArguments) && (
                <div className="grid gap-4 md:grid-cols-3">
                  {entry.rationale && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                        Rationale
                      </p>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {entry.rationale}
                      </p>
                    </div>
                  )}
                  {entry.vendorPushback && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                        Vendor Pushback
                      </p>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {entry.vendorPushback}
                      </p>
                    </div>
                  )}
                  {entry.counterArguments && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                        Counter-Arguments
                      </p>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {entry.counterArguments}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Notes */}
              {entry.notes && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                    Notes
                  </p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {entry.notes}
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Playbook</h1>
          <p className="text-sm text-muted-foreground">
            Your negotiation positions organized by agreement type
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/bundles/generate">
            <Button variant="outline">
              <Sparkles className="mr-2 h-4 w-4" />
              Generate with AI
            </Button>
          </Link>
          <Link href="/playbook/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Entry
            </Button>
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search clauses..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>
        {searchFilter && (
          <Button variant="ghost" size="sm" onClick={() => setSearchFilter("")}>
            Clear
          </Button>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted-foreground/30 border-t-muted-foreground" />
          <p className="mt-4 text-sm text-muted-foreground">Loading playbook...</p>
        </div>
      ) : bundles.length === 0 && allEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
          <BookOpen className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-medium">No playbook entries yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate your first playbook bundle to get started
          </p>
          <Link href="/bundles/generate" className="mt-4">
            <Button>
              <Sparkles className="mr-2 h-4 w-4" />
              Generate with AI
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Bundles — each is a collapsible section */}
          {bundles.map((bundle) => {
            const isBundleCollapsed = collapsedBundles.has(bundle.id);
            const bundleEntries = bundle.entryIds
              .map((id) => entryMap.get(id))
              .filter((e): e is PlaybookEntry => !!e)
              .filter(matchesSearch);

            // If search active and no entries match, skip this bundle
            if (searchFilter && bundleEntries.length === 0) return null;

            // Group entries by category within the bundle
            const grouped: Record<string, PlaybookEntry[]> = {};
            for (const entry of bundleEntries) {
              if (!grouped[entry.category]) grouped[entry.category] = [];
              grouped[entry.category].push(entry);
            }

            // Risk summary
            const riskCounts = { critical: 0, high: 0, medium: 0, low: 0 };
            for (const entry of bundleEntries) {
              if (entry.riskLevel in riskCounts) {
                riskCounts[entry.riskLevel as keyof typeof riskCounts]++;
              }
            }

            return (
              <div key={bundle.id} className="rounded-lg border bg-card">
                {/* Bundle header */}
                <div
                  className="flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => toggleBundle(bundle.id)}
                >
                  <div className="flex items-center gap-3">
                    <Package className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold">{bundle.name}</h2>
                        {bundle.isDefault && (
                          <Badge variant="secondary" className="text-[10px]">Default</Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {bundleEntries.length} clause{bundleEntries.length !== 1 ? "s" : ""}
                        </span>
                      </div>
                      {bundle.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{bundle.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {/* Mini risk badges */}
                    <div className="flex items-center gap-1.5">
                      {riskCounts.critical > 0 && (
                        <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium bg-red-100 text-red-800">
                          {riskCounts.critical} critical
                        </span>
                      )}
                      {riskCounts.high > 0 && (
                        <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium bg-orange-100 text-orange-800">
                          {riskCounts.high} high
                        </span>
                      )}
                      {riskCounts.medium > 0 && (
                        <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium bg-yellow-100 text-yellow-800">
                          {riskCounts.medium} med
                        </span>
                      )}
                      {riskCounts.low > 0 && (
                        <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium bg-green-100 text-green-800">
                          {riskCounts.low} low
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/bundles/generate?type=${encodeURIComponent(bundle.name)}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button variant="ghost" size="sm" className="text-xs">
                        <Sparkles className="mr-1 h-3 w-3" />
                        Regenerate
                      </Button>
                    </Link>
                    {isBundleCollapsed ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                </div>

                {/* Bundle entries */}
                {!isBundleCollapsed && (
                  <div className="px-5 pb-5 space-y-6">
                    <Separator />
                    {Object.entries(grouped).map(([category, categoryEntries]) => (
                      <div key={category}>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                          {category}
                        </h3>
                        <div className="space-y-3">
                          {categoryEntries.map((entry) => renderEntry(entry))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Unbundled entries (if any exist) */}
          {unbundledEntries.filter(matchesSearch).length > 0 && (
            <div className="rounded-lg border bg-card">
              <div
                className="flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => toggleBundle("__unbundled__")}
              >
                <div className="flex items-center gap-3">
                  <BookOpen className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <h2 className="text-base font-semibold">Unbundled Entries</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Entries not assigned to any bundle
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {unbundledEntries.filter(matchesSearch).length} clause{unbundledEntries.filter(matchesSearch).length !== 1 ? "s" : ""}
                  </span>
                  {collapsedBundles.has("__unbundled__") ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              </div>

              {!collapsedBundles.has("__unbundled__") && (
                <div className="px-5 pb-5 space-y-3">
                  <Separator />
                  {unbundledEntries.filter(matchesSearch).map((entry) => renderEntry(entry))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
