import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { db } from "@/lib/db";
import { documents, users, auditLog } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { DOCUMENT_STATUSES } from "@/lib/constants";
import { format } from "date-fns";
import { auth } from "@/lib/auth/config";
import { createId } from "@paralleldrive/cuid2";
import { StatusChanger } from "@/components/documents/status-changer";

export const dynamic = "force-dynamic";

async function changeStatus(formData: FormData) {
  "use server";
  const id = formData.get("id") as string;
  const newStatus = formData.get("status") as "draft" | "finalized" | "sent" | "signed" | "expired";
  const session = await auth();
  if (!session?.user) redirect("/login");

  await db.update(documents).set({
    status: newStatus,
    updatedAt: new Date(),
  }).where(eq(documents.id, id));

  await db.insert(auditLog).values({
    id: createId(),
    documentId: id,
    userId: session.user?.id as string,
    action: "status_changed",
    details: JSON.stringify({ newStatus }),
    createdAt: new Date(),
  });

  redirect(`/documents/${id}`);
}

export default async function DocumentDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const doc = await db.query.documents.findFirst({
    where: eq(documents.id, params.id),
  });

  if (!doc) notFound();

  const logs = await db
    .select({
      action: auditLog.action,
      details: auditLog.details,
      createdAt: auditLog.createdAt,
      userName: users.name,
    })
    .from(auditLog)
    .leftJoin(users, eq(auditLog.userId, users.id))
    .where(eq(auditLog.documentId, params.id))
    .orderBy(desc(auditLog.createdAt));

  const statusInfo = DOCUMENT_STATUSES[doc.status as keyof typeof DOCUMENT_STATUSES];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/documents">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">
            NDA — {doc.counterpartyName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Created {doc.createdAt ? format(doc.createdAt, "MMMM d, yyyy") : ""}
          </p>
        </div>
        <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${statusInfo?.color || ""}`}>
          {statusInfo?.label || doc.status}
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Party A (Disclosing Party)</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Company</p>
                <p>{doc.disclosingPartyName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Address</p>
                <p>{doc.disclosingPartyAddress || "—"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Signatory</p>
                <p>{doc.disclosingPartySignatory || "—"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Title</p>
                <p>{doc.disclosingPartyTitle || "—"}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Party B (Counterparty)</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Company</p>
                <p>{doc.counterpartyName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Address</p>
                <p>{doc.counterpartyAddress || "—"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Signatory</p>
                <p>{doc.counterpartySignatory || "—"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Title</p>
                <p>{doc.counterpartyTitle || "—"}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Agreement Terms</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Effective Date</p>
                <p>{doc.effectiveDate}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Confidentiality Period</p>
                <p>{doc.confidentialityPeriod} months</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Governing Law</p>
                <p>{doc.governingLawState}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-sm font-medium text-muted-foreground">Purpose</p>
                <p>{doc.purpose || "—"}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <a href={`/api/pdf/${doc.id}`} target="_blank" rel="noopener noreferrer">
                <Button className="w-full">
                  <Download className="mr-2 h-4 w-4" />
                  Download PDF
                </Button>
              </a>
              <Separator />
              <StatusChanger documentId={doc.id} currentStatus={doc.status} action={changeStatus} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity Log</CardTitle>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activity yet</p>
              ) : (
                <div className="space-y-3">
                  {logs.map((log, i) => (
                    <div key={i} className="flex gap-3 text-sm">
                      <div className="mt-1 h-2 w-2 rounded-full bg-blue-400 flex-shrink-0" />
                      <div>
                        <p>
                          <span className="font-medium">{log.userName}</span>{" "}
                          {log.action.replace("_", " ")}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {log.createdAt ? format(log.createdAt, "MMM d, yyyy h:mm a") : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
