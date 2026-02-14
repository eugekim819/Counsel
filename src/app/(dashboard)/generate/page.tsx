"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { COMPANY, US_STATES, CONFIDENTIALITY_PERIODS } from "@/lib/constants";
import { NDAFormValues, interpolateTemplate } from "@/lib/templates/types";
import { mutualNDATemplate } from "@/lib/templates/mutual-nda";
import { FileText, Save, Eye } from "lucide-react";
import { toast } from "sonner";

export default function GeneratePage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [values, setValues] = useState<NDAFormValues>({
    disclosingPartyName: COMPANY.name,
    disclosingPartyAddress: COMPANY.defaultAddress,
    disclosingPartySignatory: COMPANY.defaultSignatory,
    disclosingPartyTitle: COMPANY.defaultTitle,
    counterpartyName: "",
    counterpartyAddress: "",
    counterpartySignatory: "",
    counterpartyTitle: "",
    effectiveDate: new Date().toISOString().split("T")[0],
    confidentialityPeriod: 24,
    governingLawState: "Delaware",
    purpose: "",
  });

  const updateField = (field: keyof NDAFormValues, value: string | number) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!values.counterpartyName) {
      toast.error("Counterparty name is required");
      return;
    }
    if (!values.purpose) {
      toast.error("Purpose is required");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "Failed to save");
        return;
      }

      const data = await res.json();
      toast.success("NDA saved as draft");
      router.push(`/documents/${data.id}`);
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Generate Mutual NDA</h1>
          <p className="text-sm text-muted-foreground">
            Fill in the details below and preview the agreement
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowPreview(!showPreview)}>
            <Eye className="mr-2 h-4 w-4" />
            {showPreview ? "Hide" : "Show"} Preview
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving..." : "Save as Draft"}
          </Button>
        </div>
      </div>

      <div className={`grid gap-6 ${showPreview ? "lg:grid-cols-2" : ""}`}>
        {/* Form */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Party A — Zora Labs</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Company Name</Label>
                <Input value={values.disclosingPartyName} onChange={(e) => updateField("disclosingPartyName", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Input value={values.disclosingPartyAddress} onChange={(e) => updateField("disclosingPartyAddress", e.target.value)} placeholder="123 Main St, City, ST 12345" />
              </div>
              <div className="space-y-2">
                <Label>Signatory Name</Label>
                <Input value={values.disclosingPartySignatory} onChange={(e) => updateField("disclosingPartySignatory", e.target.value)} placeholder="Jane Doe" />
              </div>
              <div className="space-y-2">
                <Label>Signatory Title</Label>
                <Input value={values.disclosingPartyTitle} onChange={(e) => updateField("disclosingPartyTitle", e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Party B — Counterparty</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Company Name *</Label>
                <Input value={values.counterpartyName} onChange={(e) => updateField("counterpartyName", e.target.value)} placeholder="Acme Corp" />
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Input value={values.counterpartyAddress} onChange={(e) => updateField("counterpartyAddress", e.target.value)} placeholder="456 Oak Ave, City, ST 67890" />
              </div>
              <div className="space-y-2">
                <Label>Signatory Name</Label>
                <Input value={values.counterpartySignatory} onChange={(e) => updateField("counterpartySignatory", e.target.value)} placeholder="John Smith" />
              </div>
              <div className="space-y-2">
                <Label>Signatory Title</Label>
                <Input value={values.counterpartyTitle} onChange={(e) => updateField("counterpartyTitle", e.target.value)} placeholder="CEO" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Agreement Terms</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Effective Date *</Label>
                <Input type="date" value={values.effectiveDate} onChange={(e) => updateField("effectiveDate", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Confidentiality Period</Label>
                <Select value={String(values.confidentialityPeriod)} onValueChange={(v) => updateField("confidentialityPeriod", parseInt(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONFIDENTIALITY_PERIODS.map((p) => (
                      <SelectItem key={p.value} value={String(p.value)}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Governing Law State</Label>
                <Select value={values.governingLawState} onValueChange={(v) => updateField("governingLawState", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {US_STATES.map((state) => (
                      <SelectItem key={state} value={state}>
                        {state}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Purpose of Disclosure *</Label>
                <Input value={values.purpose} onChange={(e) => updateField("purpose", e.target.value)} placeholder="Exploring a potential partnership for product development" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Live Preview */}
        {showPreview && (
          <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
            <Card>
              <CardHeader className="flex flex-row items-center gap-2">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-lg">Live Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none">
                  <h2 className="text-center text-base font-bold tracking-wide">
                    {mutualNDATemplate.title}
                  </h2>
                  {mutualNDATemplate.sections.map((section) => (
                    <div key={section.id} className="mt-4">
                      {section.title && (
                        <h3 className="text-sm font-bold">{section.title}</h3>
                      )}
                      <p className="text-xs leading-relaxed text-gray-700 whitespace-pre-wrap">
                        {interpolateTemplate(section.content, values)}
                      </p>
                    </div>
                  ))}
                  <Separator className="my-6" />
                  <div className="grid grid-cols-2 gap-8 mt-6">
                    {(["partyA", "partyB"] as const).map((party) => {
                      const block = mutualNDATemplate.signatureBlock[party];
                      return (
                        <div key={party} className="text-xs space-y-2">
                          <p className="font-bold">{interpolateTemplate(block.label, values)}</p>
                          <p className="pt-6">{block.signatureLine}</p>
                          <p>{interpolateTemplate(block.nameLine, values)}</p>
                          <p>{interpolateTemplate(block.titleLine, values)}</p>
                          <p>{block.dateLine}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
