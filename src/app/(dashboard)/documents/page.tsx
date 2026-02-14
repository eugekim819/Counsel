import Link from "next/link";
import { FilePlus, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { db } from "@/lib/db";
import { documents, users } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { DOCUMENT_STATUSES } from "@/lib/constants";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const docs = await db
    .select({
      id: documents.id,
      counterpartyName: documents.counterpartyName,
      status: documents.status,
      effectiveDate: documents.effectiveDate,
      governingLawState: documents.governingLawState,
      createdAt: documents.createdAt,
      createdByName: users.name,
    })
    .from(documents)
    .leftJoin(users, eq(documents.createdById, users.id))
    .orderBy(desc(documents.createdAt));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="text-sm text-muted-foreground">
            Manage your generated NDAs and legal documents
          </p>
        </div>
        <Link href="/generate">
          <Button>
            <FilePlus className="mr-2 h-4 w-4" />
            Generate NDA
          </Button>
        </Link>
      </div>

      {docs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
          <FileText className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-medium">No documents yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate your first NDA to get started
          </p>
          <Link href="/generate" className="mt-4">
            <Button>
              <FilePlus className="mr-2 h-4 w-4" />
              Generate NDA
            </Button>
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Counterparty</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Effective Date</TableHead>
                <TableHead>Governing Law</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Created By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {docs.map((doc) => {
                const statusInfo = DOCUMENT_STATUSES[doc.status as keyof typeof DOCUMENT_STATUSES];
                return (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <Link
                        href={`/documents/${doc.id}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {doc.counterpartyName}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo?.color || ""}`}>
                        {statusInfo?.label || doc.status}
                      </span>
                    </TableCell>
                    <TableCell>{doc.effectiveDate}</TableCell>
                    <TableCell>{doc.governingLawState}</TableCell>
                    <TableCell>
                      {doc.createdAt ? format(doc.createdAt, "MMM d, yyyy") : "—"}
                    </TableCell>
                    <TableCell>{doc.createdByName || "—"}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
