import type { Metadata } from "next";

// The page is a Client Component, so its metadata lives here.
export const metadata: Metadata = { title: "Enquiry Tracker | SAR Logistics Dashboard" };

export default function EnquiriesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
