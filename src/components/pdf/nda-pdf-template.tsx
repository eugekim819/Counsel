import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { NDAFormValues, interpolateTemplate } from "@/lib/templates/types";
import { mutualNDATemplate } from "@/lib/templates/mutual-nda";

const styles = StyleSheet.create({
  page: {
    padding: 72,
    fontFamily: "Times-Roman",
    fontSize: 11,
    lineHeight: 1.6,
    color: "#000000",
  },
  title: {
    fontSize: 14,
    fontFamily: "Times-Bold",
    textAlign: "center",
    marginBottom: 24,
    letterSpacing: 1,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Times-Bold",
    marginTop: 16,
    marginBottom: 6,
  },
  paragraph: {
    marginBottom: 8,
    textAlign: "justify",
  },
  signatureArea: {
    marginTop: 48,
  },
  signatureRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  signatureColumn: {
    width: "45%",
  },
  signatureLabel: {
    fontSize: 11,
    fontFamily: "Times-Bold",
    marginBottom: 24,
  },
  signatureLine: {
    fontSize: 10,
    marginTop: 4,
    marginBottom: 2,
  },
  pageNumber: {
    position: "absolute",
    fontSize: 9,
    bottom: 36,
    left: 0,
    right: 0,
    textAlign: "center",
    color: "#666666",
  },
});

export function NDAPdfDocument({ values }: { values: NDAFormValues }) {
  const template = mutualNDATemplate;

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>{template.title}</Text>

        {template.sections.map((section) => (
          <View key={section.id} wrap={false}>
            {section.title && (
              <Text style={styles.sectionTitle}>{section.title}</Text>
            )}
            <Text style={styles.paragraph}>
              {interpolateTemplate(section.content, values)}
            </Text>
          </View>
        ))}

        <View style={styles.signatureArea}>
          <Text style={{ fontSize: 11, fontFamily: "Times-Bold", marginBottom: 12, textAlign: "center" }}>
            IN WITNESS WHEREOF, the Parties have executed this Agreement as of the Effective Date.
          </Text>
          <View style={styles.signatureRow}>
            {(["partyA", "partyB"] as const).map((party) => {
              const block = template.signatureBlock[party];
              return (
                <View key={party} style={styles.signatureColumn}>
                  <Text style={styles.signatureLabel}>
                    {interpolateTemplate(block.label, values)}
                  </Text>
                  <Text style={styles.signatureLine}>{block.signatureLine}</Text>
                  <Text style={styles.signatureLine}>
                    {interpolateTemplate(block.nameLine, values)}
                  </Text>
                  <Text style={styles.signatureLine}>
                    {interpolateTemplate(block.titleLine, values)}
                  </Text>
                  <Text style={styles.signatureLine}>{block.dateLine}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <Text
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) =>
            `Page ${pageNumber} of ${totalPages}`
          }
          fixed
        />
      </Page>
    </Document>
  );
}
