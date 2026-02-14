import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { db } from "@/lib/db";
import { playbookEntries } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

const RISK_COLORS: Record<string, string> = {
  low: "bg-green-100 text-green-800 border-green-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  critical: "bg-red-100 text-red-800 border-red-200",
};

// Category colors reserved for future use
// const CATEGORY_COLORS: Record<string, string> = {
//   default: "bg-blue-100 text-blue-800 border-blue-200",
// };

export default async function PlaybookDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const entry = await db.query.playbookEntries.findFirst({
    where: eq(playbookEntries.id, params.id),
  });

  if (!entry) notFound();

  const tags = entry.tags
    ? entry.tags.split(",").map((t) => t.trim()).filter(Boolean)
    : [];

  const winRate =
    entry.negotiationTotal && entry.negotiationTotal > 0
      ? Math.round(((entry.negotiationWins || 0) / entry.negotiationTotal) * 100)
      : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/playbook">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{entry.clauseTitle}</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 border border-blue-200 px-2.5 py-0.5 text-xs font-medium">
              {entry.category}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                RISK_COLORS[entry.riskLevel] || ""
              }`}
            >
              {entry.riskLevel} risk
            </span>
            {tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
        <Link href={`/playbook/${entry.id}/edit`}>
          <Button variant="outline">
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Main Content — 2 columns */}
        <div className="md:col-span-2 space-y-6">
          {/* Market Position */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Market Position</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">
                {entry.marketPosition}
              </p>
            </CardContent>
          </Card>

          {/* Our Position — highlighted */}
          <Card className="border-blue-200 bg-blue-50/50">
            <CardHeader>
              <CardTitle className="text-base text-blue-900">Our Position</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-blue-900">
                {entry.preferredPosition}
              </p>
            </CardContent>
          </Card>

          {/* Fallback Position */}
          {entry.fallbackPosition && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Fallback Position</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {entry.fallbackPosition}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Red Line — red-tinted */}
          {entry.redLine && (
            <Card className="border-red-200 bg-red-50/50">
              <CardHeader>
                <CardTitle className="text-base text-red-900">Red Line</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-wrap text-red-900">
                  {entry.redLine}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Rationale */}
          {entry.rationale && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Rationale</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {entry.rationale}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Vendor Pushback & Counter-Arguments */}
          {(entry.vendorPushback || entry.counterArguments) && (
            <div className="grid gap-6 md:grid-cols-2">
              {entry.vendorPushback && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Vendor Pushback</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {entry.vendorPushback}
                    </p>
                  </CardContent>
                </Card>
              )}
              {entry.counterArguments && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Counter-Arguments</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {entry.counterArguments}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>

        {/* Sidebar — 1 column */}
        <div className="space-y-6">
          {/* Negotiation History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Negotiation History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {entry.negotiationTotal && entry.negotiationTotal > 0 ? (
                <>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Win Rate</span>
                    <span className="font-semibold">{winRate}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-blue-600 h-2.5 rounded-full transition-all"
                      style={{ width: `${winRate}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Total Negotiations</span>
                    <span className="font-medium">{entry.negotiationTotal}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Wins</span>
                    <span className="font-medium text-green-600">
                      {entry.negotiationWins || 0}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No negotiation data recorded yet
                </p>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          {entry.notes && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {entry.notes}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Sources */}
          {entry.sources && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Sources</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {entry.sources}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Metadata */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Contract Type</span>
                <span className="font-medium">{entry.contractType}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Created</span>
                <span className="font-medium">
                  {entry.createdAt
                    ? format(entry.createdAt, "MMM d, yyyy")
                    : "\u2014"}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Updated</span>
                <span className="font-medium">
                  {entry.updatedAt
                    ? format(entry.updatedAt, "MMM d, yyyy")
                    : "\u2014"}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
