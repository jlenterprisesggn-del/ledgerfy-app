import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://ledgerfy.in"),
  title: {
    default: "Ledgerfy — Best GST Billing, E-Way Bill & Accounting Software India (₹99/mo)",
    template: "%s | Ledgerfy — Simple GST Billing India",
  },
  description:
    "Ledgerfy.in is India's simplest, most affordable cloud GST billing, E-Way Bill, inventory, purchase ITC & daily cashbook software starting at ₹0/mo (50% cheaper than Vyapar & myBillBook). Auto GSTIN fetch, A4 & 80mm thermal POS, WhatsApp UPI links & GSTR-1/3B.",
  keywords: [
    "GST billing software India",
    "free GST billing software",
    "best GST invoicing app India",
    "E-Way bill generating software",
    "cheapest GST billing software India",
    "Vyapar alternative",
    "myBillBook alternative",
    "Tally cloud alternative",
    "Zoho Books alternative India",
    "GSTR-1 GSTR-3B software",
    "GSTIN search and auto fill",
    "purchase bill ITC software",
    "inventory and stock management India",
    "daily cashbook and expense tracker",
    "party khata ledger software",
    "80mm thermal POS billing software",
    "WhatsApp invoice and UPI payment link",
    "small business accounting software India",
    "B2B wholesale billing software",
    "CA monthly GST export software",
    "Ledgerfy",
    "ledgerfy.in",
  ],
  authors: [{ name: "Ledgerfy", url: "https://ledgerfy.in" }],
  creator: "Ledgerfy",
  publisher: "Ledgerfy",
  alternates: {
    canonical: "https://ledgerfy.in",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://ledgerfy.in",
    siteName: "Ledgerfy",
    title: "Ledgerfy — Simple GST Billing, E-Way Bill & Accounting Software India",
    description:
      "Create GST invoices, fetch party GSTINs, record purchases (ITC), track daily cash & stock, and generate Rule 138 E-Way Bills — starting at ₹0/mo (50% cheaper than Vyapar & myBillBook).",
  },
  twitter: {
    card: "summary_large_image",
    title: "Ledgerfy — Simple GST Billing & E-Way Bill Software (₹99/mo)",
    description:
      "All-in-one Indian GST billing, E-Way Bill, Purchase ITC, Stock & Daily Cashbook OS. Starts free at ledgerfy.in.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "Business Software",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
