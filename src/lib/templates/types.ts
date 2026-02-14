export interface NDAFormValues {
  disclosingPartyName: string;
  disclosingPartyAddress: string;
  disclosingPartySignatory: string;
  disclosingPartyTitle: string;
  counterpartyName: string;
  counterpartyAddress: string;
  counterpartySignatory: string;
  counterpartyTitle: string;
  effectiveDate: string;
  confidentialityPeriod: number;
  governingLawState: string;
  purpose: string;
}

export interface TemplateSection {
  id: string;
  title?: string;
  content: string;
}

export interface SignatureParty {
  label: string;
  signatureLine: string;
  nameLine: string;
  titleLine: string;
  dateLine: string;
}

export interface NDATemplateData {
  title: string;
  sections: TemplateSection[];
  signatureBlock: {
    partyA: SignatureParty;
    partyB: SignatureParty;
  };
}

export function interpolateTemplate(text: string, values: NDAFormValues): string {
  return text.replace(
    /\{\{(\w+)\}\}/g,
    (match, key) => {
      const value = values[key as keyof NDAFormValues];
      return value !== undefined && value !== "" ? String(value) : match;
    }
  );
}
