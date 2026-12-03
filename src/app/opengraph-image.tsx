import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Ledgerfy — Simple GST Billing, E-Way Bill & Accounting Software India";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #0b162c 0%, #1e293b 55%, #064e3b 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <div
            style={{
              width: "76px",
              height: "76px",
              borderRadius: "20px",
              background: "linear-gradient(135deg, #4F46E5 0%, #2563EB 48%, #10B981 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "44px",
              fontWeight: 900,
              color: "#ffffff",
            }}
          >
            L
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: "48px", fontWeight: 900, letterSpacing: "-1px" }}>
              <span>Ledger</span>
              <span style={{ color: "#10B981" }}>fy</span>
            </div>
            <div style={{ fontSize: "18px", color: "#94a3b8", letterSpacing: "4px", fontWeight: 700 }}>
              SIMPLE GST BILLING · LEDGERFY.IN
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "960px" }}>
          <div style={{ fontSize: "54px", fontWeight: 800, lineHeight: 1.15 }}>
            India&apos;s Fastest GST Billing, E-Way Bill &amp; Accounting OS
          </div>
          <div style={{ fontSize: "26px", color: "#cbd5e1", lineHeight: 1.4 }}>
            Sales · Purchases (ITC) · Inventory · Daily Cashbook · GSTR-1/3B · WhatsApp UPI Links
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div
            style={{
              padding: "14px 28px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #4F46E5 0%, #10B981 100%)",
              fontSize: "24px",
              fontWeight: 800,
            }}
          >
            Starts Free · Paid from ₹99/mo (50% Cheaper)
          </div>
          <div style={{ fontSize: "22px", color: "#34d399", fontWeight: 700 }}>https://ledgerfy.in</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
