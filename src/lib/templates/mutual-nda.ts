import { NDATemplateData } from "./types";

export const mutualNDATemplate: NDATemplateData = {
  title: "MUTUAL NON-DISCLOSURE AGREEMENT",

  sections: [
    {
      id: "preamble",
      content: `This Mutual Non-Disclosure Agreement (this "Agreement") is entered into as of {{effectiveDate}} (the "Effective Date"), by and between {{disclosingPartyName}}, with its principal place of business at {{disclosingPartyAddress}} ("Party A"), and {{counterpartyName}}, with its principal place of business at {{counterpartyAddress}} ("Party B"). Party A and Party B may be referred to individually as a "Party" and collectively as the "Parties."`,
    },
    {
      id: "recitals",
      title: "RECITALS",
      content: `WHEREAS, the Parties wish to explore a potential business relationship concerning {{purpose}} (the "Purpose"); and WHEREAS, in connection with the Purpose, each Party may disclose to the other certain confidential and proprietary information; NOW, THEREFORE, in consideration of the mutual covenants and agreements contained herein, and for other good and valuable consideration, the receipt and sufficiency of which are hereby acknowledged, the Parties agree as follows:`,
    },
    {
      id: "definition",
      title: "1. DEFINITION OF CONFIDENTIAL INFORMATION",
      content: `"Confidential Information" means any and all non-public, proprietary, or confidential information, in any form or medium, whether or not marked as "confidential," disclosed by either Party (the "Disclosing Party") to the other Party (the "Receiving Party"), either directly or indirectly, in writing, orally, or by inspection of tangible objects, which relates to the Disclosing Party's business, products, services, research, development, trade secrets, know-how, personnel, customers, suppliers, finances, or other affairs. Confidential Information includes, without limitation, patent and patent applications, trade secrets, technical data, software, prototypes, samples, designs, business and marketing plans, financial information, customer lists, and any analyses, compilations, studies, or other documents prepared by the Receiving Party which contain or reflect the Disclosing Party's Confidential Information.`,
    },
    {
      id: "obligations",
      title: "2. OBLIGATIONS OF RECEIVING PARTY",
      content: `The Receiving Party shall: (a) hold the Disclosing Party's Confidential Information in strict confidence and take all reasonable precautions to protect such Confidential Information (including, without limitation, all precautions the Receiving Party employs with respect to its own confidential materials); (b) not disclose any Confidential Information to any third parties without the prior written consent of the Disclosing Party, except to those employees, officers, directors, attorneys, accountants, contractors, and advisors of the Receiving Party who have a need to know for the Purpose and who are bound by obligations of confidentiality at least as protective as those set forth herein; (c) not use any Confidential Information for any purpose other than the Purpose; and (d) promptly notify the Disclosing Party in writing of any unauthorized use, disclosure, or loss of Confidential Information.`,
    },
    {
      id: "exclusions",
      title: "3. EXCLUSIONS FROM CONFIDENTIAL INFORMATION",
      content: `The obligations set forth in Section 2 shall not apply to any Confidential Information that: (a) is or becomes publicly available through no fault of or action by the Receiving Party; (b) was already in the possession of the Receiving Party prior to disclosure by the Disclosing Party, as demonstrated by written records; (c) is independently developed by the Receiving Party without use of or reference to the Disclosing Party's Confidential Information, as demonstrated by written records; (d) is rightfully obtained by the Receiving Party from a third party without restriction on disclosure and without breach of any obligation of confidentiality; or (e) is required to be disclosed by law, regulation, or court order, provided that the Receiving Party gives the Disclosing Party prompt written notice of such requirement and cooperates with the Disclosing Party in seeking a protective order or other appropriate remedy.`,
    },
    {
      id: "return_of_materials",
      title: "4. RETURN OF MATERIALS",
      content: `Upon termination of this Agreement or upon request by the Disclosing Party, the Receiving Party shall promptly return to the Disclosing Party all documents, materials, and other tangible manifestations of Confidential Information, together with all copies, extracts, and summaries thereof, or certify in writing that all such materials have been destroyed. Notwithstanding the foregoing, the Receiving Party may retain one (1) archival copy of the Confidential Information solely for legal compliance purposes, subject to the continuing obligations of confidentiality set forth herein.`,
    },
    {
      id: "term",
      title: "5. TERM AND TERMINATION",
      content: `This Agreement shall be effective as of the Effective Date and shall remain in effect for a period of {{confidentialityPeriod}} months, unless earlier terminated by either Party upon thirty (30) days' prior written notice to the other Party. The obligations of confidentiality set forth in this Agreement shall survive any termination or expiration of this Agreement for a period of two (2) years following such termination or expiration.`,
    },
    {
      id: "no_license",
      title: "6. NO LICENSE OR WARRANTY",
      content: `Nothing in this Agreement shall be construed as granting any rights, by license or otherwise, to any Confidential Information, except as expressly set forth herein. ALL CONFIDENTIAL INFORMATION IS PROVIDED "AS IS" WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY WARRANTY OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT. Neither Party shall be liable to the other Party for any damages arising from the use of Confidential Information, except in the case of a breach of this Agreement.`,
    },
    {
      id: "remedies",
      title: "7. REMEDIES",
      content: `Each Party acknowledges that any breach or threatened breach of this Agreement may cause irreparable harm to the Disclosing Party for which monetary damages would be an inadequate remedy. Accordingly, each Party agrees that the Disclosing Party shall be entitled to seek equitable relief, including injunction and specific performance, in addition to all other remedies available at law or in equity, without the necessity of proving actual damages or posting a bond.`,
    },
    {
      id: "governing_law",
      title: "8. GOVERNING LAW AND JURISDICTION",
      content: `This Agreement shall be governed by and construed in accordance with the laws of the State of {{governingLawState}}, without regard to its conflicts of law provisions. Any legal action or proceeding arising under this Agreement shall be brought exclusively in the federal or state courts located in the State of {{governingLawState}}, and the Parties hereby irrevocably consent to the personal jurisdiction and venue therein.`,
    },
    {
      id: "miscellaneous",
      title: "9. MISCELLANEOUS",
      content: `(a) Entire Agreement. This Agreement constitutes the entire agreement between the Parties with respect to the subject matter hereof and supersedes all prior and contemporaneous agreements, understandings, negotiations, and discussions, whether oral or written, between the Parties. (b) Amendment. This Agreement may not be amended or modified except by a written instrument signed by both Parties. (c) Waiver. No waiver of any provision of this Agreement shall be effective unless made in writing and signed by the waiving Party. (d) Assignment. Neither Party may assign this Agreement or any rights or obligations hereunder without the prior written consent of the other Party, except in connection with a merger, acquisition, or sale of all or substantially all of the assigning Party's assets. (e) Severability. If any provision of this Agreement is held to be invalid or unenforceable, the remaining provisions shall continue in full force and effect. (f) Counterparts. This Agreement may be executed in counterparts, each of which shall be deemed an original, and all of which together shall constitute one and the same instrument.`,
    },
  ],

  signatureBlock: {
    partyA: {
      label: "{{disclosingPartyName}}",
      signatureLine: "By: ___________________________",
      nameLine: "Name: {{disclosingPartySignatory}}",
      titleLine: "Title: {{disclosingPartyTitle}}",
      dateLine: "Date: ___________________________",
    },
    partyB: {
      label: "{{counterpartyName}}",
      signatureLine: "By: ___________________________",
      nameLine: "Name: {{counterpartySignatory}}",
      titleLine: "Title: {{counterpartyTitle}}",
      dateLine: "Date: ___________________________",
    },
  },
};
