import { z } from "zod";

export const ndaFormSchema = z.object({
  disclosingPartyName: z.string().min(1, "Company name is required"),
  disclosingPartyAddress: z.string().min(1, "Company address is required"),
  disclosingPartySignatory: z.string().min(1, "Signatory name is required"),
  disclosingPartyTitle: z.string().min(1, "Signatory title is required"),
  counterpartyName: z.string().min(1, "Counterparty name is required"),
  counterpartyAddress: z.string().min(1, "Counterparty address is required"),
  counterpartySignatory: z.string().optional().default(""),
  counterpartyTitle: z.string().optional().default(""),
  effectiveDate: z.string().min(1, "Effective date is required"),
  confidentialityPeriod: z.coerce.number().min(1, "Period must be at least 1 month"),
  governingLawState: z.string().min(1, "Governing law state is required"),
  purpose: z.string().min(1, "Purpose of disclosure is required"),
});

export type NDAFormSchema = z.infer<typeof ndaFormSchema>;
