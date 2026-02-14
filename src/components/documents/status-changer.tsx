"use client";

import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { DOCUMENT_STATUSES } from "@/lib/constants";

interface StatusChangerProps {
  documentId: string;
  currentStatus: string;
  action: (formData: FormData) => Promise<void>;
}

const statusFlow: Record<string, string[]> = {
  draft: ["finalized"],
  finalized: ["sent", "draft"],
  sent: ["signed", "finalized"],
  signed: ["expired"],
  expired: [],
};

export function StatusChanger({ documentId, currentStatus, action }: StatusChangerProps) {
  const [selected, setSelected] = useState("");
  const allowedStatuses = statusFlow[currentStatus] || [];

  if (allowedStatuses.length === 0) {
    return <p className="text-sm text-muted-foreground">No status changes available</p>;
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={documentId} />
      <input type="hidden" name="status" value={selected} />
      <label className="text-sm font-medium">Change Status</label>
      <Select value={selected} onValueChange={setSelected}>
        <SelectTrigger>
          <SelectValue placeholder="Select new status" />
        </SelectTrigger>
        <SelectContent>
          {allowedStatuses.map((s) => {
            const info = DOCUMENT_STATUSES[s as keyof typeof DOCUMENT_STATUSES];
            return (
              <SelectItem key={s} value={s}>
                {info?.label || s}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
      <Button type="submit" variant="outline" className="w-full" disabled={!selected}>
        Update Status
      </Button>
    </form>
  );
}
