export const COMPANY = {
  name: "Zora Labs, Inc.",
  defaultAddress: "",
  defaultSignatory: "",
  defaultTitle: "General Counsel",
} as const;

export const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado",
  "Connecticut", "Delaware", "District of Columbia", "Florida", "Georgia",
  "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky",
  "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota",
  "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire",
  "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota",
  "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island",
  "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont",
  "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming",
] as const;

export const CONFIDENTIALITY_PERIODS = [
  { label: "1 year", value: 12 },
  { label: "2 years", value: 24 },
  { label: "3 years", value: 36 },
  { label: "5 years", value: 60 },
] as const;

export const DOCUMENT_STATUSES = {
  draft: { label: "Draft", color: "bg-gray-100 text-gray-700" },
  finalized: { label: "Finalized", color: "bg-blue-100 text-blue-700" },
  sent: { label: "Sent", color: "bg-yellow-100 text-yellow-700" },
  signed: { label: "Signed", color: "bg-green-100 text-green-700" },
  expired: { label: "Expired", color: "bg-red-100 text-red-700" },
} as const;
