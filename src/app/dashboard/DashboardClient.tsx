"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GST_STATES, getApplicableEwbLimit } from "@/lib/gst/validators";
import { fmtINR, getStateLabel, numberToIndianWords } from "@/lib/gst/formatters";
import PrintPreviewModal from "@/components/dashboard/PrintPreviewModal";
import LedgerfyLogo from "@/components/LedgerfyLogo";

type ViewName = "overview" | "new-invoice" | "invoices" | "eway-bills" | "gst-reports" | "masters" | "settings";

interface LineDraft {
  itemId: string;
  description: string;
  hsnSac: string;
  qty: number;
  unit: string;
  rate: number;
  discountPct: number;
  gstRate: 0 | 5 | 12 | 18 | 28;
}

interface Props {
  userEmail: string;
  initialOrg: Record<string, any>;
  initialInvoices: any[];
  initialEwbs: any[];
  initialItems: any[];
  initialParties: any[];
}

export default function DashboardClient({
  userEmail,
  initialOrg,
  initialInvoices,
  initialEwbs,
  initialItems,
  initialParties,
}: Props) {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();

  const [view, setView] = useState<ViewName>("overview");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [org, setOrg] = useState(initialOrg);
  const [invoices, setInvoices] = useState<any[]>(initialInvoices);
  const [ewbs, setEwbs] = useState<any[]>(initialEwbs);
  const [items, setItems] = useState<any[]>(initialItems);
  const [parties, setParties] = useState<any[]>(initialParties);
  const [toast, setToast] = useState("");
  const [staffPrivacyMode, setStaffPrivacyMode] = useState(false);

  // Tally-speed global keyboard shortcuts (Alt+N: New Invoice, Alt+E: E-Way Bill, Alt+L: Ledger)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "n") { e.preventDefault(); setView("new-invoice"); }
      if (k === "l") { e.preventDefault(); setView("invoices"); }
      if (k === "e") { e.preventDefault(); setEwbTab("new"); setView("eway-bills"); }
      if (k === "o") { e.preventDefault(); setView("overview"); }
      if (k === "a" && view === "new-invoice") {
        e.preventDefault();
        setLines((p) => [...p, { itemId: "", description: "", hsnSac: "4802", qty: 1, unit: "PCS", rate: 0, discountPct: 0, gstRate: 18 }]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [view]);

  function shareInvoiceOnWhatsApp(inv: any) {
    const balance = Math.max(0, (Number(inv.grand_total) || 0) - (Number(inv.paid_amount) || 0));
    const linesText = [
      `*${org.name}* — GST ${inv.doc_type}`,
      `Invoice No: *${inv.invoice_number}*`,
      `Date: ${inv.invoice_date}`,
      `Buyer: ${inv.buyer_name}`,
      `Total Amount: *${fmtINR(inv.grand_total)}*`,
      balance > 0.5 ? `Balance Due: *${fmtINR(balance)}*` : `Status: *PAID*`,
      inv.ewb_no ? `E-Way Bill No: *${inv.ewb_no}*` : null,
      org.upi_id && balance > 0.5 ? `Pay via UPI: ${org.upi_id}` : null,
      `Powered by Ledgerfy.in`,
    ].filter(Boolean).join("\n");
    const rawPhone = String(inv.buyer_phone || "").replace(/\D/g, "");
    const phone = rawPhone.length === 10 ? "91" + rawPhone : rawPhone;
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(linesText)}`
      : `https://wa.me/?text=${encodeURIComponent(linesText)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function duplicateInvoiceToStudio(inv: any) {
    setDocType((inv.doc_type as any) || "Tax Invoice");
    setInvDate(new Date().toISOString().slice(0, 10));
    setDueDate(new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
    setPoNumber("");
    setBuyerName(inv.buyer_name || "");
    setBuyerGstin(inv.buyer_gstin || "");
    setBuyerState(inv.buyer_state_code || org.state_code || "06");
    setBuyerPhone(inv.buyer_phone || "");
    setBuyerPin(inv.buyer_pincode || "122001");
    setBuyerAddr(inv.buyer_address || "");
    setFreight(Number(inv.freight_amount) || 0);
    setFreightGst(Number(inv.freight_gst_rate) || 18);
    setPayStatus("Unpaid");
    setPaidAmt(0);
    setLines(
      (inv.invoice_items || []).length > 0
        ? inv.invoice_items.map((it: any) => ({
            itemId: it.item_id || "",
            description: it.description,
            hsnSac: it.hsn_sac,
            qty: Number(it.qty),
            unit: it.unit || "PCS",
            rate: Number(it.rate),
            discountPct: Number(it.discount_pct) || 0,
            gstRate: Number(it.gst_rate) as any,
          }))
        : [{ itemId: "", description: "", hsnSac: "4802", qty: 1, unit: "PCS", rate: 0, discountPct: 0, gstRate: 18 }]
    );
    setView("new-invoice");
    notify(`Loaded items from ${inv.invoice_number} for quick repeat billing`);
  }


  // Preview Modal
  const [previewMode, setPreviewMode] = useState<"invoice" | "ewb" | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);

  // Invoice Studio State
  const [docType, setDocType] = useState<"Tax Invoice" | "Bill of Supply" | "Delivery Challan" | "Proforma Invoice" | "Credit Note">("Tax Invoice");
  const [invDate, setInvDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
  const [poNumber, setPoNumber] = useState("");
  const [roundOffEnabled, setRoundOffEnabled] = useState(true);
  const [buyerGstin, setBuyerGstin] = useState("");
  const [buyerName, setBuyerName] = useState("");

  // Live Party Outstanding Balance (visible right inside Invoice Studio)
  const selectedBuyerOutstanding = useMemo(() => {
    const key = (buyerGstin || buyerName).trim().toLowerCase();
    if (!key) return { amount: 0, count: 0 };
    let amount = 0, count = 0;
    invoices.forEach((inv) => {
      const match =
        (buyerGstin && inv.buyer_gstin && inv.buyer_gstin.toLowerCase() === buyerGstin.trim().toLowerCase()) ||
        (buyerName && inv.buyer_name && inv.buyer_name.toLowerCase() === buyerName.trim().toLowerCase());
      if (match) {
        const bal = Math.max(0, (Number(inv.grand_total) || 0) - (Number(inv.paid_amount) || 0));
        if (bal > 0.5) { amount += bal; count++; }
      }
    });
    return { amount, count };
  }, [buyerGstin, buyerName, invoices]);
  const [buyerState, setBuyerState] = useState<string>(org.state_code || "06");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerPin, setBuyerPin] = useState("122001");
  const [buyerAddr, setBuyerAddr] = useState("");
  const [freight, setFreight] = useState(0);
  const [freightGst, setFreightGst] = useState(18);
  const [payStatus, setPayStatus] = useState<"Unpaid" | "Partial" | "Paid">("Unpaid");
  const [paidAmt, setPaidAmt] = useState(0);
  const [payRef, setPayRef] = useState("");
  const [invNotes, setInvNotes] = useState(org.default_terms || "");
  const [lines, setLines] = useState<LineDraft[]>([
    { itemId: "", description: "", hsnSac: "4802", qty: 1, unit: "PCS", rate: 0, discountPct: 0, gstRate: 18 },
  ]);
  const [savingInv, setSavingInv] = useState(false);

  // Ledger filters & Payment modal
  const [invSearch, setInvSearch] = useState("");
  const [invPayFilter, setInvPayFilter] = useState("all");
  const [payModalInv, setPayModalInv] = useState<any>(null);
  const [payInputAmt, setPayInputAmt] = useState(0);
  const [payInputRef, setPayInputRef] = useState("");

  // E-Way Bill Center State
  const [ewbTab, setEwbTab] = useState<"list" | "new">("list");
  const [ewbInvId, setEwbInvId] = useState("");
  const [ewbVehNo, setEwbVehNo] = useState("HR26DK4521");
  const [ewbVehType, setEwbVehType] = useState<"R" | "O">("R");
  const [ewbMode, setEwbMode] = useState<"1" | "2" | "3" | "4">("1");
  const [ewbDist, setEwbDist] = useState(45);
  const [ewbTransName, setEwbTransName] = useState("");
  const [ewbLrNo, setEwbLrNo] = useState("");
  const [generatingEwb, setGeneratingEwb] = useState(false);

  // Reports State
  const [repTab, setRepTab] = useState<"b2b" | "b2c" | "hsn">("b2b");

  // Masters State & Modals
  const [masterTab, setMasterTab] = useState<"items" | "parties">("items");
  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [pName, setPName] = useState("");
  const [pGstin, setPGstin] = useState("");
  const [pState, setPState] = useState(org.state_code || "06");
  const [pPhone, setPPhone] = useState("");
  const [pPin, setPPin] = useState("");
  const [pAddr, setPAddr] = useState("");
  const [pLookupMsg, setPLookupMsg] = useState("");

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [iName, setIName] = useState("");
  const [iCat, setICat] = useState("Stationery");
  const [iHsn, setIHsn] = useState("");
  const [iUnit, setIUnit] = useState("PCS");
  const [iRate, setIRate] = useState(0);
  const [iGst, setIGst] = useState<0 | 5 | 12 | 18 | 28>(18);
  const [iStock, setIStock] = useState(100);

  // Settings State
  const [settingsForm, setSettingsForm] = useState({ ...org });
  const [savingSettings, setSavingSettings] = useState(false);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  // Computed KPIs
  const kpis = useMemo(() => {
    let rev = 0, cgst = 0, sgst = 0, igst = 0, pending = 0, unpaid = 0;
    const needEwb: any[] = [];
    invoices.forEach((i) => {
      if (i.doc_type === "Proforma Invoice") return;
      rev += Number(i.grand_total) || 0;
      cgst += Number(i.cgst_total) || 0;
      sgst += Number(i.sgst_total) || 0;
      igst += Number(i.igst_total) || 0;
      const bal = Math.max(0, (Number(i.grand_total) || 0) - (Number(i.paid_amount) || 0));
      if (bal > 0.5) { pending += bal; unpaid++; }
      if (i.ewb_required && !i.ewb_no) needEwb.push(i);
    });
    return {
      rev, cgst, sgst, igst, totalGst: cgst + sgst + igst, pending, unpaid,
      activeEwbs: ewbs.filter((e) => e.status === "Active").length,
      needEwb,
    };
  }, [invoices, ewbs]);

  // Live Invoice Studio Calculations
  const invCalc = useMemo(() => {
    const isInter = (org.state_code || "06") !== buyerState;
    let taxable = 0, tax = 0, ewbConsignment = 0;
    lines.forEach((l) => {
      const b = (Number(l.qty) || 0) * (Number(l.rate) || 0) * (1 - (Number(l.discountPct) || 0) / 100);
      const t = b * ((Number(l.gstRate) || 0) / 100);
      taxable += b;
      tax += t;
      if (Number(l.gstRate) > 0) ewbConsignment += b + t;
    });
    if (freight > 0) {
      const ft = freight * (freightGst / 100);
      taxable += freight;
      tax += ft;
      if (freightGst > 0) ewbConsignment += freight + ft;
    }
    const raw = taxable + tax;
    const grand = roundOffEnabled ? Math.round(raw) : Number(raw.toFixed(2));
    const limit = getApplicableEwbLimit(org.state_code || "06", buyerState);
    return {
      isInter,
      taxable,
      cgst: isInter ? 0 : tax / 2,
      sgst: isInter ? 0 : tax / 2,
      igst: isInter ? tax : 0,
      roundOff: grand - raw,
      grand,
      ewbLimit: limit,
      ewbConsignment,
      ewbRequired: docType !== "Proforma Invoice" && ewbConsignment > limit,
    };
  }, [lines, freight, freightGst, buyerState, org.state_code, roundOffEnabled, docType]);

  async function fetchGstinForBuyer() {
    const g = buyerGstin.trim().toUpperCase();
    if (g.length !== 15) { notify("Enter a 15-digit GSTIN first"); return; }
    const res = await fetch(`/api/gstin/lookup?gstin=${encodeURIComponent(g)}`);
    const json = await res.json();
    if (!res.ok) { notify(json.error || "GSTIN lookup failed"); return; }
    const d = json.data;
    setBuyerName(d.tradeName || d.legalName || buyerName);
    setBuyerState(d.stateCode || g.slice(0, 2));
    setBuyerAddr(d.address || buyerAddr);
    setBuyerPin(d.pincode || buyerPin);
    notify(`Verified & filled via ${json.source}`);
  }

  async function fetchGstinForPartyModal() {
    const g = pGstin.trim().toUpperCase();
    if (g.length !== 15) { setPLookupMsg("Enter 15-digit GSTIN"); return; }
    setPLookupMsg("Fetching from GST Portal...");
    const res = await fetch(`/api/gstin/lookup?gstin=${encodeURIComponent(g)}`);
    const json = await res.json();
    if (!res.ok) { setPLookupMsg(json.error || "Lookup failed"); return; }
    const d = json.data;
    setPName(d.tradeName || d.legalName || pName);
    setPState(d.stateCode || g.slice(0, 2));
    setPAddr(d.address || pAddr);
    setPPin(d.pincode || pPin);
    setPLookupMsg(`Verified (${d.status || "Active"}) via ${json.source}`);
  }

  async function saveInvoice(after: "list" | "print" | "ewb") {
    const validLines = lines.filter((l) => l.description.trim() && l.qty > 0);
    if (!buyerName.trim() || !buyerAddr.trim() || validLines.length === 0) {
      notify("Please enter Buyer Name, Address, and at least 1 line item");
      return;
    }
    setSavingInv(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType,
          invoiceDate: invDate,
          dueDate,
          poNumber,
          roundOffEnabled,
          buyerName,
          buyerGstin,
          buyerStateCode: buyerState,
          buyerAddress: buyerAddr,
          buyerPincode: buyerPin || "122001",
          buyerPhone,
          freightAmount: Number(freight) || 0,
          freightGstRate: Number(freightGst) || 0,
          paymentStatus: payStatus,
          paidAmount: Number(paidAmt) || 0,
          paymentRef: payRef,
          notes: invNotes,
          items: validLines,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Failed to save invoice");
      setInvoices((prev) => [json.invoice, ...prev]);
      setOrg((prev) => ({ ...prev, next_invoice_seq: (prev.next_invoice_seq || 1) + 1 }));
      notify(`Saved ${json.invoice.invoice_number}`);

      if (after === "print") {
        setPreviewMode("invoice");
        setPreviewData(json.invoice);
        setView("invoices");
      } else if (after === "ewb") {
        setEwbInvId(json.invoice.id);
        setEwbTab("new");
        setView("eway-bills");
      } else {
        setView("invoices");
      }
    } catch (err: any) {
      notify("Error: " + err.message);
    } finally {
      setSavingInv(false);
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payModalInv) return;
    const newTotalPaid = (Number(payModalInv.paid_amount) || 0) + (Number(payInputAmt) || 0);
    const res = await fetch(`/api/invoices/${payModalInv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paidAmount: newTotalPaid, paymentRef: payInputRef }),
    });
    const json = await res.json();
    if (res.ok) {
      setInvoices((prev) => prev.map((x) => (x.id === payModalInv.id ? { ...x, ...json.invoice } : x)));
      setPayModalInv(null);
      notify("Payment recorded");
    }
  }

  async function handleDeleteInvoice(id: string) {
    const res = await fetch(`/api/invoices/${id}`, { method: "DELETE" });
    if (res.ok) {
      setInvoices((prev) => prev.filter((x) => x.id !== id));
      notify("Invoice deleted");
    }
  }

  async function handleGenerateEwb(e: React.FormEvent) {
    e.preventDefault();
    if (!ewbInvId) { notify("Select an invoice first"); return; }
    setGeneratingEwb(true);
    try {
      const res = await fetch("/api/eway-bill/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: ewbInvId,
          transMode: ewbMode,
          vehicleType: ewbVehType,
          vehicleNo: ewbVehNo,
          distanceKm: Number(ewbDist),
          transporterName: ewbTransName,
          lrNo: ewbLrNo,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to generate E-Way Bill");
      setEwbs((prev) => [json.ewayBill, ...prev]);
      setInvoices((prev) => prev.map((x) => (x.id === ewbInvId ? { ...x, ewb_no: json.ewayBill.ewb_no } : x)));
      setEwbTab("list");
      setPreviewMode("ewb");
      setPreviewData(json.ewayBill);
      notify(`E-Way Bill ${json.ewayBill.ewb_no} generated`);
    } catch (err: any) {
      notify(err.message);
    } finally {
      setGeneratingEwb(false);
    }
  }

  async function handleEwbCancel(ewbId: string) {
    const res = await fetch("/api/eway-bill/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ewbId, action: "cancel", reason: "Cancelled by user" }),
    });
    const json = await res.json();
    if (res.ok) {
      setEwbs((prev) => prev.map((e) => (e.id === ewbId ? { ...e, status: "Cancelled" } : e)));
      notify("E-Way Bill cancelled");
    } else {
      notify(json.error || "Cannot cancel");
    }
  }

  async function handleSaveParty(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/parties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: pName, gstin: pGstin, stateCode: pState, phone: pPhone, address: pAddr, pincode: pPin }),
    });
    const json = await res.json();
    if (res.ok) {
      setParties((prev) => [json.party, ...prev]);
      setPartyModalOpen(false);
      setPName(""); setPGstin(""); setPPhone(""); setPAddr(""); setPPin(""); setPLookupMsg("");
      notify("Party saved to Supabase");
    } else {
      notify("Failed to save party");
    }
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: iName, category: iCat, hsnSac: iHsn, unit: iUnit, rate: Number(iRate), gstRate: iGst, stockQty: Number(iStock) }),
    });
    const json = await res.json();
    if (res.ok) {
      setItems((prev) => [json.item, ...prev]);
      setItemModalOpen(false);
      setIName(""); setIHsn(""); setIRate(0);
      notify("Item added to catalog");
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/organization", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: settingsForm.name,
          tagline: settingsForm.tagline || "",
          gstin: settingsForm.gstin,
          state_code: settingsForm.state_code,
          phone: settingsForm.phone || "",
          email: settingsForm.email || "",
          dispatch_address: settingsForm.dispatch_address || "",
          dispatch_pincode: settingsForm.dispatch_pincode || "122001",
          bank_name: settingsForm.bank_name || "",
          bank_account_no: settingsForm.bank_account_no || "",
          bank_ifsc: settingsForm.bank_ifsc || "",
          upi_id: settingsForm.upi_id || "",
          invoice_prefix: settingsForm.invoice_prefix,
          next_invoice_seq: Number(settingsForm.next_invoice_seq) || 1,
          default_terms: settingsForm.default_terms || "",
        }),
      });
      const json = await res.json();
      if (res.ok) { setOrg(json.org); notify("Settings saved"); }
      else notify("Error saving settings");
    } finally {
      setSavingSettings(false);
    }
  }

  const hsnSummary = useMemo(() => {
    const map: Record<string, { hsn: string; rate: number; qty: number; taxable: number; cgst: number; sgst: number; igst: number }> = {};
    invoices.filter((i) => i.doc_type !== "Proforma Invoice").forEach((inv) => {
      (inv.invoice_items || []).forEach((it: any) => {
        const k = `${it.hsn_sac}|${it.gst_rate}`;
        if (!map[k]) map[k] = { hsn: it.hsn_sac, rate: Number(it.gst_rate), qty: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
        map[k].qty += Number(it.qty);
        map[k].taxable += Number(it.taxable_value);
        if (inv.is_inter_state) map[k].igst += Number(it.tax_amount);
        else { map[k].cgst += Number(it.tax_amount) / 2; map[k].sgst += Number(it.tax_amount) / 2; }
      });
    });
    return Object.values(map);
  }, [invoices]);

  function downloadFile(name: string, content: string, mime: string) {
    const b = new Blob([content], { type: mime });
    const u = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(u);
  }

  const navItems: { id: ViewName; label: string; group: string; badge?: number }[] = [
    { id: "overview", label: "Overview", group: "Workspace" },
    { id: "new-invoice", label: "Invoice Studio", group: "Workspace" },
    { id: "invoices", label: "Sales & Ledger", group: "Workspace", badge: invoices.length },
    { id: "eway-bills", label: "E-Way Bills", group: "Compliance", badge: kpis.activeEwbs },
    { id: "gst-reports", label: "GSTR-1 & HSN", group: "Compliance" },
    { id: "masters", label: "Items & Parties", group: "Directory" },
    { id: "settings", label: "Business Settings", group: "Directory" },
  ];

  const filteredInvoices = invoices.filter((i) => {
    const q = invSearch.toLowerCase();
    const matchQ = !q || i.invoice_number.toLowerCase().includes(q) || i.buyer_name.toLowerCase().includes(q) || (i.buyer_gstin || "").toLowerCase().includes(q);
    const matchP = invPayFilter === "all" || i.payment_status === invPayFilter;
    return matchQ && matchP;
  });

  return (
    <div className="min-h-screen bg-[#f6f8fa] text-ink-900">
      {/* Top Frosted SaaS Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-ink-200/80">
        <div className="max-w-[1520px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setDrawerOpen(!drawerOpen)} className="lg:hidden p-2 rounded-xl border border-ink-200 text-xs font-bold">
              Menu
            </button>
            <LedgerfyLogo variant="light" size="sm" showTagline />
          </div>

          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-ink-100/80 border border-ink-200 text-xs">
            <span className="w-2 h-2 rounded-full bg-brand-500" />
            <span className="font-bold text-ink-800">{org.name}</span>
            <span className="text-ink-400">·</span>
            <span className="font-mono text-ink-600 text-[11px]">{org.gstin}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white text-brand-700 font-bold text-[10px] border border-ink-200">FY 26-27</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStaffPrivacyMode((v) => !v);
                notify(!staffPrivacyMode ? "Staff Mode ON: Revenue & Settings hidden" : "Owner Mode ON: Full access restored");
              }}
              className={`hidden md:inline-flex px-3 py-2 rounded-xl border text-xs font-bold transition ${
                staffPrivacyMode
                  ? "bg-amber-50 border-amber-300 text-amber-900"
                  : "bg-white border-ink-200 text-ink-600 hover:bg-ink-50"
              }`}
              title="Hide revenue totals & business settings when billing staff use the desk"
            >
              {staffPrivacyMode ? "Staff Mode (Protected)" : "Owner Mode"}
            </button>
            <button
              type="button"
              onClick={() => { setEwbTab("new"); setView("eway-bills"); }}
              className="hidden sm:inline-flex px-3 py-2 rounded-xl border border-ink-200 bg-white hover:bg-ink-50 text-xs font-bold text-ink-800"
            >
              + E-Way Bill
            </button>
            <button
              type="button"
              onClick={() => setView("new-invoice")}
              className="px-3.5 py-2 rounded-xl bg-ledgerfy-gradient bg-ledgerfy-gradient-hover text-white text-xs font-bold shadow-sm"
            >
              + New Invoice
            </button>
            <button type="button" onClick={handleSignOut} className="px-3 py-2 rounded-xl border border-ink-200 text-xs font-semibold text-ink-600 hover:bg-ink-100">
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1520px] mx-auto flex min-h-[calc(100vh-4rem)]">
        {/* Sidebar Rail */}
        <aside className={`fixed lg:sticky top-16 left-0 z-40 h-[calc(100vh-4rem)] w-60 bg-white border-r border-ink-200/80 p-3 flex flex-col justify-between transition-transform lg:translate-x-0 ${drawerOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="space-y-4 overflow-y-auto">
            {["Workspace", "Compliance", "Directory"].map((grp) => (
              <div key={grp}>
                <div className="px-3 mb-1 text-[10px] font-bold uppercase tracking-wider text-ink-400">{grp}</div>
                <div className="space-y-1">
                  {navItems.filter((n) => n.group === grp).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => { setView(n.id); setDrawerOpen(false); }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition ${
                        view === n.id
                          ? "bg-indigoBrand-50 text-indigoBrand-700 font-bold ring-1 ring-indigoBrand-100"
                          : "text-ink-600 font-medium hover:bg-ink-50"
                      }`}
                    >
                      <span>{n.label}</span>
                      {n.badge !== undefined && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-ink-100 text-ink-700">{n.badge}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-ink-900 p-3 text-white text-[11px] space-y-1">
            <div className="font-bold text-brand-400">Signed in as</div>
            <div className="truncate text-slate-300">{userEmail}</div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 lg:p-6 space-y-6">
          {/* ==================== 1. OVERVIEW ==================== */}
          {view === "overview" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-extrabold text-ink-900 tracking-tight">Financial &amp; GST Overview</h1>
                <p className="text-xs text-ink-600">Live PostgreSQL ledger for {org.name} · Rule 138 E-Way Bill monitoring</p>
              </div>

              {kpis.needEwb.length > 0 && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-amber-950">{kpis.needEwb.length} Invoice(s) Pending E-Way Bill</div>
                    <div className="text-xs text-amber-800">{kpis.needEwb.map((x) => x.invoice_number).join(", ")} exceeded the GST consignment threshold.</div>
                  </div>
                  <button type="button" onClick={() => { setEwbInvId(kpis.needEwb[0].id); setEwbTab("new"); setView("eway-bills"); }} className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold shrink-0">
                    Generate EWB &rarr;
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-ink-200 p-5 shadow-sm">
                  <div className="text-xs font-semibold text-ink-400">Total Billed Value</div>
                  <div className="text-2xl font-extrabold text-ink-900 mt-2">{staffPrivacyMode ? "••••••" : fmtINR(kpis.rev)}</div>
                  <div className="text-[11px] text-ink-400 mt-1">{invoices.length} invoices recorded</div>
                </div>
                <div className="bg-white rounded-2xl border border-ink-200 p-5 shadow-sm">
                  <div className="text-xs font-semibold text-ink-400">GST Output Tax</div>
                  <div className="text-2xl font-extrabold text-ink-900 mt-2">{staffPrivacyMode ? "••••••" : fmtINR(kpis.totalGst)}</div>
                  <div className="text-[11px] text-ink-400 mt-1">C {fmtINR(kpis.cgst)} · S {fmtINR(kpis.sgst)} · I {fmtINR(kpis.igst)}</div>
                </div>
                <div className="bg-white rounded-2xl border border-ink-200 p-5 shadow-sm">
                  <div className="text-xs font-semibold text-ink-400">Pending Receivables</div>
                  <div className="text-2xl font-extrabold text-rose-600 mt-2">{fmtINR(kpis.pending)}</div>
                  <div className="text-[11px] text-ink-400 mt-1">{kpis.unpaid} unpaid / partial bills</div>
                </div>
                <div className="bg-white rounded-2xl border border-ink-200 p-5 shadow-sm">
                  <div className="text-xs font-semibold text-ink-400">Active E-Way Bills</div>
                  <div className="text-2xl font-extrabold text-brand-700 mt-2">{kpis.activeEwbs}</div>
                  <div className="text-[11px] text-ink-400 mt-1">{kpis.needEwb.length} pending dispatch</div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-ink-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-ink-100 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-ink-900">Recent GST Invoices</h2>
                  <button type="button" onClick={() => setView("invoices")} className="text-xs font-bold text-brand-700 hover:underline">View All &rarr;</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-ink-50 text-ink-400 uppercase border-b border-ink-200">
                      <tr><th className="px-4 py-3">Invoice #</th><th className="px-4 py-3">Buyer</th><th className="px-4 py-3">Regime</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3">E-Way Bill</th><th className="px-4 py-3 text-right">Print</th></tr>
                    </thead>
                    <tbody className="divide-y divide-ink-100">
                      {invoices.slice(0, 6).map((inv) => (
                        <tr key={inv.id} className="hover:bg-ink-50/70">
                          <td className="px-4 py-3 font-mono font-bold">{inv.invoice_number}<div className="text-[10px] text-ink-400 font-sans">{inv.invoice_date}</div></td>
                          <td className="px-4 py-3 font-semibold">{inv.buyer_name}</td>
                          <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded text-[10px] font-bold ${inv.is_inter_state ? "bg-sky-50 text-sky-700" : "bg-brand-50 text-brand-700"}`}>{inv.is_inter_state ? "IGST" : "CGST+SGST"}</span></td>
                          <td className="px-4 py-3 text-right font-mono font-bold">{fmtINR(inv.grand_total)}</td>
                          <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${inv.payment_status === "Paid" ? "bg-brand-50 text-brand-700" : inv.payment_status === "Partial" ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-700"}`}>{inv.payment_status}</span></td>
                          <td className="px-4 py-3">{inv.ewb_no ? <span className="font-mono font-bold text-brand-700">{inv.ewb_no}</span> : inv.ewb_required ? <span className="text-amber-700 font-bold">Required</span> : <span className="text-ink-400">Optional</span>}</td>
                          <td className="px-4 py-3 text-right"><button type="button" onClick={() => { setPreviewMode("invoice"); setPreviewData(inv); }} className="text-brand-700 font-bold hover:underline">A4 PDF</button></td>
                        </tr>
                      ))}
                      {invoices.length === 0 && (
                        <tr><td colSpan={7} className="px-4 py-10 text-center text-ink-400">No invoices yet — click <strong>+ New Invoice</strong> to create your first GST bill.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. INVOICE STUDIO ==================== */}
          {view === "new-invoice" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-extrabold text-ink-900 tracking-tight">Invoice Studio</h1>
                  <p className="text-xs text-ink-600">
                    Next Invoice: <strong className="font-mono">{org.invoice_prefix}{String(org.next_invoice_seq).padStart(4, "0")}</strong>
                    <span className="hidden sm:inline text-ink-400 ml-2">· Shortcuts: Alt+N New · Alt+A Add Row · Alt+E E-Way Bill</span>
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${invCalc.isInter ? "bg-sky-50 text-sky-700 border border-sky-200" : "bg-brand-50 text-brand-700 border border-brand-200"}`}>
                  {invCalc.isInter ? "INTER-STATE (IGST)" : "INTRA-STATE (CGST + SGST)"}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-4 bg-white rounded-2xl border border-ink-200 p-5 space-y-3">
                  <h2 className="text-xs font-bold uppercase text-ink-400">1. Document Details</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-ink-600 mb-1">Doc Type</label>
                      <select value={docType} onChange={(e) => setDocType(e.target.value as any)} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs">
                        <option value="Tax Invoice">Tax Invoice</option>
                        <option value="Bill of Supply">Bill of Supply</option>
                        <option value="Delivery Challan">Delivery Challan</option>
                        <option value="Proforma Invoice">Proforma Invoice</option>
                        <option value="Credit Note">Credit Note</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-ink-600 mb-1">Buyer PO #</label>
                      <input type="text" value={poNumber} onChange={(e) => setPoNumber(e.target.value)} placeholder="PO-2026-..." className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Invoice Date</label><input type="date" value={invDate} onChange={(e) => setInvDate(e.target.value)} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs" /></div>
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Due Date</label><input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs" /></div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-ink-600 pt-1 cursor-pointer">
                    <input type="checkbox" checked={roundOffEnabled} onChange={(e) => setRoundOffEnabled(e.target.checked)} className="rounded text-brand-600" />
                    <span>Auto Round-Off to Nearest ₹1</span>
                  </label>
                </div>

                <div className="lg:col-span-8 bg-white rounded-2xl border border-ink-200 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xs font-bold uppercase text-ink-400">2. Buyer &amp; GSTIN Auto-Fetch</h2>
                      {selectedBuyerOutstanding.count > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                          Outstanding Due: {fmtINR(selectedBuyerOutstanding.amount)} ({selectedBuyerOutstanding.count} bill{selectedBuyerOutstanding.count > 1 ? "s" : ""})
                        </span>
                      )}
                    </div>
                    <select
                      onChange={(e) => {
                        const p = parties.find((x) => x.id === e.target.value);
                        if (!p) return;
                        setBuyerName(p.name); setBuyerGstin(p.gstin || ""); setBuyerState(p.state_code); setBuyerPhone(p.phone || ""); setBuyerPin(p.pincode); setBuyerAddr(p.address);
                      }}
                      className="rounded-xl border border-ink-200 px-2.5 py-1.5 text-xs bg-ink-50"
                    >
                      <option value="">-- Pick Saved Party --</option>
                      {parties.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.state_code})</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-semibold text-ink-600 mb-1">Buyer GSTIN</label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          maxLength={15}
                          value={buyerGstin}
                          onChange={(e) => {
                            const v = e.target.value.toUpperCase();
                            setBuyerGstin(v);
                            if (v.length >= 2 && GST_STATES.some((s) => s.code === v.slice(0, 2))) setBuyerState(v.slice(0, 2));
                          }}
                          placeholder="07AAACI8921D1Z2"
                          className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs font-mono uppercase"
                        />
                        <button type="button" onClick={fetchGstinForBuyer} className="px-3 py-2 rounded-xl bg-ink-900 text-white text-xs font-bold shrink-0">Fetch</button>
                      </div>
                    </div>
                    <div className="sm:col-span-7">
                      <label className="block text-[11px] font-semibold text-ink-600 mb-1">Buyer Legal / Trade Name *</label>
                      <input type="text" value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-ink-600 mb-1">Place of Supply *</label>
                      <select value={buyerState} onChange={(e) => setBuyerState(e.target.value)} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs">
                        {GST_STATES.map((s) => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}
                      </select>
                    </div>
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Phone</label><input type="text" value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs" /></div>
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Pincode *</label><input type="text" maxLength={6} value={buyerPin} onChange={(e) => setBuyerPin(e.target.value)} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs font-mono" /></div>
                  </div>
                  <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Address *</label><input type="text" value={buyerAddr} onChange={(e) => setBuyerAddr(e.target.value)} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs" /></div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="bg-white rounded-2xl border border-ink-200 overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 border-b border-ink-100 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase text-ink-400">3. Line Items &amp; HSN/SAC Slabs</h2>
                  <button type="button" onClick={() => setLines((p) => [...p, { itemId: "", description: "", hsnSac: "4802", qty: 1, unit: "PCS", rate: 0, discountPct: 0, gstRate: 18 }])} className="px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-bold">
                    + Add Row
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[820px]">
                    <thead className="bg-ink-50 text-ink-400 uppercase border-b border-ink-200">
                      <tr><th className="p-3 w-8">#</th><th className="p-3 min-w-[230px]">Item</th><th className="p-2 w-24">HSN</th><th className="p-2 w-20 text-right">Qty</th><th className="p-2 w-20">Unit</th><th className="p-2 w-28 text-right">Rate</th><th className="p-2 w-20 text-right">Disc%</th><th className="p-2 w-24">GST%</th><th className="p-3 w-28 text-right">Total</th><th className="p-2 w-12"></th></tr>
                    </thead>
                    <tbody className="divide-y divide-ink-100">
                      {lines.map((l, idx) => {
                        const base = l.qty * l.rate * (1 - l.discountPct / 100);
                        const tot = base * (1 + l.gstRate / 100);
                        return (
                          <tr key={idx}>
                            <td className="p-3 text-ink-400 font-mono">{idx + 1}</td>
                            <td className="p-2 space-y-1">
                              <select
                                value={l.itemId}
                                onChange={(e) => {
                                  const it = items.find((x) => x.id === e.target.value);
                                  if (!it) return;
                                  setLines((prev) => prev.map((r, i) => (i === idx ? { ...r, itemId: it.id, description: it.name, hsnSac: it.hsn_sac, unit: it.unit, rate: Number(it.rate), gstRate: Number(it.gst_rate) as any } : r)));
                                }}
                                className="w-full rounded-lg border border-ink-200 bg-ink-50 px-2 py-1 text-[11px]"
                              >
                                <option value="">-- Pick Catalog Item --</option>
                                {items.map((it) => <option key={it.id} value={it.id}>{it.name} (₹{it.rate} · {it.gst_rate}%)</option>)}
                              </select>
                              <input type="text" value={l.description} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r)))} placeholder="Item description *" className="w-full rounded-lg border border-ink-200 px-2 py-1 text-xs" />
                            </td>
                            <td className="p-2"><input type="text" value={l.hsnSac} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, hsnSac: e.target.value } : r)))} className="w-full rounded-lg border border-ink-200 px-2 py-1.5 text-xs font-mono" /></td>
                            <td className="p-2"><input type="number" min={0.01} step="any" value={l.qty} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, qty: Number(e.target.value) } : r)))} className="w-full rounded-lg border border-ink-200 px-2 py-1.5 text-xs text-right font-mono" /></td>
                            <td className="p-2"><input type="text" value={l.unit} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, unit: e.target.value } : r)))} className="w-full rounded-lg border border-ink-200 px-2 py-1.5 text-xs uppercase" /></td>
                            <td className="p-2"><input type="number" min={0} step="0.01" value={l.rate} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, rate: Number(e.target.value) } : r)))} className="w-full rounded-lg border border-ink-200 px-2 py-1.5 text-xs text-right font-mono" /></td>
                            <td className="p-2"><input type="number" min={0} max={100} value={l.discountPct} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, discountPct: Number(e.target.value) } : r)))} className="w-full rounded-lg border border-ink-200 px-2 py-1.5 text-xs text-right font-mono" /></td>
                            <td className="p-2">
                              <select value={l.gstRate} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, gstRate: Number(e.target.value) as any } : r)))} className="w-full rounded-lg border border-ink-200 px-1.5 py-1.5 text-xs font-mono">
                                {[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}
                              </select>
                            </td>
                            <td className="p-3 text-right font-mono font-bold">{fmtINR(tot)}</td>
                            <td className="p-2 text-center">
                              {lines.length > 1 && (
                                <button type="button" onClick={() => setLines((p) => p.filter((_, i) => i !== idx))} className="text-rose-600 text-xs font-bold">Del</button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Rule 138 Live Banner */}
              <div className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${invCalc.ewbRequired ? "bg-amber-50 border-amber-300" : "bg-brand-50/70 border-brand-200"}`}>
                <div>
                  <div className="text-xs font-bold">{invCalc.ewbRequired ? "E-Way Bill Mandatory (Rule 138 CGST)" : "E-Way Bill Not Mandatory"}</div>
                  <div className="text-[11px] text-ink-600">Taxable consignment: {fmtINR(invCalc.ewbConsignment)} · Applicable limit: {fmtINR(invCalc.ewbLimit)}</div>
                </div>
                <span className="text-xs font-mono font-bold px-3 py-1 rounded-xl bg-white border border-ink-200">Limit {fmtINR(invCalc.ewbLimit)}</span>
              </div>

              {/* Totals & Save */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-ink-200 p-5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Freight (₹)</label><input type="number" min={0} value={freight} onChange={(e) => setFreight(Number(e.target.value))} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs font-mono" /></div>
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Freight GST%</label><select value={freightGst} onChange={(e) => setFreightGst(Number(e.target.value))} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs"><option value={0}>0%</option><option value={5}>5%</option><option value={12}>12%</option><option value={18}>18%</option></select></div>
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Payment</label><select value={payStatus} onChange={(e) => setPayStatus(e.target.value as any)} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs"><option value="Unpaid">Unpaid</option><option value="Partial">Partial</option><option value="Paid">Paid</option></select></div>
                  </div>
                  {payStatus !== "Unpaid" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Amount Paid (₹)</label><input type="number" value={payStatus === "Paid" ? invCalc.grand : paidAmt} onChange={(e) => setPaidAmt(Number(e.target.value))} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs font-mono" /></div>
                      <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">UTR / Mode</label><input type="text" value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="NEFT / UPI" className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs" /></div>
                    </div>
                  )}
                  <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Terms</label><textarea rows={2} value={invNotes} onChange={(e) => setInvNotes(e.target.value)} className="w-full rounded-xl border border-ink-200 px-2.5 py-2 text-xs" /></div>
                </div>

                <div className="lg:col-span-5 bg-ink-900 text-white rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-slate-300"><span>Taxable Value</span><span className="font-mono font-bold">{fmtINR(invCalc.taxable)}</span></div>
                    {invCalc.isInter ? (
                      <div className="flex justify-between text-slate-300"><span>IGST</span><span className="font-mono text-brand-200">{fmtINR(invCalc.igst)}</span></div>
                    ) : (
                      <>
                        <div className="flex justify-between text-slate-300"><span>CGST</span><span className="font-mono text-brand-200">{fmtINR(invCalc.cgst)}</span></div>
                        <div className="flex justify-between text-slate-300"><span>SGST</span><span className="font-mono text-brand-200">{fmtINR(invCalc.sgst)}</span></div>
                      </>
                    )}
                    <div className="flex justify-between pt-3 border-t border-white/15 items-baseline">
                      <span className="text-sm font-bold text-brand-200">Grand Total</span>
                      <span className="text-2xl font-extrabold font-mono">{fmtINR(invCalc.grand)}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 italic">{numberToIndianWords(invCalc.grand)}</div>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <button type="button" disabled={savingInv} onClick={() => saveInvoice("list")} className="w-full py-2.5 rounded-xl bg-ledgerfy-gradient bg-ledgerfy-gradient-hover text-white font-bold text-xs">
                      {savingInv ? "Saving..." : "Save Invoice"}
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" disabled={savingInv} onClick={() => saveInvoice("print")} className="py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs">Save &amp; Print A4</button>
                      <button type="button" disabled={savingInv} onClick={() => saveInvoice("ewb")} className="py-2 rounded-xl bg-brand-800 hover:bg-brand-700 text-brand-100 font-semibold text-xs">Save &amp; E-Way Bill</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 3. SALES & LEDGER ==================== */}
          {view === "invoices" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-extrabold text-ink-900">Sales &amp; Invoice Ledger</h1>
                <button type="button" onClick={() => {
                  let csv = "Invoice,Date,Buyer,GSTIN,Taxable,CGST,SGST,IGST,Total,Payment,EWB\n";
                  invoices.forEach((i) => { csv += `"${i.invoice_number}","${i.invoice_date}","${i.buyer_name}","${i.buyer_gstin || ""}",${i.taxable_total},${i.cgst_total},${i.sgst_total},${i.igst_total},${i.grand_total},"${i.payment_status}","${i.ewb_no || ""}"\n`; });
                  downloadFile("Ledgerfy_Invoices.csv", csv, "text/csv");
                }} className="px-3.5 py-2 rounded-xl border border-ink-200 bg-white text-xs font-bold">Export CSV</button>
              </div>
              <div className="bg-white rounded-2xl border border-ink-200 p-3.5 flex flex-wrap gap-2.5">
                <input type="text" value={invSearch} onChange={(e) => setInvSearch(e.target.value)} placeholder="Search invoice #, buyer, GSTIN..." className="flex-1 min-w-[200px] max-w-xs rounded-xl border border-ink-200 px-3 py-2 text-xs" />
                <select value={invPayFilter} onChange={(e) => setInvPayFilter(e.target.value)} className="rounded-xl border border-ink-200 px-3 py-2 text-xs">
                  <option value="all">All Status</option><option value="Paid">Paid</option><option value="Partial">Partial</option><option value="Unpaid">Unpaid</option>
                </select>
              </div>
              <div className="bg-white rounded-2xl border border-ink-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-ink-50 text-ink-400 uppercase border-b border-ink-200">
                      <tr><th className="p-3.5">Invoice #</th><th className="p-3.5">Buyer &amp; GSTIN</th><th className="p-3.5 text-right">Taxable</th><th className="p-3.5 text-right">GST</th><th className="p-3.5 text-right">Total</th><th className="p-3.5">Payment</th><th className="p-3.5">E-Way Bill</th><th className="p-3.5 text-right">Actions</th></tr>
                    </thead>
                    <tbody className="divide-y divide-ink-100">
                      {filteredInvoices.map((i) => (
                        <tr key={i.id}>
                          <td className="p-3.5 font-mono font-bold">{i.invoice_number}<div className="text-[10px] text-ink-400 font-sans">{i.invoice_date}</div></td>
                          <td className="p-3.5 font-semibold">{i.buyer_name}<div className="text-[10px] font-mono text-ink-400">{i.buyer_gstin || "B2C"}</div></td>
                          <td className="p-3.5 text-right font-mono">{fmtINR(i.taxable_total)}</td>
                          <td className="p-3.5 text-right font-mono">{fmtINR(Number(i.cgst_total) + Number(i.sgst_total) + Number(i.igst_total))}</td>
                          <td className="p-3.5 text-right font-mono font-bold">{fmtINR(i.grand_total)}</td>
                          <td className="p-3.5">
                            <span className="font-bold">{i.payment_status}</span>
                            {i.payment_status !== "Paid" && (
                              <div><button type="button" onClick={() => { setPayModalInv(i); setPayInputAmt(Math.max(0, Number(i.grand_total) - Number(i.paid_amount))); }} className="text-[10px] text-brand-700 font-bold hover:underline">+ Record Pay</button></div>
                            )}
                          </td>
                          <td className="p-3.5">
                            {i.ewb_no ? (
                              <button type="button" onClick={() => { const e = ewbs.find((x) => x.ewb_no === i.ewb_no); if (e) { setPreviewMode("ewb"); setPreviewData(e); } }} className="font-mono font-bold text-brand-700 underline">{i.ewb_no}</button>
                            ) : (
                              <button type="button" onClick={() => { setEwbInvId(i.id); setEwbTab("new"); setView("eway-bills"); }} className="text-[11px] font-bold text-amber-700 hover:underline">Generate &rarr;</button>
                            )}
                          </td>
                          <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                            <button type="button" onClick={() => shareInvoiceOnWhatsApp(i)} className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700">WhatsApp</button>
                            <button type="button" onClick={() => duplicateInvoiceToStudio(i)} className="px-2 py-1 rounded-lg bg-indigoBrand-50 text-indigoBrand-700 font-bold text-[11px]">Repeat</button>
                            <button type="button" onClick={() => { setPreviewMode("invoice"); setPreviewData(i); }} className="px-2 py-1 rounded-lg bg-brand-50 text-brand-700 font-bold text-[11px]">Print A4</button>
                            {!staffPrivacyMode && <button type="button" onClick={() => handleDeleteInvoice(i.id)} className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold text-[11px]">Del</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 4. E-WAY BILLS ==================== */}
          {view === "eway-bills" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-extrabold text-ink-900">E-Way Bill Center (Rule 138)</h1>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-xl bg-ink-200/70 p-1">
                    <button type="button" onClick={() => setEwbTab("list")} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${ewbTab === "list" ? "bg-white text-ink-900 shadow-sm" : "text-ink-600"}`}>Generated EWBs</button>
                    <button type="button" onClick={() => setEwbTab("new")} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${ewbTab === "new" ? "bg-white text-ink-900 shadow-sm" : "text-ink-600"}`}>+ Generate EWB</button>
                  </div>
                  <button type="button" onClick={() => downloadFile("Ledgerfy_NIC_EWB_Bulk.json", JSON.stringify({ version: "1.0.0420", billLists: ewbs.filter((e) => e.status === "Active") }, null, 2), "application/json")} className="px-3.5 py-2 rounded-xl bg-ink-900 text-white text-xs font-bold">
                    NIC Bulk JSON
                  </button>
                </div>
              </div>

              {ewbTab === "list" ? (
                <div className="bg-white rounded-2xl border border-ink-200 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-ink-50 text-ink-400 uppercase border-b border-ink-200">
                        <tr><th className="p-3.5">EWB No</th><th className="p-3.5">Invoice</th><th className="p-3.5">Consignee</th><th className="p-3.5">Vehicle</th><th className="p-3.5">Valid Until</th><th className="p-3.5 text-right">Value</th><th className="p-3.5">Status</th><th className="p-3.5 text-right">Actions</th></tr>
                      </thead>
                      <tbody className="divide-y divide-ink-100">
                        {ewbs.map((e) => (
                          <tr key={e.id}>
                            <td className="p-3.5 font-mono font-bold">{e.ewb_no}</td>
                            <td className="p-3.5 font-mono">{e.doc_no}</td>
                            <td className="p-3.5">{e.to_name}<div className="text-[10px] text-ink-400">{e.from_pincode} &rarr; {e.to_pincode} ({e.distance_km} km)</div></td>
                            <td className="p-3.5 font-mono font-bold">{e.vehicle_no}</td>
                            <td className="p-3.5 font-mono">{new Date(e.valid_until).toLocaleDateString("en-IN")}</td>
                            <td className="p-3.5 text-right font-mono font-bold">{fmtINR(e.total_value)}</td>
                            <td className="p-3.5"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${e.status === "Active" ? "bg-brand-50 text-brand-700" : "bg-rose-100 text-rose-700"}`}>{e.status}</span></td>
                            <td className="p-3.5 text-right space-x-1.5">
                              <button type="button" onClick={() => { setPreviewMode("ewb"); setPreviewData(e); }} className="px-2 py-1 rounded-lg bg-brand-50 text-brand-700 font-bold text-[11px]">EWB-01</button>
                              {e.status === "Active" && <button type="button" onClick={() => handleEwbCancel(e.id)} className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold text-[11px]">Cancel</button>}
                            </td>
                          </tr>
                        ))}
                        {ewbs.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-ink-400">No E-Way Bills generated yet.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleGenerateEwb} className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4 max-w-2xl">
                  <h2 className="text-sm font-bold text-ink-900">Generate Form GST EWB-01 (Part-A &amp; Part-B)</h2>
                  <div>
                    <label className="block text-[11px] font-semibold text-ink-600 mb-1">Select Invoice (Auto-fills Part-A) *</label>
                    <select required value={ewbInvId} onChange={(e) => setEwbInvId(e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs">
                      <option value="">-- Choose Invoice --</option>
                      {invoices.filter((i) => !i.ewb_no).map((i) => <option key={i.id} value={i.id}>{i.invoice_number} · {i.buyer_name} ({fmtINR(i.grand_total)})</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Transport Mode</label><select value={ewbMode} onChange={(e) => setEwbMode(e.target.value as any)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs"><option value="1">1 - Road</option><option value="2">2 - Rail</option><option value="3">3 - Air</option><option value="4">4 - Ship</option></select></div>
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Cargo Type</label><select value={ewbVehType} onChange={(e) => setEwbVehType(e.target.value as any)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs"><option value="R">Regular (200 km/day)</option><option value="O">ODC (20 km/day)</option></select></div>
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Vehicle Number *</label><input type="text" required value={ewbVehNo} onChange={(e) => setEwbVehNo(e.target.value.toUpperCase())} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono uppercase" /></div>
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Distance (km) *</label><input type="number" required min={1} value={ewbDist} onChange={(e) => setEwbDist(Number(e.target.value))} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" /></div>
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Transporter Name</label><input type="text" value={ewbTransName} onChange={(e) => setEwbTransName(e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" /></div>
                    <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">LR / GR No</label><input type="text" value={ewbLrNo} onChange={(e) => setEwbLrNo(e.target.value)} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" /></div>
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <div className="text-xs text-ink-600">Validity: <strong>{Math.max(1, Math.ceil(ewbDist / (ewbVehType === "O" ? 20 : 200)))} Day(s)</strong></div>
                    <button type="submit" disabled={generatingEwb} className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold">
                      {generatingEwb ? "Generating..." : "Generate E-Way Bill"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ==================== 5. GSTR-1 & REPORTS ==================== */}
          {view === "gst-reports" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-extrabold text-ink-900">GSTR-1 &amp; HSN Summary</h1>
                <button type="button" onClick={() => downloadFile("Ledgerfy_GSTR1.json", JSON.stringify({ gstin: org.gstin, hsn: hsnSummary }, null, 2), "application/json")} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">
                  Download GSTR-1 JSON
                </button>
              </div>
              <div className="inline-flex rounded-xl bg-ink-200/70 p-1">
                {(["b2b", "b2c", "hsn"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => setRepTab(t)} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase ${repTab === t ? "bg-white text-ink-900 shadow-sm" : "text-ink-600"}`}>
                    {t === "hsn" ? "HSN Summary (12)" : t}
                  </button>
                ))}
              </div>
              <div className="bg-white rounded-2xl border border-ink-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  {repTab === "hsn" ? (
                    <>
                      <thead className="bg-ink-50 text-ink-400 uppercase border-b border-ink-200"><tr><th className="p-3.5">HSN</th><th className="p-3.5 text-center">Rate</th><th className="p-3.5 text-right">Qty</th><th className="p-3.5 text-right">Taxable</th><th className="p-3.5 text-right">CGST</th><th className="p-3.5 text-right">SGST</th><th className="p-3.5 text-right">IGST</th></tr></thead>
                      <tbody className="divide-y divide-ink-100">{hsnSummary.map((h) => <tr key={`${h.hsn}-${h.rate}`}><td className="p-3.5 font-mono font-bold">{h.hsn}</td><td className="p-3.5 text-center">{h.rate}%</td><td className="p-3.5 text-right font-mono">{h.qty}</td><td className="p-3.5 text-right font-mono">{fmtINR(h.taxable)}</td><td className="p-3.5 text-right font-mono">{fmtINR(h.cgst)}</td><td className="p-3.5 text-right font-mono">{fmtINR(h.sgst)}</td><td className="p-3.5 text-right font-mono">{fmtINR(h.igst)}</td></tr>)}</tbody>
                    </>
                  ) : (
                    <>
                      <thead className="bg-ink-50 text-ink-400 uppercase border-b border-ink-200"><tr><th className="p-3.5">Party &amp; GSTIN</th><th className="p-3.5">Invoice #</th><th className="p-3.5">State</th><th className="p-3.5 text-right">Taxable</th><th className="p-3.5 text-right">Total</th></tr></thead>
                      <tbody className="divide-y divide-ink-100">
                        {invoices.filter((i) => (repTab === "b2b" ? !!i.buyer_gstin : !i.buyer_gstin)).map((i) => (
                          <tr key={i.id}><td className="p-3.5 font-semibold">{i.buyer_name}<div className="text-[10px] font-mono text-ink-400">{i.buyer_gstin || "B2C"}</div></td><td className="p-3.5 font-mono">{i.invoice_number}</td><td className="p-3.5">{getStateLabel(i.buyer_state_code)}</td><td className="p-3.5 text-right font-mono">{fmtINR(i.taxable_total)}</td><td className="p-3.5 text-right font-mono font-bold">{fmtINR(i.grand_total)}</td></tr>
                        ))}
                      </tbody>
                    </>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* ==================== 6. MASTERS ==================== */}
          {view === "masters" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-ink-200/70 p-1">
                  <button type="button" onClick={() => setMasterTab("items")} className={`px-4 py-1.5 rounded-lg text-xs font-bold ${masterTab === "items" ? "bg-white text-ink-900 shadow-sm" : "text-ink-600"}`}>Items &amp; HSN</button>
                  <button type="button" onClick={() => setMasterTab("parties")} className={`px-4 py-1.5 rounded-lg text-xs font-bold ${masterTab === "parties" ? "bg-white text-ink-900 shadow-sm" : "text-ink-600"}`}>Parties &amp; GSTINs</button>
                </div>
                <button type="button" onClick={() => (masterTab === "items" ? setItemModalOpen(true) : setPartyModalOpen(true))} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">
                  {masterTab === "items" ? "+ Add Item" : "+ Add Party (GSTIN Fetch)"}
                </button>
              </div>
              <div className="bg-white rounded-2xl border border-ink-200 overflow-hidden">
                {masterTab === "items" ? (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-ink-50 text-ink-400 uppercase border-b border-ink-200"><tr><th className="p-3.5">Item</th><th className="p-3.5">Category</th><th className="p-3.5">HSN</th><th className="p-3.5 text-right">Rate</th><th className="p-3.5 text-center">GST</th><th className="p-3.5 text-right">Stock</th></tr></thead>
                    <tbody className="divide-y divide-ink-100">{items.map((it) => <tr key={it.id}><td className="p-3.5 font-semibold">{it.name}</td><td className="p-3.5">{it.category}</td><td className="p-3.5 font-mono">{it.hsn_sac}</td><td className="p-3.5 text-right font-mono">{fmtINR(it.rate)}/{it.unit}</td><td className="p-3.5 text-center">{it.gst_rate}%</td><td className="p-3.5 text-right font-mono">{it.stock_qty}</td></tr>)}</tbody>
                  </table>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-ink-50 text-ink-400 uppercase border-b border-ink-200"><tr><th className="p-3.5">Party</th><th className="p-3.5">GSTIN</th><th className="p-3.5">State &amp; Pin</th><th className="p-3.5">Phone</th></tr></thead>
                    <tbody className="divide-y divide-ink-100">{parties.map((p) => <tr key={p.id}><td className="p-3.5 font-semibold">{p.name}<div className="text-[10px] text-ink-400">{p.address}</div></td><td className="p-3.5 font-mono">{p.gstin || "B2C"}</td><td className="p-3.5">{getStateLabel(p.state_code)} · {p.pincode}</td><td className="p-3.5">{p.phone || "-"}</td></tr>)}</tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* ==================== 7. SETTINGS ==================== */}
          {view === "settings" && staffPrivacyMode && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 max-w-lg space-y-2">
              <div className="text-sm font-bold text-amber-950">Settings Locked in Staff Mode</div>
              <p className="text-xs text-amber-800">Switch back to <strong>Owner Mode</strong> in the top bar to edit company GSTIN, bank details, or invoice numbering.</p>
            </div>
          )}
          {view === "settings" && !staffPrivacyMode && (
            <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-ink-200 p-6 space-y-4 max-w-3xl">
              <h1 className="text-lg font-extrabold text-ink-900">Business Profile &amp; Bank Settings</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Business Name</label><input type="text" required value={settingsForm.name || ""} onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" /></div>
                <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">GSTIN</label><input type="text" required maxLength={15} value={settingsForm.gstin || ""} onChange={(e) => setSettingsForm({ ...settingsForm, gstin: e.target.value.toUpperCase() })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono uppercase" /></div>
                <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Home State</label><select value={settingsForm.state_code || "06"} onChange={(e) => setSettingsForm({ ...settingsForm, state_code: e.target.value })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs">{GST_STATES.map((s) => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}</select></div>
                <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Phone</label><input type="text" value={settingsForm.phone || ""} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" /></div>
                <div className="sm:col-span-2"><label className="block text-[11px] font-semibold text-ink-600 mb-1">Dispatch Address</label><input type="text" value={settingsForm.dispatch_address || ""} onChange={(e) => setSettingsForm({ ...settingsForm, dispatch_address: e.target.value })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" /></div>
                <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Bank Name</label><input type="text" value={settingsForm.bank_name || ""} onChange={(e) => setSettingsForm({ ...settingsForm, bank_name: e.target.value })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" /></div>
                <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Account No</label><input type="text" value={settingsForm.bank_account_no || ""} onChange={(e) => setSettingsForm({ ...settingsForm, bank_account_no: e.target.value })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" /></div>
                <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">IFSC</label><input type="text" value={settingsForm.bank_ifsc || ""} onChange={(e) => setSettingsForm({ ...settingsForm, bank_ifsc: e.target.value.toUpperCase() })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" /></div>
                <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">UPI ID</label><input type="text" value={settingsForm.upi_id || ""} onChange={(e) => setSettingsForm({ ...settingsForm, upi_id: e.target.value })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" /></div>
                <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Invoice Prefix</label><input type="text" value={settingsForm.invoice_prefix || ""} onChange={(e) => setSettingsForm({ ...settingsForm, invoice_prefix: e.target.value })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" /></div>
                <div><label className="block text-[11px] font-semibold text-ink-600 mb-1">Next Seq #</label><input type="number" min={1} value={settingsForm.next_invoice_seq || 1} onChange={(e) => setSettingsForm({ ...settingsForm, next_invoice_seq: Number(e.target.value) })} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" /></div>
              </div>
              <button type="submit" disabled={savingSettings} className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold">
                {savingSettings ? "Saving..." : "Save Business Settings"}
              </button>
            </form>
          )}
        </main>
      </div>

      {/* Add Party Modal (with GSTIN Fetch) */}
      {partyModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3">
            <h3 className="text-sm font-bold">Add Party (with GSTIN Portal Fetch)</h3>
            <form onSubmit={handleSaveParty} className="space-y-3">
              <div className="rounded-xl bg-brand-50 border border-brand-200 p-3 space-y-2">
                <div className="flex gap-2">
                  <input type="text" maxLength={15} value={pGstin} onChange={(e) => { const v = e.target.value.toUpperCase(); setPGstin(v); if (v.length >= 2 && GST_STATES.some((s) => s.code === v.slice(0, 2))) setPState(v.slice(0, 2)); }} placeholder="15-digit GSTIN" className="flex-1 rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs font-mono uppercase" />
                  <button type="button" onClick={fetchGstinForPartyModal} className="px-3 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">Fetch</button>
                </div>
                {pLookupMsg && <div className="text-[11px] text-brand-800 font-medium">{pLookupMsg}</div>}
              </div>
              <input type="text" required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Party / Company Name *" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <select value={pState} onChange={(e) => setPState(e.target.value)} className="rounded-xl border border-ink-200 px-3 py-2 text-xs">{GST_STATES.map((s) => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}</select>
                <input type="text" required maxLength={6} value={pPin} onChange={(e) => setPPin(e.target.value)} placeholder="Pincode *" className="rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" />
              </div>
              <input type="text" required value={pAddr} onChange={(e) => setPAddr(e.target.value)} placeholder="Address *" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" />
              <input type="text" value={pPhone} onChange={(e) => setPPhone(e.target.value)} placeholder="Phone" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPartyModalOpen(false)} className="px-4 py-2 rounded-xl border border-ink-200 text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">Save Party</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Item Modal */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3">
            <h3 className="text-sm font-bold">Add Catalog Item</h3>
            <form onSubmit={handleSaveItem} className="space-y-3">
              <input type="text" required value={iName} onChange={(e) => setIName(e.target.value)} placeholder="Item Name *" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <select value={iCat} onChange={(e) => setICat(e.target.value)} className="rounded-xl border border-ink-200 px-3 py-2 text-xs">
                  <option value="Stationery">Stationery</option><option value="Housekeeping">Housekeeping</option><option value="Printing Services">Printing Services</option>
                  <option value="Pantry & Disposables">Pantry &amp; Disposables</option><option value="Packing Material">Packing Material</option><option value="Computer & IT">Computer &amp; IT</option><option value="Corporate Gifts">Corporate Gifts</option>
                </select>
                <input type="text" required value={iHsn} onChange={(e) => setIHsn(e.target.value)} placeholder="HSN / SAC *" className="rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input type="text" value={iUnit} onChange={(e) => setIUnit(e.target.value)} placeholder="Unit" className="rounded-xl border border-ink-200 px-3 py-2 text-xs uppercase" />
                <input type="number" required min={0} step="0.01" value={iRate} onChange={(e) => setIRate(Number(e.target.value))} placeholder="Rate" className="rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" />
                <select value={iGst} onChange={(e) => setIGst(Number(e.target.value) as any)} className="rounded-xl border border-ink-200 px-2 py-2 text-xs font-mono">{[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}</select>
              </div>
              <input type="number" min={0} value={iStock} onChange={(e) => setIStock(Number(e.target.value))} placeholder="Opening Stock" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setItemModalOpen(false)} className="px-4 py-2 rounded-xl border border-ink-200 text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">Save Item</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {payModalInv && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3">
            <h3 className="text-sm font-bold">Record Payment — {payModalInv.invoice_number}</h3>
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <input type="number" step="0.01" min={0.01} required value={payInputAmt} onChange={(e) => setPayInputAmt(Number(e.target.value))} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-mono" />
              <input type="text" value={payInputRef} onChange={(e) => setPayInputRef(e.target.value)} placeholder="NEFT / UPI / Cheque Ref" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPayModalInv(null)} className="px-4 py-2 rounded-xl border border-ink-200 text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* A4 Invoice & EWB-01 Print Modal */}
      <PrintPreviewModal mode={previewMode} data={previewData} org={org} onClose={() => setPreviewMode(null)} />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-ink-900 text-white text-xs font-bold shadow-xl border border-brand-500/40">
          {toast}
        </div>
      )}
    </div>
  );
}
