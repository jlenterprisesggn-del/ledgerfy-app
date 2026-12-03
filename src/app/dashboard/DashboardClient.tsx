"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FilePlus2,
  Receipt,
  ShoppingBag,
  Boxes,
  Wallet,
  Users,
  Truck,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
  Search,
  Printer,
  MessageCircle,
  Copy,
  Shield,
  ShieldAlert,
  TrendingUp,
  TrendingDown,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  Download,
  IndianRupee,
  CheckCircle2,
  HelpCircle,
  Link2,
  FileSpreadsheet,
  ScanBarcode,
  Clock,
  ChevronDown,
  ChevronRight,
  Landmark,
  RefreshCw,
  Wrench,
  Calculator,
  ChevronsUpDown,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GST_STATES, getApplicableEwbLimit } from "@/lib/gst/validators";
import { fmtINR, getStateLabel, numberToIndianWords } from "@/lib/gst/formatters";
import PrintPreviewModal from "@/components/dashboard/PrintPreviewModal";
import LedgerfyLogo from "@/components/LedgerfyLogo";
import PartyStatementModal from "@/components/dashboard/PartyStatementModal";
import HelpAndHsnView from "@/components/dashboard/HelpAndHsnView";
import { HSN_SAC_CATALOG, findHsnByCode } from "@/lib/gst/hsn-catalog";

type ViewName =
  | "overview"
  | "new-invoice"
  | "invoices"
  | "purchases"
  | "inventory"
  | "expenses"
  | "parties"
  | "eway-bills"
  | "reports"
  | "help"
  | "settings";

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
  initialPurchases: any[];
  initialExpenses: any[];
  needsMigration002: boolean;
}

const EXPENSE_CATEGORIES = [
  "Rent & Lease",
  "Electricity & Internet",
  "Staff Salary & Wages",
  "Transport & Freight",
  "Office & Pantry / Tea",
  "Packaging & Supplies",
  "Marketing & Ads",
  "Repairs & Maintenance",
  "Miscellaneous",
];

export default function DashboardClient({
  userEmail,
  initialOrg,
  initialInvoices,
  initialEwbs,
  initialItems,
  initialParties,
  initialPurchases,
  initialExpenses,
  needsMigration002,
}: Props) {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();

  const [view, setView] = useState<ViewName>("overview");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [staffPrivacyMode, setStaffPrivacyMode] = useState(false);
  const [toast, setToast] = useState("");
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    sale: true,
    parties: false,
    items: false,
    purchase: false,
    cash: false,
    reports: false,
    sync: false,
    util: false,
  });
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [gstCalcOpen, setGstCalcOpen] = useState(false);
  const [gcAmt, setGcAmt] = useState(10000);
  const [gcRate, setGcRate] = useState(18);
  const [gcType, setGcType] = useState<"excl" | "incl">("excl");
  const [gcSupply, setGcSupply] = useState<"intra" | "inter">("intra");
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [payOutModalOpen, setPayOutModalOpen] = useState(false);
  const [payOutBillId, setPayOutBillId] = useState("");
  const [barcodeSheetOpen, setBarcodeSheetOpen] = useState(false);
  const [chartRange, setChartRange] = useState<"month" | "quarter" | "fy">("month");
  const [globalSearch, setGlobalSearch] = useState("");

  const [org, setOrg] = useState(initialOrg);
  const [invoices, setInvoices] = useState<any[]>(initialInvoices);
  const [ewbs, setEwbs] = useState<any[]>(initialEwbs);
  const [items, setItems] = useState<any[]>(initialItems);
  const [parties, setParties] = useState<any[]>(initialParties);
  const [purchases, setPurchases] = useState<any[]>(initialPurchases);
  const [expenses, setExpenses] = useState<any[]>(initialExpenses);

  // Print Modal
  const [previewMode, setPreviewMode] = useState<"invoice" | "ewb" | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);
  const [statementParty, setStatementParty] = useState<any>(null);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [caMonth, setCaMonth] = useState(new Date().toISOString().slice(0, 7));

  // ===== SALE INVOICE STUDIO STATE =====
  const [docType, setDocType] = useState<"Tax Invoice" | "Bill of Supply" | "Delivery Challan" | "Proforma Invoice" | "Credit Note">("Tax Invoice");
  const [invDate, setInvDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
  const [poNumber, setPoNumber] = useState("");
  const [roundOffEnabled, setRoundOffEnabled] = useState(true);
  const [buyerGstin, setBuyerGstin] = useState("");
  const [buyerName, setBuyerName] = useState("");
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

  // ===== LEDGER FILTER & PAYMENT MODAL =====
  const [invSearch, setInvSearch] = useState("");
  const [invPayFilter, setInvPayFilter] = useState("all");
  const [payModalInv, setPayModalInv] = useState<any>(null);
  const [payInputAmt, setPayInputAmt] = useState(0);
  const [payInputRef, setPayInputRef] = useState("");

  // ===== PURCHASE BILL STATE =====
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [purBillNo, setPurBillNo] = useState("");
  const [purDate, setPurDate] = useState(new Date().toISOString().slice(0, 10));
  const [purSupplierName, setPurSupplierName] = useState("");
  const [purSupplierGstin, setPurSupplierGstin] = useState("");
  const [purSupplierState, setPurSupplierState] = useState(org.state_code || "06");
  const [purPayStatus, setPurPayStatus] = useState<"Unpaid" | "Partial" | "Paid">("Paid");
  const [purPayMode, setPurPayMode] = useState("Bank");
  const [purItemId, setPurItemId] = useState("");
  const [purDesc, setPurDesc] = useState("");
  const [purHsn, setPurHsn] = useState("4802");
  const [purQty, setPurQty] = useState(10);
  const [purRate, setPurRate] = useState(100);
  const [purGst, setPurGst] = useState<0 | 5 | 12 | 18 | 28>(18);
  const [savingPur, setSavingPur] = useState(false);

  // ===== EXPENSE & CASHBOOK STATE =====
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [expCat, setExpCat] = useState(EXPENSE_CATEGORIES[4]);
  const [expTitle, setExpTitle] = useState("");
  const [expVendor, setExpVendor] = useState("");
  const [expAmt, setExpAmt] = useState(0);
  const [expGst, setExpGst] = useState(0);
  const [expMode, setExpMode] = useState<"Cash" | "UPI" | "Bank" | "Card">("Cash");
  const [savingExp, setSavingExp] = useState(false);
  const [dayBookDate, setDayBookDate] = useState(new Date().toISOString().slice(0, 10));

  // ===== E-WAY BILL STATE =====
  const [ewbTab, setEwbTab] = useState<"list" | "new">("list");
  const [ewbInvId, setEwbInvId] = useState("");
  const [ewbVehNo, setEwbVehNo] = useState("HR26DK4521");
  const [ewbVehType, setEwbVehType] = useState<"R" | "O">("R");
  const [ewbMode, setEwbMode] = useState<"1" | "2" | "3" | "4">("1");
  const [ewbDist, setEwbDist] = useState(45);
  const [ewbTransName, setEwbTransName] = useState("");
  const [ewbLrNo, setEwbLrNo] = useState("");
  const [generatingEwb, setGeneratingEwb] = useState(false);

  // ===== REPORTS TAB =====
  const [repTab, setRepTab] = useState<"pnl" | "gstr3b" | "daybook" | "gstr1" | "hsn">("pnl");

  // ===== INVENTORY & PARTY MODALS =====
  const [itemSearch, setItemSearch] = useState("");
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [iName, setIName] = useState("");
  const [iCat, setICat] = useState("Stationery");
  const [iHsn, setIHsn] = useState("");
  const [iUnit, setIUnit] = useState("PCS");
  const [iRate, setIRate] = useState(0);
  const [iPurPrice, setIPurPrice] = useState(0);
  const [iGst, setIGst] = useState<0 | 5 | 12 | 18 | 28>(18);
  const [iStock, setIStock] = useState(100);
  const [iLowAlert, setILowAlert] = useState(10);

  const [partyFilter, setPartyFilter] = useState<"all" | "customer" | "supplier">("all");
  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [pName, setPName] = useState("");
  const [pType, setPType] = useState<"customer" | "supplier" | "both">("customer");
  const [pGstin, setPGstin] = useState("");
  const [pState, setPState] = useState(org.state_code || "06");
  const [pPhone, setPPhone] = useState("");
  const [pPin, setPPin] = useState("");
  const [pAddr, setPAddr] = useState("");
  const [pLookupMsg, setPLookupMsg] = useState("");

  // ===== SETTINGS =====
  const [settingsForm, setSettingsForm] = useState({ ...org });
  const [savingSettings, setSavingSettings] = useState(false);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  // Tally-speed global shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "n") { e.preventDefault(); setView("new-invoice"); }
      if (k === "p") { e.preventDefault(); setPurchaseModalOpen(true); }
      if (k === "x") { e.preventDefault(); setExpModalOpen(true); }
      if (k === "e") { e.preventDefault(); setEwbTab("new"); setView("eway-bills"); }
      if (k === "a" && view === "new-invoice") {
        e.preventDefault();
        setLines((p) => [...p, { itemId: "", description: "", hsnSac: "4802", qty: 1, unit: "PCS", rate: 0, discountPct: 0, gstRate: 18 }]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [view]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  // ===== COMPREHENSIVE BUSINESS KPIs =====
  const kpis = useMemo(() => {
    let salesTotal = 0, salesTaxable = 0, outCgst = 0, outSgst = 0, outIgst = 0, toCollect = 0, cashIn = 0, bankIn = 0;
    const needEwb: any[] = [];
    invoices.forEach((i) => {
      if (i.doc_type === "Proforma Invoice") return;
      const g = Number(i.grand_total) || 0;
      const p = Number(i.paid_amount) || 0;
      salesTotal += g;
      salesTaxable += Number(i.taxable_total) || 0;
      outCgst += Number(i.cgst_total) || 0;
      outSgst += Number(i.sgst_total) || 0;
      outIgst += Number(i.igst_total) || 0;
      toCollect += Math.max(0, g - p);
      if ((i.payment_ref || "").toLowerCase().includes("cash")) cashIn += p;
      else bankIn += p;
      if (i.ewb_required && !i.ewb_no) needEwb.push(i);
    });

    let purchaseTotal = 0, purchaseTaxable = 0, inCgst = 0, inSgst = 0, inIgst = 0, toPay = 0, cashOut = 0, bankOut = 0;
    purchases.forEach((p) => {
      const g = Number(p.grand_total) || 0;
      const pd = Number(p.paid_amount) || 0;
      purchaseTotal += g;
      purchaseTaxable += Number(p.taxable_total) || 0;
      inCgst += Number(p.cgst_itc) || 0;
      inSgst += Number(p.sgst_itc) || 0;
      inIgst += Number(p.igst_itc) || 0;
      toPay += Math.max(0, g - pd);
      if (p.payment_mode === "Cash") cashOut += pd;
      else bankOut += pd;
    });

    let expenseTotal = 0, expenseGst = 0;
    expenses.forEach((e) => {
      const a = Number(e.amount) || 0;
      expenseTotal += a;
      expenseGst += Number(e.gst_amount) || 0;
      if (e.payment_mode === "Cash") cashOut += a;
      else bankOut += a;
    });

    const lowStockItems = items.filter((it) => Number(it.stock_qty || 0) <= Number(it.low_stock_alert || 10));
    const stockValuation = items.reduce((acc, it) => acc + Number(it.stock_qty || 0) * Number(it.purchase_price || it.rate || 0), 0);

    const outputGst = outCgst + outSgst + outIgst;
    const inputItc = inCgst + inSgst + inIgst + expenseGst;
    const netGstPayable = Math.max(0, outputGst - inputItc);
    const netProfit = salesTaxable - purchaseTaxable - (expenseTotal - expenseGst);

    return {
      salesTotal,
      salesTaxable,
      purchaseTotal,
      purchaseTaxable,
      expenseTotal,
      toCollect,
      toPay,
      cashBalance: cashIn - cashOut,
      bankBalance: bankIn - bankOut,
      outputGst,
      outCgst,
      outSgst,
      outIgst,
      inputItc,
      inCgst,
      inSgst,
      inIgst,
      netGstPayable,
      netProfit,
      stockValuation,
      lowStockItems,
      needEwb,
      activeEwbs: ewbs.filter((e) => e.status === "Active").length,
    };
  }, [invoices, purchases, expenses, items, ewbs]);

  // Live Party Outstanding in Invoice Studio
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

  // Live Invoice Calculations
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

  // Day Book Combined Transactions
  const dayBookEntries = useMemo(() => {
    const rows: { id: string; date: string; type: string; party: string; ref: string; inAmt: number; outAmt: number; mode: string }[] = [];
    invoices.forEach((i) => {
      rows.push({ id: "s-" + i.id, date: i.invoice_date, type: i.doc_type, party: i.buyer_name, ref: i.invoice_number, inAmt: Number(i.grand_total), outAmt: 0, mode: i.payment_status });
    });
    purchases.forEach((p) => {
      rows.push({ id: "p-" + p.id, date: p.bill_date, type: "Purchase Bill", party: p.supplier_name, ref: p.bill_number, inAmt: 0, outAmt: Number(p.grand_total), mode: p.payment_mode || "Bank" });
    });
    expenses.forEach((e) => {
      rows.push({ id: "e-" + e.id, date: e.expense_date, type: `Expense (${e.category})`, party: e.title, ref: e.vendor_name || "-", inAmt: 0, outAmt: Number(e.amount), mode: e.payment_mode });
    });
    return rows.sort((a, b) => b.date.localeCompare(a.date));
  }, [invoices, purchases, expenses]);

  // HSN Summary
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

  // Overdue Receivables Aging Buckets (0-15d, 15-30d, 30+d)
  const overdueAging = useMemo(() => {
    const todayMs = new Date().setHours(0, 0, 0, 0);
    let b0_15 = 0, b15_30 = 0, b30plus = 0;
    const overdueList: any[] = [];
    invoices.forEach((inv) => {
      if (inv.doc_type === "Proforma Invoice") return;
      const bal = Math.max(0, (Number(inv.grand_total) || 0) - (Number(inv.paid_amount) || 0));
      if (bal <= 0.5) return;
      const dueStr = inv.due_date || inv.invoice_date;
      const daysOverdue = Math.floor((todayMs - new Date(dueStr + "T00:00:00").getTime()) / 86400000);
      if (daysOverdue > 0) {
        if (daysOverdue <= 15) b0_15 += bal;
        else if (daysOverdue <= 30) b15_30 += bal;
        else b30plus += bal;
        overdueList.push({ ...inv, balance: bal, daysOverdue });
      }
    });
    overdueList.sort((a, b) => b.daysOverdue - a.daysOverdue);
    return { b0_15, b15_30, b30plus, total: b0_15 + b15_30 + b30plus, list: overdueList };
  }, [invoices]);

  function handleBarcodeScan(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const q = barcodeInput.trim().toLowerCase();
    if (!q) return;
    const match = items.find(
      (it) =>
        it.hsn_sac.toLowerCase() === q ||
        it.name.toLowerCase().includes(q)
    );
    if (!match) {
      notify(`No inventory item matched "${barcodeInput}"`);
      return;
    }
    setLines((prev) => {
      const existingIdx = prev.findIndex((r) => r.itemId === match.id);
      if (existingIdx >= 0) {
        return prev.map((r, i) => (i === existingIdx ? { ...r, qty: r.qty + 1 } : r));
      }
      const emptyFirst = prev.length === 1 && !prev[0].description.trim();
      const newLine: LineDraft = {
        itemId: match.id,
        description: match.name,
        hsnSac: match.hsn_sac,
        qty: 1,
        unit: match.unit || "PCS",
        rate: Number(match.rate),
        discountPct: 0,
        gstRate: Number(match.gst_rate) as any,
      };
      return emptyFirst ? [newLine] : [...prev, newLine];
    });
    setBarcodeInput("");
    notify(`Added ${match.name} (+1)`);
  }

  function copyPublicInvoiceLink(invId: string) {
    const url = `${window.location.origin}/i/${invId}`;
    try {
      navigator.clipboard.writeText(url);
      notify("Shareable invoice + UPI link copied!");
    } catch {
      notify(url);
    }
  }

  function downloadCaMonthlyPack() {
    const mInvs = invoices.filter((i) => i.doc_type !== "Proforma Invoice" && String(i.invoice_date || "").startsWith(caMonth));
    const mPurs = purchases.filter((p) => String(p.bill_date || "").startsWith(caMonth));
    const mExps = expenses.filter((e) => String(e.expense_date || "").startsWith(caMonth));

    const outGst = mInvs.reduce((s, i) => s + Number(i.cgst_total || 0) + Number(i.sgst_total || 0) + Number(i.igst_total || 0), 0);
    const inItc = mPurs.reduce((s, p) => s + Number(p.cgst_itc || 0) + Number(p.sgst_itc || 0) + Number(p.igst_itc || 0), 0);

    const rows = [
      `LEDGERFY CA MONTHLY GST PACK — ${org.name} (GSTIN: ${org.gstin}) — PERIOD: ${caMonth}`,
      "",
      "=== 1. GSTR-3B SUMMARY ===",
      `Output GST (Sales),${outGst.toFixed(2)}`,
      `Input Tax Credit (Purchases),${inItc.toFixed(2)}`,
      `Net Cash GST Payable,${Math.max(0, outGst - inItc).toFixed(2)}`,
      "",
      "=== 2. GSTR-1 SALES REGISTER ===",
      "Invoice No,Date,Buyer,GSTIN,State,Taxable,CGST,SGST,IGST,Total,EWB No",
      ...mInvs.map((i) => `"${i.invoice_number}","${i.invoice_date}","${i.buyer_name}","${i.buyer_gstin || "B2C"}","${i.buyer_state_code}",${i.taxable_total},${i.cgst_total},${i.sgst_total},${i.igst_total},${i.grand_total},"${i.ewb_no || ""}"`),
      "",
      "=== 3. PURCHASE REGISTER (ITC) ===",
      "Bill No,Date,Supplier,GSTIN,Taxable,CGST ITC,SGST ITC,IGST ITC,Total",
      ...mPurs.map((p) => `"${p.bill_number}","${p.bill_date}","${p.supplier_name}","${p.supplier_gstin || ""}",${p.taxable_total},${p.cgst_itc},${p.sgst_itc},${p.igst_itc},${p.grand_total}`),
      "",
      "=== 4. OPERATING EXPENSES ===",
      "Date,Category,Title,Mode,Amount,GST Input",
      ...mExps.map((e) => `"${e.expense_date}","${e.category}","${e.title}","${e.payment_mode}",${e.amount},${e.gst_amount}`),
    ];
    downloadFile(`Ledgerfy_CA_GST_Pack_${caMonth}.csv`, rows.join("\n"), "text/csv");
    notify(`Downloaded CA Monthly GST Pack (${caMonth})`);
  }

  // ===== ACTIONS =====
  async function fetchGstinForBuyer() {
    const g = buyerGstin.trim().toUpperCase();
    if (g.length !== 15) { notify("Enter a 15-digit GSTIN first"); return; }
    const res = await fetch(`/api/gstin/lookup?gstin=${encodeURIComponent(g)}`);
    const json = await res.json();
    if (!res.ok) { notify(json.error || "Lookup failed"); return; }
    const d = json.data;
    setBuyerName(d.tradeName || d.legalName || buyerName);
    setBuyerState(d.stateCode || g.slice(0, 2));
    setBuyerAddr(d.address || buyerAddr);
    setBuyerPin(d.pincode || buyerPin);
    notify(`Verified & auto-filled via ${json.source}`);
  }

  async function fetchGstinForSupplier() {
    const g = purSupplierGstin.trim().toUpperCase();
    if (g.length !== 15) { notify("Enter 15-digit Supplier GSTIN"); return; }
    const res = await fetch(`/api/gstin/lookup?gstin=${encodeURIComponent(g)}`);
    const json = await res.json();
    if (!res.ok) { notify(json.error || "Lookup failed"); return; }
    setPurSupplierName(json.data.tradeName || json.data.legalName || purSupplierName);
    setPurSupplierState(json.data.stateCode || g.slice(0, 2));
    notify("Supplier details fetched");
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

  function shareInvoiceOnWhatsApp(inv: any) {
    const balance = Math.max(0, (Number(inv.grand_total) || 0) - (Number(inv.paid_amount) || 0));
    const text = [
      `*${org.name}* — GST ${inv.doc_type}`,
      `Invoice No: *${inv.invoice_number}*`,
      `Date: ${inv.invoice_date}`,
      `Buyer: ${inv.buyer_name}`,
      `Total: *${fmtINR(inv.grand_total)}*`,
      balance > 0.5 ? `Balance Due: *${fmtINR(balance)}*` : `Status: *PAID*`,
      inv.ewb_no ? `E-Way Bill: *${inv.ewb_no}*` : null,
      org.upi_id && balance > 0.5 ? `Pay via UPI: ${org.upi_id}` : null,
      `View & Pay Online: ${window.location.origin}/i/${inv.id}`,
      `Sent via Ledgerfy.in`,
    ].filter(Boolean).join("\n");
    const raw = String(inv.buyer_phone || "").replace(/\D/g, "");
    const phone = raw.length === 10 ? "91" + raw : raw;
    window.open(phone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  function duplicateInvoiceToStudio(inv: any, asTaxInvoice = false) {
    setDocType(asTaxInvoice ? "Tax Invoice" : ((inv.doc_type as any) || "Tax Invoice"));
    setInvDate(new Date().toISOString().slice(0, 10));
    setDueDate(new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
    setPoNumber(inv.po_number || "");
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
    notify(asTaxInvoice ? `Converted ${inv.invoice_number} to Tax Invoice` : `Loaded ${inv.invoice_number} for quick repeat`);
  }

  async function saveInvoice(after: "list" | "print" | "ewb") {
    const validLines = lines.filter((l) => l.description.trim() && l.qty > 0);
    if (!buyerName.trim() || !buyerAddr.trim() || validLines.length === 0) {
      notify("Enter Buyer Name, Address, and at least 1 line item");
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
      if (after === "print") { setPreviewMode("invoice"); setPreviewData(json.invoice); setView("invoices"); }
      else if (after === "ewb") { setEwbInvId(json.invoice.id); setEwbTab("new"); setView("eway-bills"); }
      else setView("invoices");
    } catch (err: any) {
      notify("Error: " + err.message);
    } finally {
      setSavingInv(false);
    }
  }

  async function handleSavePurchase(e: React.FormEvent) {
    e.preventDefault();
    setSavingPur(true);
    try {
      const res = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          billNumber: purBillNo,
          billDate: purDate,
          supplierName: purSupplierName,
          supplierGstin: purSupplierGstin,
          supplierStateCode: purSupplierState,
          paymentStatus: purPayStatus,
          paidAmount: purPayStatus === "Paid" ? purQty * purRate * (1 + purGst / 100) : 0,
          paymentMode: purPayMode,
          items: [{ itemId: purItemId || null, description: purDesc, hsnSac: purHsn, qty: Number(purQty), unit: "PCS", rate: Number(purRate), gstRate: purGst }],
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Run 002_full_accounting_suite.sql in Supabase first");
      setPurchases((prev) => [json.purchase, ...prev]);
      if (purItemId) {
        setItems((prev) => prev.map((it) => (it.id === purItemId ? { ...it, stock_qty: Number(it.stock_qty || 0) + Number(purQty), purchase_price: Number(purRate) } : it)));
      }
      setPurchaseModalOpen(false);
      setPurBillNo(""); setPurSupplierName(""); setPurSupplierGstin(""); setPurDesc("");
      notify("Purchase Bill saved & Stock updated (+In)");
    } catch (err: any) {
      notify(err.message);
    } finally {
      setSavingPur(false);
    }
  }

  async function handleMarkPurchasePaid(p: any) {
    const res = await fetch("/api/purchases", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, paidAmount: Number(p.grand_total) }),
    });
    const json = await res.json();
    if (res.ok) {
      setPurchases((prev) => prev.map((x) => (x.id === p.id ? { ...x, ...json.purchase } : x)));
      notify("Supplier payment marked Paid");
    }
  }

  async function handleSaveExpense(e: React.FormEvent) {
    e.preventDefault();
    setSavingExp(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expenseDate: expDate,
          category: expCat,
          title: expTitle,
          vendorName: expVendor,
          amount: Number(expAmt),
          gstAmount: Number(expGst) || 0,
          paymentMode: expMode,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Run 002_full_accounting_suite.sql in Supabase first");
      setExpenses((prev) => [json.expense, ...prev]);
      setExpModalOpen(false);
      setExpTitle(""); setExpVendor(""); setExpAmt(0); setExpGst(0);
      notify("Daily expense recorded");
    } catch (err: any) {
      notify(err.message);
    } finally {
      setSavingExp(false);
    }
  }

  async function handleDeleteExpense(id: string) {
    const res = await fetch(`/api/expenses?id=${id}`, { method: "DELETE" });
    if (res.ok) { setExpenses((prev) => prev.filter((x) => x.id !== id)); notify("Expense deleted"); }
  }

  async function handleAdjustStock(itemId: string, delta: number) {
    const res = await fetch("/api/items", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: itemId, delta }),
    });
    const json = await res.json();
    if (res.ok) {
      setItems((prev) => prev.map((x) => (x.id === itemId ? json.item : x)));
      notify(`Stock updated (${delta > 0 ? "+" : ""}${delta})`);
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payModalInv) return;
    const newPaid = (Number(payModalInv.paid_amount) || 0) + (Number(payInputAmt) || 0);
    const res = await fetch(`/api/invoices/${payModalInv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paidAmount: newPaid, paymentRef: payInputRef }),
    });
    const json = await res.json();
    if (res.ok) {
      setInvoices((prev) => prev.map((x) => (x.id === payModalInv.id ? { ...x, ...json.invoice } : x)));
      setPayModalInv(null);
      notify("Payment-In recorded");
    }
  }

  async function handleDeleteInvoice(id: string) {
    const res = await fetch(`/api/invoices/${id}`, { method: "DELETE" });
    if (res.ok) { setInvoices((prev) => prev.filter((x) => x.id !== id)); notify("Invoice deleted"); }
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
      if (!res.ok) throw new Error(json.error || "Failed to generate EWB");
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

  async function handleSaveParty(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/parties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: pName, partyType: pType, gstin: pGstin, stateCode: pState, phone: pPhone, address: pAddr, pincode: pPin }),
    });
    const json = await res.json();
    if (res.ok) {
      setParties((prev) => [json.party, ...prev]);
      setPartyModalOpen(false);
      setPName(""); setPGstin(""); setPPhone(""); setPAddr(""); setPPin(""); setPLookupMsg("");
      notify("Party saved");
    }
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: iName, category: iCat, hsnSac: iHsn, unit: iUnit, rate: Number(iRate), purchasePrice: Number(iPurPrice), gstRate: iGst, stockQty: Number(iStock), lowStockAlert: Number(iLowAlert) }),
    });
    const json = await res.json();
    if (res.ok) {
      setItems((prev) => [json.item, ...prev]);
      setItemModalOpen(false);
      setIName(""); setIHsn(""); setIRate(0); setIPurPrice(0);
      notify("Item added to inventory");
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
    } finally {
      setSavingSettings(false);
    }
  }

  function downloadFile(name: string, content: string, mime: string) {
    const b = new Blob([content], { type: mime });
    const u = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(u);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === "Escape") setCmdOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function toggleMenu(key: string, targetView?: ViewName) {
    setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }));
    if (targetView) {
      setView(targetView);
      setDrawerOpen(false);
    }
  }

  function startSaleWithType(dt: "Tax Invoice" | "Bill of Supply" | "Delivery Challan" | "Proforma Invoice" | "Credit Note", isPos = false) {
    setDocType(dt);
    if (isPos) {
      setBuyerName("Walk-in Cash Customer");
      setPayStatus("Paid");
      setPayRef("Cash POS");
    }
    setView("new-invoice");
    setDrawerOpen(false);
    notify(isPos ? "POS Quick Bill ready — scan barcode or add items" : `Started new ${dt}`);
  }

  function openQuickPayIn() {
    const pending = invoices.find((i) => i.doc_type !== "Proforma Invoice" && (Number(i.grand_total) || 0) > (Number(i.paid_amount) || 0));
    if (!pending) {
      notify("All customer invoices are already paid!");
      return;
    }
    setPayModalInv(pending);
    setPayInputAmt(Math.max(0, (Number(pending.grand_total) || 0) - (Number(pending.paid_amount) || 0)));
    setPayInputRef("UPI");
    setDrawerOpen(false);
  }

  function openQuickPayOut() {
    const pending = purchases.filter((p) => p.payment_status !== "Paid");
    if (!pending.length) {
      notify("All supplier purchase bills are already paid!");
      return;
    }
    setPayOutBillId(pending[0].id);
    setPayOutModalOpen(true);
    setDrawerOpen(false);
  }

  async function confirmPayOut(e: React.FormEvent) {
    e.preventDefault();
    const target = purchases.find((p) => p.id === payOutBillId);
    if (target) {
      await handleMarkPurchasePaid(target);
    }
    setPayOutModalOpen(false);
  }

  function downloadFullBackupJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      org,
      parties,
      items,
      invoices,
      purchases,
      expenses,
      ewbs,
    };
    downloadFile(`Ledgerfy_Backup_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), "application/json");
    notify("Full JSON backup downloaded");
  }

  function exportInvoicesCsv() {
    const header = "Invoice,Date,Type,Buyer,GSTIN,Taxable,CGST,SGST,IGST,Total,Payment,EWB";
    const body = invoices.map((i) =>
      `"${i.invoice_number}","${i.invoice_date}","${i.doc_type}","${i.buyer_name}","${i.buyer_gstin || ""}",${i.taxable_total},${i.cgst_total},${i.sgst_total},${i.igst_total},${i.grand_total},"${i.payment_status}","${i.ewb_no || ""}"`
    );
    downloadFile("Ledgerfy_Sales_Register.csv", [header, ...body].join("\n"), "text/csv");
  }

  const navGroups: { title: string; items: { id: ViewName; label: string; icon: any; badge?: number }[] }[] = [
    {
      title: "Home",
      items: [{ id: "overview", label: "Business Dashboard", icon: LayoutDashboard }],
    },
    {
      title: "Sales & Billing",
      items: [
        { id: "new-invoice", label: "Create Sale / Quote", icon: FilePlus2 },
        { id: "invoices", label: "Sales Invoices", icon: Receipt, badge: invoices.length },
      ],
    },
    {
      title: "Purchase & Stock",
      items: [
        { id: "purchases", label: "Purchase Bills (ITC)", icon: ShoppingBag, badge: purchases.length },
        { id: "inventory", label: "Inventory & Stock", icon: Boxes, badge: kpis.lowStockItems.length || undefined },
      ],
    },
    {
      title: "Cash & Parties",
      items: [
        { id: "expenses", label: "Expenses & Cashbook", icon: Wallet },
        { id: "parties", label: "Parties (Cust / Supp)", icon: Users, badge: parties.length },
      ],
    },
    {
      title: "GST & Accounting",
      items: [
        { id: "eway-bills", label: "E-Way Bills", icon: Truck, badge: kpis.activeEwbs },
        { id: "reports", label: "Reports (P&L · GSTR)", icon: BarChart3 },
        { id: "help", label: "Help & HSN Finder", icon: HelpCircle },
        { id: "settings", label: "Business Settings", icon: Settings },
      ],
    },
  ];

  const filteredInvoices = invoices.filter((i) => {
    const q = invSearch.toLowerCase();
    return (!q || i.invoice_number.toLowerCase().includes(q) || i.buyer_name.toLowerCase().includes(q) || (i.buyer_gstin || "").toLowerCase().includes(q))
      && (invPayFilter === "all" || i.payment_status === invPayFilter);
  });

  const maxChartVal = Math.max(1, kpis.salesTotal, kpis.purchaseTotal, kpis.expenseTotal);

  const pendingRecParties = new Set(
    invoices
      .filter((i) => i.doc_type !== "Proforma Invoice" && (Number(i.grand_total) || 0) > (Number(i.paid_amount) || 0))
      .map((i) => i.buyer_name)
  ).size;
  const pendingPaySuppliers = purchases.filter((p) => p.payment_status !== "Paid").length;

  const chartPoints = useMemo(() => {
    const base = Math.max(kpis.salesTotal, 10000);
    if (chartRange === "fy") {
      return [
        { lbl: "Apr", v: Math.round(base * 0.42) },
        { lbl: "Jun", v: Math.round(base * 0.65) },
        { lbl: "Aug", v: Math.round(base * 0.54) },
        { lbl: "Oct", v: Math.round(base * 0.78) },
        { lbl: "Nov", v: Math.round(base * 0.86) },
        { lbl: "Now", v: Math.round(kpis.salesTotal) },
      ];
    }
    return [
      { lbl: "Wk 1", v: Math.round(base * 0.32) },
      { lbl: "Wk 2", v: Math.round(base * 0.24) },
      { lbl: "Wk 3", v: Math.round(base * 0.48) },
      { lbl: "Wk 4", v: Math.round(base * 0.68) },
      { lbl: "Prev", v: Math.round(base * 0.82) },
      { lbl: "Today", v: Math.round(kpis.salesTotal) },
    ];
  }, [kpis.salesTotal, chartRange]);

  const svgChart = useMemo(() => {
    const w = 640, h = 190, padX = 24, padY = 18;
    const maxV = Math.max(...chartPoints.map((p) => p.v), 1000);
    const pts = chartPoints.map((p, idx) => {
      const x = padX + (idx * (w - padX * 2)) / (chartPoints.length - 1);
      const y = h - padY - ((p.v / maxV) * (h - padY * 2));
      return { ...p, x, y };
    });
    const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h - padY} L ${pts[0].x.toFixed(1)} ${h - padY} Z`;
    return { w, h, pts, linePath, areaPath };
  }, [chartPoints]);

  return (
    <div className="min-h-screen bg-[#f2f5f9] text-ink-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {drawerOpen && (
        <div onClick={() => setDrawerOpen(false)} className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden" />
      )}

      {/* ==================== LEFT DARK EXPANDABLE SIDEBAR (v6) ==================== */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[252px] bg-[#131b2e] text-slate-300 flex flex-col justify-between transition-transform lg:translate-x-0 shrink-0 ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
            <button type="button" onClick={() => { setView("overview"); setDrawerOpen(false); }} className="text-left">
              <LedgerfyLogo variant="dark" size="sm" showTagline />
            </button>
            <button type="button" onClick={() => setDrawerOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Open Anything (Cmd+K) */}
          <div className="px-3 pt-3 pb-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs text-slate-300 transition"
            >
              <span className="flex items-center gap-2"><Search className="w-3.5 h-3.5 text-brand-400" /><span>Open Anything</span></span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 text-slate-400 font-mono">⌘K</kbd>
            </button>
          </div>

          {/* Expandable Navigation Menu */}
          <nav className="flex-1 px-2 py-1 space-y-0.5 overflow-y-auto text-[13px]">
            <button
              type="button"
              onClick={() => { setView("overview"); setDrawerOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg font-semibold transition border-l-[3px] ${
                view === "overview"
                  ? "bg-gradient-to-r from-indigo-600/30 to-emerald-500/15 text-white border-brand-500"
                  : "border-transparent text-slate-300 hover:bg-[#1d2842] hover:text-white"
              }`}
            >
              <LayoutDashboard className={`w-4 h-4 ${view === "overview" ? "text-brand-400" : "text-slate-400"}`} />
              <span>Home</span>
            </button>

            {/* Parties Accordion */}
            <div>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => toggleMenu("parties", "parties")}
                  className={`flex-1 flex items-center justify-between px-3 py-2 rounded-lg font-medium transition border-l-[3px] ${
                    view === "parties"
                      ? "bg-gradient-to-r from-indigo-600/30 to-emerald-500/15 text-white border-brand-500"
                      : "border-transparent text-slate-300 hover:bg-[#1d2842] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5"><Users className="w-4 h-4 text-slate-400" /><span>Parties</span></span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${openMenus.parties ? "rotate-180" : ""}`} />
                </button>
                <button type="button" onClick={() => setPartyModalOpen(true)} title="Add Party" className="p-1.5 mr-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              {openMenus.parties && (
                <div className="space-y-0.5 mt-0.5 mb-1 pl-7 pr-2 text-xs">
                  <button type="button" onClick={() => { setView("parties"); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Party Details ({parties.length})</button>
                  <button type="button" onClick={() => { setView("parties"); setDrawerOpen(false); notify("Click Statement / Khata on any party"); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Party Khata / Ledger</button>
                  <button type="button" onClick={() => { setInvPayFilter("Unpaid"); setView("invoices"); setDrawerOpen(false); }} className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                    <span>Payment Reminders</span>
                    {overdueAging.list.length > 0 && <span className="text-[10px] px-1.5 rounded-full bg-rose-500/20 text-rose-300 font-bold">{overdueAging.list.length}</span>}
                  </button>
                </div>
              )}
            </div>

            {/* Items & Stock Accordion */}
            <div>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => toggleMenu("items", "inventory")}
                  className={`flex-1 flex items-center justify-between px-3 py-2 rounded-lg font-medium transition border-l-[3px] ${
                    view === "inventory"
                      ? "bg-gradient-to-r from-indigo-600/30 to-emerald-500/15 text-white border-brand-500"
                      : "border-transparent text-slate-300 hover:bg-[#1d2842] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5"><Boxes className="w-4 h-4 text-slate-400" /><span>Items &amp; Stock</span></span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${openMenus.items ? "rotate-180" : ""}`} />
                </button>
                <button type="button" onClick={() => setItemModalOpen(true)} title="Add Item" className="p-1.5 mr-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              {openMenus.items && (
                <div className="space-y-0.5 mt-0.5 mb-1 pl-7 pr-2 text-xs">
                  <button type="button" onClick={() => { setView("inventory"); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Products &amp; Services ({items.length})</button>
                  <button type="button" onClick={() => { setView("inventory"); setDrawerOpen(false); notify(`${kpis.lowStockItems.length} low-stock item(s)`); }} className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                    <span>Low Stock Alerts</span>
                    {kpis.lowStockItems.length > 0 && <span className="text-[10px] px-1.5 rounded-full bg-amber-500/20 text-amber-300 font-bold">{kpis.lowStockItems.length}</span>}
                  </button>
                  <button type="button" onClick={() => { setBarcodeSheetOpen(true); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Print Barcode Labels</button>
                </div>
              )}
            </div>

            {/* Sale Accordion */}
            <div>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => toggleMenu("sale", "invoices")}
                  className={`flex-1 flex items-center justify-between px-3 py-2 rounded-lg font-medium transition border-l-[3px] ${
                    view === "invoices" || view === "new-invoice"
                      ? "bg-gradient-to-r from-indigo-600/30 to-emerald-500/15 text-white border-brand-500"
                      : "border-transparent text-slate-300 hover:bg-[#1d2842] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5"><Receipt className="w-4 h-4 text-slate-400" /><span>Sale</span></span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${openMenus.sale ? "rotate-180" : ""}`} />
                </button>
                <button type="button" onClick={() => startSaleWithType("Tax Invoice")} title="New Sale" className="p-1.5 mr-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              {openMenus.sale && (
                <div className="space-y-0.5 mt-0.5 mb-1 pl-7 pr-2 text-xs">
                  <button type="button" onClick={() => { setInvPayFilter("all"); setView("invoices"); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Sale Invoices ({invoices.length})</button>
                  <button type="button" onClick={() => startSaleWithType("Proforma Invoice")} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Estimate / Quotation</button>
                  <button type="button" onClick={openQuickPayIn} className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                    <span>Payment-In (Receipt)</span><span className="text-brand-400 font-bold">+</span>
                  </button>
                  <button type="button" onClick={() => startSaleWithType("Delivery Challan")} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Delivery Challan</button>
                  <button type="button" onClick={() => startSaleWithType("Credit Note")} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Credit Note / Return</button>
                  <button type="button" onClick={() => startSaleWithType("Tax Invoice", true)} className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                    <span>POS Quick Bill (80mm)</span><span className="text-[9px] px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-400 font-bold">FAST</span>
                  </button>
                </div>
              )}
            </div>

            {/* Purchase & Expense Accordion */}
            <div>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => toggleMenu("purchase", "purchases")}
                  className={`flex-1 flex items-center justify-between px-3 py-2 rounded-lg font-medium transition border-l-[3px] ${
                    view === "purchases"
                      ? "bg-gradient-to-r from-indigo-600/30 to-emerald-500/15 text-white border-brand-500"
                      : "border-transparent text-slate-300 hover:bg-[#1d2842] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5"><ShoppingBag className="w-4 h-4 text-slate-400" /><span>Purchase &amp; Expense</span></span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${openMenus.purchase ? "rotate-180" : ""}`} />
                </button>
                <button type="button" onClick={() => setPurchaseModalOpen(true)} title="Add Purchase" className="p-1.5 mr-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              {openMenus.purchase && (
                <div className="space-y-0.5 mt-0.5 mb-1 pl-7 pr-2 text-xs">
                  <button type="button" onClick={() => { setView("purchases"); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Purchase Bills ({purchases.length})</button>
                  <button type="button" onClick={openQuickPayOut} className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                    <span>Payment-Out (Payout)</span><span className="text-rose-400 font-bold">-</span>
                  </button>
                  <button type="button" onClick={() => { setExpModalOpen(true); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Daily Expenses ({expenses.length})</button>
                </div>
              )}
            </div>

            {/* Cash & Bank Accordion */}
            <div>
              <button
                type="button"
                onClick={() => toggleMenu("cash", "expenses")}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium transition border-l-[3px] ${
                  view === "expenses"
                    ? "bg-gradient-to-r from-indigo-600/30 to-emerald-500/15 text-white border-brand-500"
                    : "border-transparent text-slate-300 hover:bg-[#1d2842] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5"><Landmark className="w-4 h-4 text-slate-400" /><span>Cash &amp; Bank</span></span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${openMenus.cash ? "rotate-180" : ""}`} />
              </button>
              {openMenus.cash && (
                <div className="space-y-0.5 mt-0.5 mb-1 pl-7 pr-2 text-xs">
                  <button type="button" onClick={() => { setView("expenses"); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Daybook &amp; Cashflow</button>
                  <button type="button" onClick={() => { setBankModalOpen(true); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Bank &amp; UPI Accounts</button>
                </div>
              )}
            </div>

            {/* E-Way Bills */}
            <button
              type="button"
              onClick={() => { setView("eway-bills"); setDrawerOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium transition border-l-[3px] ${
                view === "eway-bills"
                  ? "bg-gradient-to-r from-indigo-600/30 to-emerald-500/15 text-white border-brand-500"
                  : "border-transparent text-slate-300 hover:bg-[#1d2842] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5"><Truck className="w-4 h-4 text-slate-400" /><span>E-Way Bills</span></span>
              {kpis.needEwb.length > 0 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold">{kpis.needEwb.length}</span>
              )}
            </button>

            {/* Reports & GSTR Accordion */}
            <div>
              <button
                type="button"
                onClick={() => toggleMenu("reports", "reports")}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium transition border-l-[3px] ${
                  view === "reports"
                    ? "bg-gradient-to-r from-indigo-600/30 to-emerald-500/15 text-white border-brand-500"
                    : "border-transparent text-slate-300 hover:bg-[#1d2842] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5"><BarChart3 className="w-4 h-4 text-slate-400" /><span>Reports &amp; GSTR</span></span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${openMenus.reports ? "rotate-180" : ""}`} />
              </button>
              {openMenus.reports && (
                <div className="space-y-0.5 mt-0.5 mb-1 pl-7 pr-2 text-xs">
                  <button type="button" onClick={() => { setRepTab("gstr1"); setView("reports"); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">GSTR-1 (Sales)</button>
                  <button type="button" onClick={() => { setRepTab("gstr3b"); setView("reports"); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">GSTR-3B &amp; ITC</button>
                  <button type="button" onClick={() => { setRepTab("pnl"); setView("reports"); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Profit &amp; Loss</button>
                  <button type="button" onClick={downloadCaMonthlyPack} className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                    <span>Download CA Pack</span><span className="text-[10px] text-indigo-400 font-bold">CSV</span>
                  </button>
                </div>
              )}
            </div>

            {/* Sync, Utilities & Settings */}
            <div className="pt-2 mt-2 border-t border-white/10 space-y-0.5">
              <div>
                <button type="button" onClick={() => toggleMenu("sync")} className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-[#1d2842] transition">
                  <span className="flex items-center gap-2.5"><RefreshCw className="w-4 h-4 text-slate-400" /><span>Sync &amp; Backup</span></span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${openMenus.sync ? "rotate-180" : ""}`} />
                </button>
                {openMenus.sync && (
                  <div className="space-y-0.5 mt-0.5 mb-1 pl-7 pr-2 text-xs">
                    <button type="button" onClick={() => { setStaffModalOpen(true); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Staff &amp; User Roles</button>
                    <button type="button" onClick={downloadFullBackupJson} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Backup Data (JSON)</button>
                    <button type="button" onClick={exportInvoicesCsv} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">Export Sales CSV</button>
                  </div>
                )}
              </div>

              <div>
                <button type="button" onClick={() => toggleMenu("util")} className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-[#1d2842] transition">
                  <span className="flex items-center gap-2.5"><Wrench className="w-4 h-4 text-slate-400" /><span>Utilities</span></span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${openMenus.util ? "rotate-180" : ""}`} />
                </button>
                {openMenus.util && (
                  <div className="space-y-0.5 mt-0.5 mb-1 pl-7 pr-2 text-xs">
                    <button type="button" onClick={() => { setGstCalcOpen(true); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">GST Calculator</button>
                    <button type="button" onClick={() => { setView("help"); setDrawerOpen(false); }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">HSN &amp; Tax Finder</button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => { setView("settings"); setDrawerOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                  view === "settings" ? "text-white bg-[#1d2842]" : "text-slate-400 hover:text-white hover:bg-[#1d2842]"
                }`}
              >
                <Settings className="w-4 h-4" /><span>Settings</span>
              </button>
            </div>
          </nav>
        </div>

        {/* Bottom Company Pill */}
        <div className="p-3 border-t border-white/10 bg-[#0d1424] flex items-center justify-between gap-2">
          <button type="button" onClick={() => setView("settings")} className="min-w-0 text-left flex-1">
            <div className="text-xs font-bold text-white truncate">{org.name}</div>
            <div className="text-[10px] font-mono text-slate-400 truncate">{org.gstin} · FY 26-27</div>
          </button>
          <button type="button" onClick={handleSignOut} title="Sign Out" className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/5 shrink-0">
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* ==================== MAIN WORKSPACE ==================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean White Command Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button type="button" onClick={() => setDrawerOpen(true)} className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600">
              <Menu className="w-4 h-4" />
            </button>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  setInvSearch(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && globalSearch.trim()) setView("invoices");
                }}
                placeholder="Search Transactions, Parties, GSTIN..."
                className="w-full pl-9 pr-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setStaffPrivacyMode((v) => !v);
                notify(!staffPrivacyMode ? "Staff Privacy Mode ON — Profit & Purchase Rates hidden" : "Owner Mode ON — Full access restored");
              }}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition ${
                staffPrivacyMode ? "border-amber-300 bg-amber-50 text-amber-900 font-bold" : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
              }`}
            >
              {staffPrivacyMode ? <ShieldAlert className="w-3.5 h-3.5 text-amber-600" /> : <Shield className="w-3.5 h-3.5 text-brand-600" />}
              <span>{staffPrivacyMode ? "Staff Mode" : "Owner Mode"}</span>
            </button>

            <button
              type="button"
              onClick={() => setExpModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>+ Expense</span>
            </button>

            <button
              type="button"
              onClick={() => startSaleWithType("Tax Invoice")}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Sale</span>
            </button>

            <button
              type="button"
              onClick={() => setPurchaseModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Purchase</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-5 max-w-[1440px] w-full mx-auto space-y-5">
          {/* Migration 002 Reminder Banner */}
          {needsMigration002 && (
            <div className="rounded-2xl bg-indigoBrand-50 border border-indigoBrand-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-indigoBrand-600 shrink-0 mt-0.5" />
                <div className="text-xs text-indigoBrand-900">
                  <strong>One-time 30-second DB upgrade needed:</strong> Run <code className="bg-white px-1.5 py-0.5 rounded font-mono">supabase/migrations/002_full_accounting_suite.sql</code> in Supabase SQL Editor to activate <strong>Purchase Bills (ITC)</strong> and <strong>Daily Expenses</strong> saving.
                </div>
              </div>
            </div>
          )}

          {/* ==================== 1. HOME DASHBOARD (v6 DESKTOP LAYOUT) ==================== */}
          {view === "overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                {/* LEFT 8 COLS */}
                <div className="xl:col-span-8 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div
                      onClick={() => { setInvPayFilter("Unpaid"); setView("invoices"); }}
                      className="cursor-pointer bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:border-brand-500/60 transition flex items-start justify-between"
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-500">Total Receivable</div>
                        <div className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight font-mono">
                          {staffPrivacyMode ? "••••••" : fmtINR(kpis.toCollect)}
                        </div>
                        <div className="text-xs text-slate-500 mt-1.5">
                          From <strong className="text-slate-700">{pendingRecParties} Parties</strong> ·{" "}
                          <span className="text-amber-600 font-semibold">{overdueAging.list.length} Overdue</span>
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                        <ArrowDownLeft className="w-5 h-5" />
                      </div>
                    </div>

                    <div
                      onClick={() => setView("purchases")}
                      className="cursor-pointer bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:border-rose-400/60 transition flex items-start justify-between"
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-500">Total Payable</div>
                        <div className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight font-mono">
                          {staffPrivacyMode ? "••••••" : fmtINR(kpis.toPay)}
                        </div>
                        <div className="text-xs text-slate-500 mt-1.5">
                          To <strong className="text-slate-700">{pendingPaySuppliers} Suppliers</strong> ·{" "}
                          <span className="text-brand-600 font-semibold">{fmtINR(kpis.inputItc)} ITC</span>
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                        <ArrowUpRight className="w-5 h-5" />
                      </div>
                    </div>
                  </div>

                  {/* Live Sales Area Chart (Zero-dependency crisp SVG) */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                      <div>
                        <div className="text-xs font-semibold text-slate-500">Total Sale</div>
                        <div className="flex items-baseline gap-2.5 mt-1">
                          <span className="text-2xl font-extrabold text-slate-900 font-mono">
                            {staffPrivacyMode ? "••••••" : fmtINR(kpis.salesTotal)}
                          </span>
                          <span className="text-xs font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full">
                            {invoices.length} Bills · Out GST {fmtINR(kpis.outputGst)}
                          </span>
                        </div>
                      </div>
                      <select
                        value={chartRange}
                        onChange={(e) => setChartRange(e.target.value as any)}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        <option value="month">This Month</option>
                        <option value="quarter">Last 90 Days</option>
                        <option value="fy">FY 2026-27</option>
                      </select>
                    </div>
                    <div className="w-full overflow-hidden">
                      <svg viewBox={`0 0 ${svgChart.w} ${svgChart.h + 24}`} className="w-full h-52">
                        <defs>
                          <linearGradient id="lfAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        <path d={svgChart.areaPath} fill="url(#lfAreaGrad)" />
                        <path d={svgChart.linePath} fill="none" stroke="#4f46e5" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                        {svgChart.pts.map((pt) => (
                          <g key={pt.lbl}>
                            <circle cx={pt.x} cy={pt.y} r="4.5" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
                            <text x={pt.x} y={svgChart.h + 14} textAnchor="middle" className="fill-slate-400 text-[11px] font-medium">{pt.lbl}</text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  </div>

                  {/* Most Used Reports Bar */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Most Used Reports</span>
                      <button type="button" onClick={() => setView("reports")} className="text-xs font-bold text-indigo-600 hover:underline">View All &rarr;</button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <button type="button" onClick={() => { setRepTab("gstr1"); setView("reports"); }} className="flex items-center justify-between px-3.5 py-3 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 text-xs font-semibold text-slate-800 transition"><span>Sale Report</span><ChevronRight className="w-4 h-4 text-slate-400" /></button>
                      <button type="button" onClick={() => { setRepTab("gstr3b"); setView("reports"); }} className="flex items-center justify-between px-3.5 py-3 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 text-xs font-semibold text-slate-800 transition"><span>GSTR-3B &amp; ITC</span><ChevronRight className="w-4 h-4 text-slate-400" /></button>
                      <button type="button" onClick={() => setView("expenses")} className="flex items-center justify-between px-3.5 py-3 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 text-xs font-semibold text-slate-800 transition"><span>Daybook Report</span><ChevronRight className="w-4 h-4 text-slate-400" /></button>
                      <button type="button" onClick={() => setView("parties")} className="flex items-center justify-between px-3.5 py-3 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 text-xs font-semibold text-slate-800 transition"><span>Party Statement</span><ChevronRight className="w-4 h-4 text-slate-400" /></button>
                    </div>
                  </div>
                </div>

                {/* RIGHT 4 COLS */}
                <div className="xl:col-span-4 space-y-4">
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Business Snapshot</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700">Live</span>
                    </div>
                    <div className="divide-y divide-slate-100 text-xs">
                      <div className="py-2.5 flex items-center justify-between"><span className="flex items-center gap-2 text-slate-600"><Wallet className="w-4 h-4 text-brand-600" /> Cash in Hand</span><span className="font-mono font-bold">{staffPrivacyMode ? "••••" : fmtINR(kpis.cashBalance)}</span></div>
                      <div className="py-2.5 flex items-center justify-between"><span className="flex items-center gap-2 text-slate-600"><Landmark className="w-4 h-4 text-indigo-600" /> Bank / UPI Net</span><span className="font-mono font-bold">{staffPrivacyMode ? "••••" : fmtINR(kpis.bankBalance)}</span></div>
                      <div className="py-2.5 flex items-center justify-between"><span className="flex items-center gap-2 text-slate-600"><Boxes className="w-4 h-4 text-amber-600" /> Stock Valuation</span><span className="font-mono font-bold">{staffPrivacyMode ? "••••" : fmtINR(kpis.stockValuation)}</span></div>
                      <div className="py-2.5 flex items-center justify-between"><span className="flex items-center gap-2 text-slate-600"><TrendingUp className="w-4 h-4 text-emerald-600" /> Est. Net Profit</span><span className="font-mono font-extrabold text-brand-700">{staffPrivacyMode ? "••••" : fmtINR(kpis.netProfit)}</span></div>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">GST &amp; E-Way Bill</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">{kpis.needEwb.length} Pending EWB</span>
                    </div>
                    <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-semibold text-indigo-700">GSTR-3B Net Payable</div>
                        <div className="text-lg font-extrabold font-mono text-slate-900">{staffPrivacyMode ? "••••" : fmtINR(kpis.netGstPayable)}</div>
                      </div>
                      <button type="button" onClick={downloadCaMonthlyPack} className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">CA Pack</button>
                    </div>
                    <button type="button" onClick={() => setView("eway-bills")} className="w-full py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-brand-600" /><span>Open E-Way Bill Center</span>
                    </button>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Overdue Receivables</span>
                      <span className="text-[11px] font-bold text-rose-600">{overdueAging.list.length} Due</span>
                    </div>
                    <div className="space-y-2 text-xs">
                      {overdueAging.list.slice(0, 3).map((inv) => (
                        <div key={inv.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="min-w-0 pr-2">
                            <div className="font-bold text-slate-800 truncate">{inv.buyer_name}</div>
                            <div className="text-[10px] text-rose-600 font-semibold">{fmtINR(inv.balance)} · {inv.daysOverdue}d overdue</div>
                          </div>
                          <button type="button" onClick={() => shareInvoiceOnWhatsApp(inv)} className="px-2.5 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-[11px] font-bold shrink-0">Remind</button>
                        </div>
                      ))}
                      {overdueAging.list.length === 0 && (
                        <div className="text-brand-700 bg-brand-50 rounded-xl p-3 font-semibold">All customer dues are on time!</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Day Book Feed */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-ink-900">Recent Transactions (Day Book)</h2>
                  <button type="button" onClick={() => { setRepTab("daybook"); setView("reports"); }} className="text-xs font-bold text-indigoBrand-600 hover:underline">Open Full Day Book &rarr;</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-400 uppercase border-b border-slate-200">
                      <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Party / Title</th><th className="px-4 py-3">Ref #</th><th className="px-4 py-3 text-right">Money In</th><th className="px-4 py-3 text-right">Money Out</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dayBookEntries.slice(0, 8).map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-mono text-slate-500">{row.date}</td>
                          <td className="px-4 py-3 font-semibold">{row.type}</td>
                          <td className="px-4 py-3 font-bold text-ink-900">{row.party}</td>
                          <td className="px-4 py-3 font-mono text-slate-500">{row.ref}</td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-brand-700">{row.inAmt > 0 ? fmtINR(row.inAmt) : "-"}</td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-rose-600">{row.outAmt > 0 ? fmtINR(row.outAmt) : "-"}</td>
                        </tr>
                      ))}
                      {dayBookEntries.length === 0 && (
                        <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No transactions yet. Click <strong>+ Add Sale</strong>, <strong>+ Purchase</strong>, or <strong>+ Expense</strong> to start!</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. CREATE SALE / QUOTATION ==================== */}
          {view === "new-invoice" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-extrabold text-ink-900">Create Sale Invoice / Quotation</h1>
                  <p className="text-xs text-slate-500">Next #: <strong className="font-mono">{org.invoice_prefix}{String(org.next_invoice_seq).padStart(4, "0")}</strong> · Press <kbd className="px-1.5 py-0.5 bg-white border rounded text-[10px]">Alt+A</kbd> to add row</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${invCalc.isInter ? "bg-indigoBrand-50 text-indigoBrand-700 border border-indigoBrand-200" : "bg-brand-50 text-brand-700 border border-brand-200"}`}>
                  {invCalc.isInter ? "INTER-STATE (IGST)" : "INTRA-STATE (CGST + SGST)"}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <h2 className="text-xs font-bold uppercase text-slate-400">1. Document Type</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Type</label>
                      <select value={docType} onChange={(e) => setDocType(e.target.value as any)} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs">
                        <option value="Tax Invoice">Tax Invoice (GST)</option>
                        <option value="Proforma Invoice">Quotation / Estimate</option>
                        <option value="Bill of Supply">Bill of Supply (Non-GST)</option>
                        <option value="Delivery Challan">Delivery Challan</option>
                        <option value="Credit Note">Credit Note / Return</option>
                      </select>
                    </div>
                    <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">PO Number</label><input type="text" value={poNumber} onChange={(e) => setPoNumber(e.target.value)} placeholder="Optional" className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Date</label><input type="date" value={invDate} onChange={(e) => setInvDate(e.target.value)} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs" /></div>
                    <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Due Date</label><input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs" /></div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                    <input type="checkbox" checked={roundOffEnabled} onChange={(e) => setRoundOffEnabled(e.target.checked)} className="rounded text-indigoBrand-600" />
                    <span>Auto Round-Off to ₹1</span>
                  </label>
                </div>

                <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xs font-bold uppercase text-slate-400">2. Customer &amp; GSTIN Fetch</h2>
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
                      className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs bg-slate-50"
                    >
                      <option value="">-- Pick Saved Party --</option>
                      {parties.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.state_code})</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Buyer GSTIN</label>
                      <div className="flex gap-1.5">
                        <input type="text" maxLength={15} value={buyerGstin} onChange={(e) => { const v = e.target.value.toUpperCase(); setBuyerGstin(v); if (v.length >= 2 && GST_STATES.some((s) => s.code === v.slice(0, 2))) setBuyerState(v.slice(0, 2)); }} placeholder="15-digit GSTIN" className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-mono uppercase" />
                        <button type="button" onClick={fetchGstinForBuyer} className="px-3 py-2 rounded-xl bg-ink-900 text-white text-xs font-bold shrink-0">Fetch</button>
                      </div>
                    </div>
                    <div className="sm:col-span-7"><label className="block text-[11px] font-semibold text-slate-600 mb-1">Buyer Name *</label><input type="text" value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs" /></div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Place of Supply *</label><select value={buyerState} onChange={(e) => setBuyerState(e.target.value)} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs">{GST_STATES.map((s) => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}</select></div>
                    <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">WhatsApp / Phone</label><input type="text" value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} placeholder="10-digit mobile" className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs" /></div>
                    <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Pincode *</label><input type="text" maxLength={6} value={buyerPin} onChange={(e) => setBuyerPin(e.target.value)} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-mono" /></div>
                  </div>
                  <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Address *</label><input type="text" value={buyerAddr} onChange={(e) => setBuyerAddr(e.target.value)} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs" /></div>
                </div>
              </div>

              {/* Line Items */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase text-slate-400">3. Line Items &amp; Barcode Quick-Scan</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <ScanBarcode className="w-3.5 h-3.5 text-indigoBrand-600 absolute left-2.5 top-2" />
                      <input
                        type="text"
                        value={barcodeInput}
                        onChange={(e) => setBarcodeInput(e.target.value)}
                        onKeyDown={handleBarcodeScan}
                        placeholder="Scan barcode / HSN + Enter"
                        className="pl-8 pr-3 py-1.5 rounded-xl border border-indigoBrand-200 bg-indigoBrand-50/40 text-xs w-52 focus:ring-2 focus:ring-indigoBrand-500 focus:outline-none"
                      />
                    </div>
                    <button type="button" onClick={() => setLines((p) => [...p, { itemId: "", description: "", hsnSac: "4802", qty: 1, unit: "PCS", rate: 0, discountPct: 0, gstRate: 18 }])} className="px-3 py-1.5 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">+ Add Row</button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[820px]">
                    <thead className="bg-slate-50 text-slate-400 uppercase border-b border-slate-200">
                      <tr><th className="p-3 w-8">#</th><th className="p-3 min-w-[230px]">Item</th><th className="p-2 w-24">HSN</th><th className="p-2 w-20 text-right">Qty</th><th className="p-2 w-20">Unit</th><th className="p-2 w-28 text-right">Rate</th><th className="p-2 w-20 text-right">Disc%</th><th className="p-2 w-24">GST%</th><th className="p-3 w-28 text-right">Total</th><th className="p-2 w-10"></th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {lines.map((l, idx) => {
                        const tot = l.qty * l.rate * (1 - l.discountPct / 100) * (1 + l.gstRate / 100);
                        return (
                          <tr key={idx}>
                            <td className="p-3 text-slate-400 font-mono">{idx + 1}</td>
                            <td className="p-2 space-y-1">
                              <select
                                value={l.itemId}
                                onChange={(e) => {
                                  const it = items.find((x) => x.id === e.target.value);
                                  if (!it) return;
                                  setLines((prev) => prev.map((r, i) => (i === idx ? { ...r, itemId: it.id, description: it.name, hsnSac: it.hsn_sac, unit: it.unit, rate: Number(it.rate), gstRate: Number(it.gst_rate) as any } : r)));
                                }}
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px]"
                              >
                                <option value="">-- Pick from Inventory --</option>
                                {items.map((it) => <option key={it.id} value={it.id}>{it.name} (₹{it.rate} · Stock: {it.stock_qty})</option>)}
                              </select>
                              <input type="text" value={l.description} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r)))} placeholder="Item description *" className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs" />
                            </td>
                            <td className="p-2"><input type="text" list="ledgerfy-hsn-list" value={l.hsnSac} onChange={(e) => {
                                const code = e.target.value;
                                const hit = findHsnByCode(code);
                                setLines((p) => p.map((r, i) => (i === idx ? { ...r, hsnSac: code, ...(hit ? { gstRate: hit.gst, description: r.description || hit.name } : {}) } : r)));
                              }} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-mono" /></td>
                            <td className="p-2"><input type="number" min={0.01} step="any" value={l.qty} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, qty: Number(e.target.value) } : r)))} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-right font-mono" /></td>
                            <td className="p-2"><input type="text" value={l.unit} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, unit: e.target.value } : r)))} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs uppercase" /></td>
                            <td className="p-2"><input type="number" min={0} step="0.01" value={l.rate} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, rate: Number(e.target.value) } : r)))} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-right font-mono" /></td>
                            <td className="p-2"><input type="number" min={0} max={100} value={l.discountPct} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, discountPct: Number(e.target.value) } : r)))} className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-right font-mono" /></td>
                            <td className="p-2"><select value={l.gstRate} onChange={(e) => setLines((p) => p.map((r, i) => (i === idx ? { ...r, gstRate: Number(e.target.value) as any } : r)))} className="w-full rounded-lg border border-slate-200 px-1.5 py-1.5 text-xs font-mono">{[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}</select></td>
                            <td className="p-3 text-right font-mono font-bold">{fmtINR(tot)}</td>
                            <td className="p-2 text-center">{lines.length > 1 && <button type="button" onClick={() => setLines((p) => p.filter((_, i) => i !== idx))} className="text-rose-600 font-bold">×</button>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals Bar */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Freight (₹)</label><input type="number" min={0} value={freight} onChange={(e) => setFreight(Number(e.target.value))} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-mono" /></div>
                    <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Freight GST%</label><select value={freightGst} onChange={(e) => setFreightGst(Number(e.target.value))} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"><option value={0}>0%</option><option value={5}>5%</option><option value={12}>12%</option><option value={18}>18%</option></select></div>
                    <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Payment Status</label><select value={payStatus} onChange={(e) => setPayStatus(e.target.value as any)} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"><option value="Unpaid">Unpaid (Credit)</option><option value="Partial">Partial</option><option value="Paid">Paid</option></select></div>
                  </div>
                  {payStatus !== "Unpaid" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Amount Received</label><input type="number" value={payStatus === "Paid" ? invCalc.grand : paidAmt} onChange={(e) => setPaidAmt(Number(e.target.value))} className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-mono" /></div>
                      <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Mode (Cash / UPI / Bank)</label><input type="text" value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="Cash / UPI / NEFT" className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs" /></div>
                    </div>
                  )}
                  <div className={`rounded-xl border p-3 text-xs ${invCalc.ewbRequired ? "bg-amber-50 border-amber-300 text-amber-900" : "bg-brand-50/70 border-brand-200 text-brand-900"}`}>
                    <strong>{invCalc.ewbRequired ? "E-Way Bill Mandatory (Rule 138)" : "E-Way Bill Optional"}:</strong> Taxable consignment {fmtINR(invCalc.ewbConsignment)} vs limit {fmtINR(invCalc.ewbLimit)}.
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#0b162c] text-white rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-300"><span>Taxable Value</span><span className="font-mono font-bold">{fmtINR(invCalc.taxable)}</span></div>
                    {invCalc.isInter ? (
                      <div className="flex justify-between text-slate-300"><span>IGST</span><span className="font-mono text-brand-400">{fmtINR(invCalc.igst)}</span></div>
                    ) : (
                      <>
                        <div className="flex justify-between text-slate-300"><span>CGST</span><span className="font-mono text-brand-400">{fmtINR(invCalc.cgst)}</span></div>
                        <div className="flex justify-between text-slate-300"><span>SGST</span><span className="font-mono text-brand-400">{fmtINR(invCalc.sgst)}</span></div>
                      </>
                    )}
                    <div className="flex justify-between pt-3 border-t border-white/15 items-baseline">
                      <span className="text-sm font-bold text-brand-400">Grand Total</span>
                      <span className="text-2xl font-extrabold font-mono">{fmtINR(invCalc.grand)}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 italic">{numberToIndianWords(invCalc.grand)}</div>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <button type="button" disabled={savingInv} onClick={() => saveInvoice("list")} className="w-full py-2.5 rounded-xl bg-ledgerfy-gradient text-white font-bold text-xs">{savingInv ? "Saving..." : `Save ${docType}`}</button>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" disabled={savingInv} onClick={() => saveInvoice("print")} className="py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs">Save &amp; Print A4</button>
                      <button type="button" disabled={savingInv} onClick={() => saveInvoice("ewb")} className="py-2 rounded-xl bg-brand-700 hover:bg-brand-600 text-white font-semibold text-xs">Save &amp; E-Way Bill</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 3. SALES INVOICES LEDGER ==================== */}
          {view === "invoices" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-extrabold text-ink-900">Sales Invoices &amp; Quotations</h1>
                <div className="flex gap-2">
                  <button type="button" onClick={exportInvoicesCsv} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"><Download className="w-3.5 h-3.5" /> CSV</button>
                  <button type="button" onClick={() => setView("new-invoice")} className="px-3.5 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">+ New Sale</button>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap gap-2.5">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input type="text" value={invSearch} onChange={(e) => setInvSearch(e.target.value)} placeholder="Search invoice #, buyer, GSTIN..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <select value={invPayFilter} onChange={(e) => setInvPayFilter(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs">
                  <option value="all">All Payments</option><option value="Paid">Paid</option><option value="Partial">Partial</option><option value="Unpaid">Unpaid</option>
                </select>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-400 uppercase border-b border-slate-200">
                      <tr><th className="p-3.5">Invoice #</th><th className="p-3.5">Buyer</th><th className="p-3.5 text-right">Total</th><th className="p-3.5">Payment</th><th className="p-3.5">E-Way Bill</th><th className="p-3.5 text-right">Actions</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredInvoices.map((i) => (
                        <tr key={i.id} className="hover:bg-slate-50/70">
                          <td className="p-3.5 font-mono font-bold">{i.invoice_number}<div className="text-[10px] text-slate-400 font-sans">{i.invoice_date} · {i.doc_type}</div></td>
                          <td className="p-3.5 font-semibold">{i.buyer_name}<div className="text-[10px] font-mono text-slate-400">{i.buyer_gstin || "B2C"}</div></td>
                          <td className="p-3.5 text-right font-mono font-bold">{fmtINR(i.grand_total)}</td>
                          <td className="p-3.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${i.payment_status === "Paid" ? "bg-brand-50 text-brand-700" : i.payment_status === "Partial" ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-700"}`}>{i.payment_status}</span>
                            {i.payment_status !== "Paid" && (
                              <div><button type="button" onClick={() => { setPayModalInv(i); setPayInputAmt(Math.max(0, Number(i.grand_total) - Number(i.paid_amount))); }} className="text-[10px] text-indigoBrand-600 font-bold hover:underline mt-0.5">+ Payment-In</button></div>
                            )}
                          </td>
                          <td className="p-3.5">
                            {i.ewb_no ? (
                              <button type="button" onClick={() => { const e = ewbs.find((x) => x.ewb_no === i.ewb_no); if (e) { setPreviewMode("ewb"); setPreviewData(e); } }} className="font-mono font-bold text-brand-700 underline">{i.ewb_no}</button>
                            ) : (
                              <button type="button" onClick={() => { setEwbInvId(i.id); setEwbTab("new"); setView("eway-bills"); }} className="text-[11px] font-bold text-amber-700 hover:underline">Generate &rarr;</button>
                            )}
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap space-x-1">
                            {i.doc_type === "Proforma Invoice" && (
                              <button type="button" onClick={() => duplicateInvoiceToStudio(i, true)} className="px-2 py-1 rounded-lg bg-amber-100 text-amber-900 font-bold text-[11px]">Convert to Bill</button>
                            )}
                            <button type="button" onClick={() => copyPublicInvoiceLink(i.id)} title="Copy Public Invoice & UPI Pay Link" className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-50 text-sky-700 font-bold text-[11px]"><Link2 className="w-3 h-3" /> Link</button>
                            <button type="button" onClick={() => shareInvoiceOnWhatsApp(i)} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"><MessageCircle className="w-3 h-3" /> WA</button>
                            <button type="button" onClick={() => duplicateInvoiceToStudio(i, false)} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigoBrand-50 text-indigoBrand-700 font-bold text-[11px]"><Copy className="w-3 h-3" /> Repeat</button>
                            <button type="button" onClick={() => { setPreviewMode("invoice"); setPreviewData(i); }} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-ink-900 font-bold text-[11px]"><Printer className="w-3 h-3" /> A4</button>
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

          {/* ==================== 4. PURCHASE BILLS (ITC + STOCK-IN) ==================== */}
          {view === "purchases" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-extrabold text-ink-900">Purchase Bills &amp; Input Tax Credit (ITC)</h1>
                  <p className="text-xs text-slate-500">Recording a purchase bill automatically increases your inventory stock and tracks GST Input Tax Credit.</p>
                </div>
                <button type="button" onClick={() => setPurchaseModalOpen(true)} className="px-4 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">+ Record Purchase Bill</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500">Total Purchases</div><div className="text-xl font-extrabold mt-1">{fmtINR(kpis.purchaseTotal)}</div></div>
                <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500">Total Input GST (ITC)</div><div className="text-xl font-extrabold text-brand-700 mt-1">{fmtINR(kpis.inCgst + kpis.inSgst + kpis.inIgst)}</div></div>
                <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500">Payable to Suppliers</div><div className="text-xl font-extrabold text-rose-600 mt-1">{fmtINR(kpis.toPay)}</div></div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-400 uppercase border-b border-slate-200">
                    <tr><th className="p-3.5">Bill # &amp; Date</th><th className="p-3.5">Supplier &amp; GSTIN</th><th className="p-3.5 text-right">Taxable</th><th className="p-3.5 text-right">GST ITC</th><th className="p-3.5 text-right">Total</th><th className="p-3.5">Status</th><th className="p-3.5 text-right">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {purchases.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3.5 font-mono font-bold">{p.bill_number}<div className="text-[10px] text-slate-400 font-sans">{p.bill_date}</div></td>
                        <td className="p-3.5 font-semibold">{p.supplier_name}<div className="text-[10px] font-mono text-slate-400">{p.supplier_gstin || "Unregistered"}</div></td>
                        <td className="p-3.5 text-right font-mono">{fmtINR(p.taxable_total)}</td>
                        <td className="p-3.5 text-right font-mono text-brand-700 font-bold">{fmtINR(Number(p.cgst_itc) + Number(p.sgst_itc) + Number(p.igst_itc))}</td>
                        <td className="p-3.5 text-right font-mono font-bold">{fmtINR(p.grand_total)}</td>
                        <td className="p-3.5"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.payment_status === "Paid" ? "bg-brand-50 text-brand-700" : "bg-rose-100 text-rose-700"}`}>{p.payment_status}</span></td>
                        <td className="p-3.5 text-right">{p.payment_status !== "Paid" && <button type="button" onClick={() => handleMarkPurchasePaid(p)} className="text-indigoBrand-600 font-bold hover:underline">Mark Paid</button>}</td>
                      </tr>
                    ))}
                    {purchases.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate-400">No purchase bills recorded yet. Click <strong>+ Record Purchase Bill</strong> to add supplier stock &amp; claim ITC.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== 5. INVENTORY & STOCK ==================== */}
          {view === "inventory" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-extrabold text-ink-900">Inventory &amp; Stock Management</h1>
                  <p className="text-xs text-slate-500">Total Valuation: <strong>{staffPrivacyMode ? "••••••" : fmtINR(kpis.stockValuation)}</strong> · {kpis.lowStockItems.length} low-stock alerts</p>
                </div>
                <button type="button" onClick={() => setItemModalOpen(true)} className="px-4 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">+ Add Item</button>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
                <input type="text" value={itemSearch} onChange={(e) => setItemSearch(e.target.value)} placeholder="Search item name, category, HSN..." className="w-full max-w-sm rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-400 uppercase border-b border-slate-200">
                    <tr><th className="p-3.5">Item</th><th className="p-3.5">HSN</th><th className="p-3.5 text-right">Sale Price</th>{!staffPrivacyMode && <th className="p-3.5 text-right">Purchase Price</th>}<th className="p-3.5 text-center">GST</th><th className="p-3.5 text-right">In Stock</th><th className="p-3.5 text-right">Quick Adjust</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.filter((i) => !itemSearch || i.name.toLowerCase().includes(itemSearch.toLowerCase()) || i.hsn_sac.includes(itemSearch)).map((it) => {
                      const isLow = Number(it.stock_qty || 0) <= Number(it.low_stock_alert || 10);
                      return (
                        <tr key={it.id}>
                          <td className="p-3.5 font-semibold">{it.name}<div className="text-[10px] text-slate-400">{it.category}</div></td>
                          <td className="p-3.5 font-mono">{it.hsn_sac}</td>
                          <td className="p-3.5 text-right font-mono font-bold">{fmtINR(it.rate)}/{it.unit}</td>
                          {!staffPrivacyMode && <td className="p-3.5 text-right font-mono text-slate-500">{fmtINR(it.purchase_price || 0)}</td>}
                          <td className="p-3.5 text-center"><span className="px-2 py-0.5 rounded-full bg-indigoBrand-50 text-indigoBrand-700 font-bold text-[10px]">{it.gst_rate}%</span></td>
                          <td className="p-3.5 text-right font-mono">
                            <span className={`font-bold ${isLow ? "text-rose-600" : "text-ink-900"}`}>{it.stock_qty} {it.unit}</span>
                            {isLow && <div className="text-[10px] text-rose-600 font-bold">Low Stock</div>}
                          </td>
                          <td className="p-3.5 text-right space-x-1">
                            <button type="button" onClick={() => handleAdjustStock(it.id, 10)} className="px-2 py-1 rounded-lg bg-brand-50 text-brand-700 font-bold text-[11px]">+10</button>
                            <button type="button" onClick={() => handleAdjustStock(it.id, -1)} className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px]">-1</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== 6. DAILY EXPENSES & CASHBOOK ==================== */}
          {view === "expenses" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-extrabold text-ink-900">Daily Cash &amp; Business Expenses</h1>
                  <p className="text-xs text-slate-500">Track rent, staff salaries, electricity, freight, tea/pantry, and daily Cash vs Bank/UPI outflow.</p>
                </div>
                <button type="button" onClick={() => setExpModalOpen(true)} className="px-4 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">+ Add Daily Expense</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500">Total Expenses</div><div className="text-xl font-extrabold text-rose-600 mt-1">{fmtINR(kpis.expenseTotal)}</div></div>
                <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500">Net Cash-in-Hand</div><div className="text-xl font-extrabold text-ink-900 mt-1">{staffPrivacyMode ? "••••" : fmtINR(kpis.cashBalance)}</div></div>
                <div className="bg-white rounded-2xl border border-slate-200 p-4"><div className="text-xs text-slate-500">Net Bank / UPI Balance</div><div className="text-xl font-extrabold text-brand-700 mt-1">{staffPrivacyMode ? "••••" : fmtINR(kpis.bankBalance)}</div></div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-400 uppercase border-b border-slate-200">
                    <tr><th className="p-3.5">Date</th><th className="p-3.5">Category</th><th className="p-3.5">Description / Vendor</th><th className="p-3.5">Mode</th><th className="p-3.5 text-right">Amount</th><th className="p-3.5 text-right">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.map((ex) => (
                      <tr key={ex.id}>
                        <td className="p-3.5 font-mono text-slate-500">{ex.expense_date}</td>
                        <td className="p-3.5"><span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-[10px]">{ex.category}</span></td>
                        <td className="p-3.5 font-semibold">{ex.title}<div className="text-[10px] text-slate-400">{ex.vendor_name || "-"}</div></td>
                        <td className="p-3.5 font-bold">{ex.payment_mode}</td>
                        <td className="p-3.5 text-right font-mono font-bold text-rose-600">{fmtINR(ex.amount)}</td>
                        <td className="p-3.5 text-right"><button type="button" onClick={() => handleDeleteExpense(ex.id)} className="text-rose-600 font-semibold hover:underline">Del</button></td>
                      </tr>
                    ))}
                    {expenses.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate-400">No daily expenses logged yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== 7. PARTIES (CUSTOMERS & SUPPLIERS) ==================== */}
          {view === "parties" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
                  {(["all", "customer", "supplier"] as const).map((t) => (
                    <button key={t} type="button" onClick={() => setPartyFilter(t)} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize ${partyFilter === t ? "bg-white text-ink-900 shadow-sm" : "text-slate-600"}`}>{t === "all" ? "All Parties" : t + "s"}</button>
                  ))}
                </div>
                <button type="button" onClick={() => setPartyModalOpen(true)} className="px-4 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">+ Add Party (GSTIN Fetch)</button>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-400 uppercase border-b border-slate-200">
                    <tr><th className="p-3.5">Party Name</th><th className="p-3.5">Type</th><th className="p-3.5">GSTIN</th><th className="p-3.5">State &amp; Pin</th><th className="p-3.5">Phone</th><th className="p-3.5 text-right">Khata</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parties.filter((p) => partyFilter === "all" || (p.party_type || "customer") === partyFilter).map((p) => (
                      <tr key={p.id}>
                        <td className="p-3.5 font-semibold">{p.name}<div className="text-[10px] text-slate-400">{p.address}</div></td>
                        <td className="p-3.5 capitalize"><span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold">{p.party_type || "customer"}</span></td>
                        <td className="p-3.5 font-mono">{p.gstin || "Unregistered"}</td>
                        <td className="p-3.5">{getStateLabel(p.state_code)} · {p.pincode}</td>
                        <td className="p-3.5">{p.phone || "-"}</td>
                        <td className="p-3.5 text-right"><button type="button" onClick={() => setStatementParty(p)} className="px-2.5 py-1 rounded-lg bg-indigoBrand-50 hover:bg-indigoBrand-100 text-indigoBrand-700 font-bold text-[11px]">Statement</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== 8. E-WAY BILLS ==================== */}
          {view === "eway-bills" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-extrabold text-ink-900">E-Way Bill Center (Rule 138)</h1>
                <div className="flex gap-2">
                  <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
                    <button type="button" onClick={() => setEwbTab("list")} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${ewbTab === "list" ? "bg-white text-ink-900 shadow-sm" : "text-slate-600"}`}>Generated</button>
                    <button type="button" onClick={() => setEwbTab("new")} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${ewbTab === "new" ? "bg-white text-ink-900 shadow-sm" : "text-slate-600"}`}>+ Generate</button>
                  </div>
                  <button type="button" onClick={() => downloadFile("Ledgerfy_NIC_EWB.json", JSON.stringify({ version: "1.0.0420", billLists: ewbs.filter((e) => e.status === "Active") }, null, 2), "application/json")} className="px-3.5 py-2 rounded-xl bg-ink-900 text-white text-xs font-bold">NIC JSON</button>
                </div>
              </div>
              {ewbTab === "list" ? (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-400 uppercase border-b border-slate-200">
                      <tr><th className="p-3.5">EWB No</th><th className="p-3.5">Invoice</th><th className="p-3.5">Consignee</th><th className="p-3.5">Vehicle</th><th className="p-3.5">Valid Until</th><th className="p-3.5 text-right">Value</th><th className="p-3.5 text-right">Print</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ewbs.map((e) => (
                        <tr key={e.id}>
                          <td className="p-3.5 font-mono font-bold">{e.ewb_no}</td>
                          <td className="p-3.5 font-mono">{e.doc_no}</td>
                          <td className="p-3.5">{e.to_name}</td>
                          <td className="p-3.5 font-mono font-bold">{e.vehicle_no}</td>
                          <td className="p-3.5 font-mono">{new Date(e.valid_until).toLocaleDateString("en-IN")}</td>
                          <td className="p-3.5 text-right font-mono font-bold">{fmtINR(e.total_value)}</td>
                          <td className="p-3.5 text-right"><button type="button" onClick={() => { setPreviewMode("ewb"); setPreviewData(e); }} className="text-indigoBrand-600 font-bold hover:underline">EWB-01</button></td>
                        </tr>
                      ))}
                      {ewbs.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate-400">No E-Way Bills yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              ) : (
                <form onSubmit={handleGenerateEwb} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 max-w-2xl">
                  <select required value={ewbInvId} onChange={(e) => setEwbInvId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs">
                    <option value="">-- Select Invoice --</option>
                    {invoices.filter((i) => !i.ewb_no).map((i) => <option key={i.id} value={i.id}>{i.invoice_number} · {i.buyer_name} ({fmtINR(i.grand_total)})</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-3">
                    <select value={ewbMode} onChange={(e) => setEwbMode(e.target.value as any)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs"><option value="1">1 - Road</option><option value="2">2 - Rail</option><option value="3">3 - Air</option><option value="4">4 - Ship</option></select>
                    <select value={ewbVehType} onChange={(e) => setEwbVehType(e.target.value as any)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs"><option value="R">Regular (200km/d)</option><option value="O">ODC (20km/d)</option></select>
                    <input type="text" required value={ewbVehNo} onChange={(e) => setEwbVehNo(e.target.value.toUpperCase())} placeholder="Vehicle No *" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono uppercase" />
                    <input type="number" required min={1} value={ewbDist} onChange={(e) => setEwbDist(Number(e.target.value))} placeholder="Distance km *" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
                    <input type="text" value={ewbTransName} onChange={(e) => setEwbTransName(e.target.value)} placeholder="Transporter Name" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                    <input type="text" value={ewbLrNo} onChange={(e) => setEwbLrNo(e.target.value)} placeholder="LR / GR No" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                  </div>
                  <button type="submit" disabled={generatingEwb} className="px-5 py-2.5 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">{generatingEwb ? "Generating..." : "Generate Form GST EWB-01"}</button>
                </form>
              )}
            </div>
          )}

          {/* ==================== 9. ACCOUNTING & GST REPORTS ==================== */}
          {view === "reports" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-extrabold text-ink-900">Accounting &amp; GST Reports</h1>
                <div className="flex flex-wrap items-center gap-2">
                  <input type="month" value={caMonth} onChange={(e) => setCaMonth(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono" />
                  <button type="button" onClick={downloadCaMonthlyPack} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ink-900 hover:bg-ink-800 text-white text-xs font-bold">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-brand-400" /> CA Monthly Pack
                  </button>
                  <button type="button" onClick={() => downloadFile("Ledgerfy_GSTR1.json", JSON.stringify({ gstin: org.gstin, hsn: hsnSummary }, null, 2), "application/json")} className="px-3.5 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">GSTR-1 JSON</button>
                </div>
              </div>
              <div className="inline-flex flex-wrap rounded-xl bg-slate-200/70 p-1 gap-1">
                {[
                  { id: "pnl", label: "Profit & Loss" },
                  { id: "gstr3b", label: "GSTR-3B (Net Tax)" },
                  { id: "daybook", label: "Day Book" },
                  { id: "gstr1", label: "GSTR-1 Sales" },
                  { id: "hsn", label: "HSN Summary" },
                ].map((t) => (
                  <button key={t.id} type="button" onClick={() => setRepTab(t.id as any)} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${repTab === t.id ? "bg-white text-ink-900 shadow-sm" : "text-slate-600"}`}>{t.label}</button>
                ))}
              </div>

              {repTab === "pnl" && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-3 text-sm">
                  <h2 className="font-extrabold text-ink-900 border-b pb-2">Profit &amp; Loss Statement (Excl. GST)</h2>
                  <div className="flex justify-between"><span>Sales Revenue (Taxable)</span><span className="font-mono font-bold text-brand-700">{fmtINR(kpis.salesTaxable)}</span></div>
                  <div className="flex justify-between"><span>Less: Cost of Purchases (Taxable)</span><span className="font-mono font-bold text-rose-600">- {fmtINR(kpis.purchaseTaxable)}</span></div>
                  <div className="flex justify-between"><span>Less: Operating Expenses</span><span className="font-mono font-bold text-rose-600">- {fmtINR(kpis.expenseTotal)}</span></div>
                  <div className="flex justify-between pt-3 border-t text-base font-extrabold">
                    <span>Net Business Profit</span>
                    <span className={`font-mono ${kpis.netProfit >= 0 ? "text-brand-700" : "text-rose-600"}`}>{fmtINR(kpis.netProfit)}</span>
                  </div>
                </div>
              )}

              {repTab === "gstr3b" && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-3 text-xs">
                  <h2 className="text-sm font-extrabold text-ink-900 border-b pb-2">GSTR-3B Monthly Tax Liability Summary</h2>
                  <div className="grid grid-cols-4 font-bold text-slate-400 uppercase pb-1"><span>Tax Head</span><span className="text-right">Output (Sales)</span><span className="text-right">Input ITC (Purchases)</span><span className="text-right">Net Payable</span></div>
                  <div className="grid grid-cols-4 py-1.5 border-b"><span>CGST</span><span className="text-right font-mono">{fmtINR(kpis.outCgst)}</span><span className="text-right font-mono text-brand-700">{fmtINR(kpis.inCgst)}</span><span className="text-right font-mono font-bold">{fmtINR(Math.max(0, kpis.outCgst - kpis.inCgst))}</span></div>
                  <div className="grid grid-cols-4 py-1.5 border-b"><span>SGST</span><span className="text-right font-mono">{fmtINR(kpis.outSgst)}</span><span className="text-right font-mono text-brand-700">{fmtINR(kpis.inSgst)}</span><span className="text-right font-mono font-bold">{fmtINR(Math.max(0, kpis.outSgst - kpis.inSgst))}</span></div>
                  <div className="grid grid-cols-4 py-1.5 border-b"><span>IGST</span><span className="text-right font-mono">{fmtINR(kpis.outIgst)}</span><span className="text-right font-mono text-brand-700">{fmtINR(kpis.inIgst)}</span><span className="text-right font-mono font-bold">{fmtINR(Math.max(0, kpis.outIgst - kpis.inIgst))}</span></div>
                  <div className="grid grid-cols-4 pt-2 text-sm font-extrabold"><span>Total</span><span className="text-right font-mono">{fmtINR(kpis.outputGst)}</span><span className="text-right font-mono text-brand-700">{fmtINR(kpis.inputItc)}</span><span className="text-right font-mono text-indigoBrand-700">{fmtINR(kpis.netGstPayable)}</span></div>
                </div>
              )}

              {repTab === "daybook" && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="p-4 border-b flex items-center gap-3">
                    <span className="text-xs font-bold">Filter Date:</span>
                    <input type="date" value={dayBookDate} onChange={(e) => setDayBookDate(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs" />
                    <button type="button" onClick={() => setDayBookDate("")} className="text-xs font-bold text-indigoBrand-600 hover:underline">Show All Dates</button>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-400 uppercase border-b"><tr><th className="p-3.5">Date</th><th className="p-3.5">Type</th><th className="p-3.5">Particulars</th><th className="p-3.5 text-right">In</th><th className="p-3.5 text-right">Out</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {dayBookEntries.filter((r) => !dayBookDate || r.date === dayBookDate).map((r) => (
                        <tr key={r.id}><td className="p-3.5 font-mono">{r.date}</td><td className="p-3.5">{r.type}</td><td className="p-3.5 font-semibold">{r.party} ({r.ref})</td><td className="p-3.5 text-right font-mono text-brand-700 font-bold">{r.inAmt > 0 ? fmtINR(r.inAmt) : "-"}</td><td className="p-3.5 text-right font-mono text-rose-600 font-bold">{r.outAmt > 0 ? fmtINR(r.outAmt) : "-"}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {repTab === "gstr1" && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-400 uppercase border-b"><tr><th className="p-3.5">Party &amp; GSTIN</th><th className="p-3.5">Invoice #</th><th className="p-3.5">State</th><th className="p-3.5 text-right">Taxable</th><th className="p-3.5 text-right">Total</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoices.filter((i) => i.doc_type !== "Proforma Invoice").map((i) => (
                        <tr key={i.id}><td className="p-3.5 font-semibold">{i.buyer_name}<div className="text-[10px] font-mono text-slate-400">{i.buyer_gstin || "B2C"}</div></td><td className="p-3.5 font-mono">{i.invoice_number}</td><td className="p-3.5">{getStateLabel(i.buyer_state_code)}</td><td className="p-3.5 text-right font-mono">{fmtINR(i.taxable_total)}</td><td className="p-3.5 text-right font-mono font-bold">{fmtINR(i.grand_total)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {repTab === "hsn" && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-400 uppercase border-b"><tr><th className="p-3.5">HSN/SAC</th><th className="p-3.5 text-center">Rate</th><th className="p-3.5 text-right">Qty</th><th className="p-3.5 text-right">Taxable</th><th className="p-3.5 text-right">CGST</th><th className="p-3.5 text-right">SGST</th><th className="p-3.5 text-right">IGST</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {hsnSummary.map((h) => (
                        <tr key={`${h.hsn}-${h.rate}`}><td className="p-3.5 font-mono font-bold">{h.hsn}</td><td className="p-3.5 text-center">{h.rate}%</td><td className="p-3.5 text-right font-mono">{h.qty}</td><td className="p-3.5 text-right font-mono">{fmtINR(h.taxable)}</td><td className="p-3.5 text-right font-mono">{fmtINR(h.cgst)}</td><td className="p-3.5 text-right font-mono">{fmtINR(h.sgst)}</td><td className="p-3.5 text-right font-mono">{fmtINR(h.igst)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ==================== 9B. HELP & HSN FINDER ==================== */}
          {view === "help" && (
            <HelpAndHsnView
              org={org}
              counts={{ parties: parties.length, items: items.length, invoices: invoices.length, ewbs: ewbs.length, purchases: purchases.length }}
              onNavigate={(v) => setView(v)}
              onQuickAddItem={(h) => {
                setIName(h.name);
                setICat(h.category);
                setIHsn(h.hsn);
                setIGst(h.gst);
                setItemModalOpen(true);
              }}
            />
          )}

          {/* ==================== 10. SETTINGS ==================== */}
          {view === "settings" && staffPrivacyMode && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 max-w-lg">
              <div className="text-sm font-bold text-amber-950">Settings Locked in Staff Mode</div>
              <p className="text-xs text-amber-800 mt-1">Switch back to <strong>Owner Mode</strong> in the top bar to edit GSTIN, bank details, or numbering.</p>
            </div>
          )}
          {view === "settings" && !staffPrivacyMode && (
            <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 max-w-3xl">
              <h1 className="text-lg font-extrabold text-ink-900">Business Profile &amp; Bank Settings</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Business Name</label><input type="text" required value={settingsForm.name || ""} onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
                <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">GSTIN</label><input type="text" required maxLength={15} value={settingsForm.gstin || ""} onChange={(e) => setSettingsForm({ ...settingsForm, gstin: e.target.value.toUpperCase() })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono uppercase" /></div>
                <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Home State</label><select value={settingsForm.state_code || "06"} onChange={(e) => setSettingsForm({ ...settingsForm, state_code: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs">{GST_STATES.map((s) => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}</select></div>
                <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Phone</label><input type="text" value={settingsForm.phone || ""} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
                <div className="sm:col-span-2"><label className="block text-[11px] font-semibold text-slate-600 mb-1">Dispatch Address</label><input type="text" value={settingsForm.dispatch_address || ""} onChange={(e) => setSettingsForm({ ...settingsForm, dispatch_address: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
                <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Bank Name</label><input type="text" value={settingsForm.bank_name || ""} onChange={(e) => setSettingsForm({ ...settingsForm, bank_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
                <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Account No</label><input type="text" value={settingsForm.bank_account_no || ""} onChange={(e) => setSettingsForm({ ...settingsForm, bank_account_no: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" /></div>
                <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">IFSC</label><input type="text" value={settingsForm.bank_ifsc || ""} onChange={(e) => setSettingsForm({ ...settingsForm, bank_ifsc: e.target.value.toUpperCase() })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" /></div>
                <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">UPI ID (Invoice QR)</label><input type="text" value={settingsForm.upi_id || ""} onChange={(e) => setSettingsForm({ ...settingsForm, upi_id: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
                <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Invoice Prefix</label><input type="text" value={settingsForm.invoice_prefix || ""} onChange={(e) => setSettingsForm({ ...settingsForm, invoice_prefix: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" /></div>
                <div><label className="block text-[11px] font-semibold text-slate-600 mb-1">Next Seq #</label><input type="number" min={1} value={settingsForm.next_invoice_seq || 1} onChange={(e) => setSettingsForm({ ...settingsForm, next_invoice_seq: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" /></div>
              </div>
              <button type="submit" disabled={savingSettings} className="px-5 py-2.5 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">{savingSettings ? "Saving..." : "Save Settings"}</button>
            </form>
          )}
        </main>
      </div>

      {/* ===== RECORD PURCHASE BILL MODAL ===== */}
      {purchaseModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3">
            <h3 className="text-sm font-extrabold">Record Purchase Bill (Auto Stock-In &amp; GST ITC)</h3>
            <form onSubmit={handleSavePurchase} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input type="text" required value={purBillNo} onChange={(e) => setPurBillNo(e.target.value)} placeholder="Supplier Bill # *" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
                <input type="date" required value={purDate} onChange={(e) => setPurDate(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              </div>
              <div className="flex gap-2">
                <input type="text" maxLength={15} value={purSupplierGstin} onChange={(e) => { const v = e.target.value.toUpperCase(); setPurSupplierGstin(v); if (v.length >= 2 && GST_STATES.some((s) => s.code === v.slice(0, 2))) setPurSupplierState(v.slice(0, 2)); }} placeholder="Supplier GSTIN (optional)" className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono uppercase" />
                <button type="button" onClick={fetchGstinForSupplier} className="px-3 py-2 rounded-xl bg-ink-900 text-white text-xs font-bold">Fetch</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="text" required value={purSupplierName} onChange={(e) => setPurSupplierName(e.target.value)} placeholder="Supplier Name *" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                <select value={purSupplierState} onChange={(e) => setPurSupplierState(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs">{GST_STATES.map((s) => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}</select>
              </div>
              <select
                value={purItemId}
                onChange={(e) => {
                  const it = items.find((x) => x.id === e.target.value);
                  setPurItemId(e.target.value);
                  if (it) { setPurDesc(it.name); setPurHsn(it.hsn_sac); setPurRate(Number(it.purchase_price || it.rate)); setPurGst(Number(it.gst_rate) as any); }
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                <option value="">-- Link Inventory Item (Auto Stock-In) --</option>
                {items.map((it) => <option key={it.id} value={it.id}>{it.name} (Cur Stock: {it.stock_qty})</option>)}
              </select>
              <input type="text" required value={purDesc} onChange={(e) => setPurDesc(e.target.value)} placeholder="Purchased Item Description *" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              <div className="grid grid-cols-4 gap-2">
                <input type="text" value={purHsn} onChange={(e) => setPurHsn(e.target.value)} placeholder="HSN" className="rounded-xl border border-slate-200 px-2 py-2 text-xs font-mono" />
                <input type="number" min={1} required value={purQty} onChange={(e) => setPurQty(Number(e.target.value))} placeholder="Qty" className="rounded-xl border border-slate-200 px-2 py-2 text-xs font-mono" />
                <input type="number" min={0} step="0.01" required value={purRate} onChange={(e) => setPurRate(Number(e.target.value))} placeholder="Rate" className="rounded-xl border border-slate-200 px-2 py-2 text-xs font-mono" />
                <select value={purGst} onChange={(e) => setPurGst(Number(e.target.value) as any)} className="rounded-xl border border-slate-200 px-2 py-2 text-xs font-mono">{[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}</select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={purPayStatus} onChange={(e) => setPurPayStatus(e.target.value as any)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs"><option value="Paid">Paid</option><option value="Unpaid">Unpaid (Credit)</option></select>
                <select value={purPayMode} onChange={(e) => setPurPayMode(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs"><option value="Bank">Bank / NEFT</option><option value="UPI">UPI</option><option value="Cash">Cash</option></select>
              </div>
              <div className="flex items-center justify-between pt-2">
                <div className="text-xs font-bold">Total: <span className="font-mono text-indigoBrand-700">{fmtINR(purQty * purRate * (1 + purGst / 100))}</span></div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setPurchaseModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
                  <button type="submit" disabled={savingPur} className="px-4 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">{savingPur ? "Saving..." : "Save Purchase"}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== ADD DAILY EXPENSE MODAL ===== */}
      {expModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3">
            <h3 className="text-sm font-extrabold">Log Daily Cash / Bank Expense</h3>
            <form onSubmit={handleSaveExpense} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input type="date" required value={expDate} onChange={(e) => setExpDate(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs">{EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
              </div>
              <input type="text" required value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Expense Description (e.g. Diesel / Courier / Tea) *" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={1} step="0.01" required value={expAmt || ""} onChange={(e) => setExpAmt(Number(e.target.value))} placeholder="Total Amount (₹) *" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
                <select value={expMode} onChange={(e) => setExpMode(e.target.value as any)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs"><option value="Cash">Cash</option><option value="UPI">UPI</option><option value="Bank">Bank</option><option value="Card">Card</option></select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="text" value={expVendor} onChange={(e) => setExpVendor(e.target.value)} placeholder="Paid To / Vendor" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                <input type="number" min={0} step="0.01" value={expGst} onChange={(e) => setExpGst(Number(e.target.value))} placeholder="GST Input (if any)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setExpModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
                <button type="submit" disabled={savingExp} className="px-4 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">{savingExp ? "Saving..." : "Save Expense"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== ADD PARTY MODAL ===== */}
      {partyModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3">
            <h3 className="text-sm font-extrabold">Add Customer / Supplier</h3>
            <form onSubmit={handleSaveParty} className="space-y-3">
              <div className="rounded-xl bg-indigoBrand-50 border border-indigoBrand-200 p-3 space-y-2">
                <div className="flex gap-2">
                  <input type="text" maxLength={15} value={pGstin} onChange={(e) => { const v = e.target.value.toUpperCase(); setPGstin(v); if (v.length >= 2 && GST_STATES.some((s) => s.code === v.slice(0, 2))) setPState(v.slice(0, 2)); }} placeholder="15-digit GSTIN" className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono uppercase" />
                  <button type="button" onClick={fetchGstinForPartyModal} className="px-3 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">Fetch</button>
                </div>
                {pLookupMsg && <div className="text-[11px] text-indigoBrand-700 font-semibold">{pLookupMsg}</div>}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input type="text" required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Party Name *" className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                <select value={pType} onChange={(e) => setPType(e.target.value as any)} className="rounded-xl border border-slate-200 px-2 py-2 text-xs"><option value="customer">Customer</option><option value="supplier">Supplier</option><option value="both">Both</option></select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={pState} onChange={(e) => setPState(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs">{GST_STATES.map((s) => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}</select>
                <input type="text" required maxLength={6} value={pPin} onChange={(e) => setPPin(e.target.value)} placeholder="Pincode *" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
              </div>
              <input type="text" required value={pAddr} onChange={(e) => setPAddr(e.target.value)} placeholder="Address *" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              <input type="text" value={pPhone} onChange={(e) => setPPhone(e.target.value)} placeholder="Phone / WhatsApp" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPartyModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">Save Party</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== ADD ITEM MODAL ===== */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3">
            <h3 className="text-sm font-extrabold">Add Inventory Item</h3>
            <form onSubmit={handleSaveItem} className="space-y-3">
              <input type="text" required value={iName} onChange={(e) => setIName(e.target.value)} placeholder="Item Name *" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <select value={iCat} onChange={(e) => setICat(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs">
                  <option value="Stationery">Stationery</option><option value="Housekeeping">Housekeeping</option><option value="Printing Services">Printing Services</option>
                  <option value="Pantry & Disposables">Pantry &amp; Disposables</option><option value="Packing Material">Packing Material</option><option value="Computer & IT">Computer &amp; IT</option><option value="Corporate Gifts">Corporate Gifts</option>
                </select>
                <input type="text" list="ledgerfy-hsn-list" required value={iHsn} onChange={(e) => { const v = e.target.value; setIHsn(v); const hit = findHsnByCode(v); if (hit) setIGst(hit.gst); }} placeholder="HSN / SAC *" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input type="number" required min={0} step="0.01" value={iRate} onChange={(e) => setIRate(Number(e.target.value))} placeholder="Sale Price" className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-mono" />
                <input type="number" min={0} step="0.01" value={iPurPrice} onChange={(e) => setIPurPrice(Number(e.target.value))} placeholder="Purchase Price" className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-mono" />
                <select value={iGst} onChange={(e) => setIGst(Number(e.target.value) as any)} className="rounded-xl border border-slate-200 px-2 py-2 text-xs font-mono">{[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}</select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input type="text" value={iUnit} onChange={(e) => setIUnit(e.target.value)} placeholder="Unit" className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs uppercase" />
                <input type="number" min={0} value={iStock} onChange={(e) => setIStock(Number(e.target.value))} placeholder="Opening Stock" className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-mono" />
                <input type="number" min={0} value={iLowAlert} onChange={(e) => setILowAlert(Number(e.target.value))} placeholder="Low Alert Qty" className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-mono" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setItemModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">Save Item</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== PAYMENT-IN MODAL ===== */}
      {payModalInv && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3">
            <h3 className="text-sm font-extrabold">Record Payment-In — {payModalInv.invoice_number}</h3>
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <input type="number" step="0.01" min={0.01} required value={payInputAmt} onChange={(e) => setPayInputAmt(Number(e.target.value))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono" />
              <input type="text" value={payInputRef} onChange={(e) => setPayInputRef(e.target.value)} placeholder="Cash / UPI / NEFT UTR" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPayModalInv(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-ledgerfy-gradient text-white text-xs font-bold">Save Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== COMMAND PALETTE (Cmd+K) ===== */}
      {cmdOpen && (
        <div onClick={() => setCmdOpen(false)} className="fixed inset-0 z-50 bg-slate-900/60 flex items-start justify-center pt-20 p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-3 border-b border-slate-100 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to New Sale, Payment-In, GST Calculator, GSTR-3B..."
                className="flex-1 text-sm focus:outline-none"
              />
              <button type="button" onClick={() => setCmdOpen(false)} className="text-xs text-slate-400">ESC</button>
            </div>
            <div className="p-2 grid grid-cols-2 gap-1.5 text-xs">
              {[
                { l: "+ New Tax Invoice", fn: () => startSaleWithType("Tax Invoice") },
                { l: "+ POS Quick Bill (80mm)", fn: () => startSaleWithType("Tax Invoice", true) },
                { l: "+ Record Payment-In", fn: openQuickPayIn },
                { l: "+ Add Purchase (ITC)", fn: () => setPurchaseModalOpen(true) },
                { l: "+ Log Daily Expense", fn: () => setExpModalOpen(true) },
                { l: "Instant GST Calculator", fn: () => setGstCalcOpen(true) },
                { l: "Print Barcode Labels", fn: () => setBarcodeSheetOpen(true) },
                { l: "Download CA Monthly Pack", fn: downloadCaMonthlyPack },
                { l: "GSTR-3B & P&L Reports", fn: () => { setRepTab("gstr3b"); setView("reports"); } },
                { l: "Backup Data (JSON)", fn: downloadFullBackupJson },
              ]
                .filter((c) => !cmdQuery.trim() || c.l.toLowerCase().includes(cmdQuery.toLowerCase()))
                .map((c) => (
                  <button
                    key={c.l}
                    type="button"
                    onClick={() => { setCmdOpen(false); setCmdQuery(""); c.fn(); }}
                    className="p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 font-semibold text-left text-slate-800"
                  >
                    {c.l}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ===== PAYMENT-OUT MODAL ===== */}
      {payOutModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <form onSubmit={confirmPayOut} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 text-xs">
            <div className="flex justify-between items-center border-b pb-2.5">
              <h3 className="text-sm font-extrabold text-rose-700">Record Payment-Out (Supplier Payout)</h3>
              <button type="button" onClick={() => setPayOutModalOpen(false)} className="text-slate-400">✕</button>
            </div>
            <select value={payOutBillId} onChange={(e) => setPayOutBillId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" required>
              {purchases.filter((p) => p.payment_status !== "Paid").map((p) => (
                <option key={p.id} value={p.id}>{p.bill_number} · {p.supplier_name} ({fmtINR(p.grand_total)})</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayOutModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold">Mark Supplier Bill Paid</button>
            </div>
          </form>
        </div>
      )}

      {/* ===== INSTANT GST CALCULATOR MODAL ===== */}
      {gstCalcOpen && (() => {
        const base = gcType === "excl" ? gcAmt : gcAmt / (1 + gcRate / 100);
        const gstVal = gcType === "excl" ? gcAmt * (gcRate / 100) : gcAmt - base;
        const tot = base + gstVal;
        return (
          <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 text-xs">
              <div className="flex justify-between items-center border-b pb-2.5">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5"><Calculator className="w-4 h-4 text-indigo-600" /> Instant Indian GST Calculator</h3>
                <button type="button" onClick={() => setGstCalcOpen(false)} className="text-slate-400">✕</button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Amount (₹)</label>
                  <input type="number" value={gcAmt} onChange={(e) => setGcAmt(Number(e.target.value) || 0)} className="w-full mt-1 rounded-xl border border-slate-200 px-3 py-2 font-mono font-bold" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">GST Slab</label>
                  <select value={gcRate} onChange={(e) => setGcRate(Number(e.target.value))} className="w-full mt-1 rounded-xl border border-slate-200 px-3 py-2 font-bold">
                    {[5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}% GST</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={gcType} onChange={(e) => setGcType(e.target.value as any)} className="rounded-xl border border-slate-200 px-3 py-2 font-semibold">
                  <option value="excl">Exclusive (+ Add GST)</option>
                  <option value="incl">Inclusive (Reverse GST)</option>
                </select>
                <select value={gcSupply} onChange={(e) => setGcSupply(e.target.value as any)} className="rounded-xl border border-slate-200 px-3 py-2 font-semibold">
                  <option value="intra">Intra-State (CGST+SGST)</option>
                  <option value="inter">Inter-State (IGST)</option>
                </select>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
                <div className="flex justify-between"><span>Taxable Value</span><span className="font-mono font-bold">{fmtINR(Math.round(base))}</span></div>
                {gcSupply === "intra" ? (
                  <>
                    <div className="flex justify-between"><span>CGST ({gcRate / 2}%)</span><span className="font-mono font-bold text-indigo-700">{fmtINR(Math.round(gstVal / 2))}</span></div>
                    <div className="flex justify-between"><span>SGST ({gcRate / 2}%)</span><span className="font-mono font-bold text-indigo-700">{fmtINR(Math.round(gstVal / 2))}</span></div>
                  </>
                ) : (
                  <div className="flex justify-between"><span>IGST ({gcRate}%)</span><span className="font-mono font-bold text-indigo-700">{fmtINR(Math.round(gstVal))}</span></div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-200 font-extrabold text-sm"><span>Total Value</span><span className="font-mono text-brand-700">{fmtINR(Math.round(tot))}</span></div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ===== BANK & UPI ACCOUNTS MODAL ===== */}
      {bankModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 text-xs">
            <div className="flex justify-between items-center border-b pb-2.5">
              <h3 className="text-sm font-extrabold">Bank &amp; UPI Accounts</h3>
              <button type="button" onClick={() => setBankModalOpen(false)} className="text-slate-400">✕</button>
            </div>
            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex justify-between items-center">
              <div><div className="font-bold text-slate-900">{org.bank_name || "Primary Business Bank"}</div><div className="text-[11px] font-mono text-slate-500">UPI: {org.upi_id || "Set in Settings"}</div></div>
              <div className="font-mono font-extrabold text-indigo-700 text-sm">{staffPrivacyMode ? "••••" : fmtINR(kpis.bankBalance)}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-brand-50/70 border border-brand-100 flex justify-between items-center">
              <div><div className="font-bold text-slate-900">Cash in Hand (Counter)</div><div className="text-[11px] text-slate-500">Net of cash sales &amp; expenses</div></div>
              <div className="font-mono font-extrabold text-brand-700 text-sm">{staffPrivacyMode ? "••••" : fmtINR(kpis.cashBalance)}</div>
            </div>
            <button type="button" onClick={() => { setBankModalOpen(false); setView("settings"); }} className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold">Edit Bank / UPI in Settings</button>
          </div>
        </div>
      )}

      {/* ===== STAFF & ROLE ACCESS MODAL ===== */}
      {staffModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 text-xs">
            <div className="flex justify-between items-center border-b pb-2.5">
              <h3 className="text-sm font-extrabold">Staff &amp; Role Access Control</h3>
              <button type="button" onClick={() => setStaffModalOpen(false)} className="text-slate-400">✕</button>
            </div>
            <button type="button" onClick={() => { setStaffPrivacyMode(false); setStaffModalOpen(false); notify("Owner Mode active"); }} className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-brand-500 flex justify-between items-center">
              <div><div className="font-bold">Owner / Admin</div><div className="text-[11px] text-slate-500">Full access to Profit, Margins &amp; Bank</div></div>
              <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-bold text-[10px]">Full</span>
            </button>
            <button type="button" onClick={() => { setStaffPrivacyMode(true); setStaffModalOpen(false); notify("Staff Privacy Mode active"); }} className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-amber-500 flex justify-between items-center">
              <div><div className="font-bold">Billing Cashier (Staff Privacy)</div><div className="text-[11px] text-slate-500">Can make bills; hides Profit &amp; Purchase Rates</div></div>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">Masked</span>
            </button>
            <button type="button" onClick={() => { setStaffPrivacyMode(false); setStaffModalOpen(false); setRepTab("gstr3b"); setView("reports"); notify("Switched to CA GST Filing View"); }} className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-indigo-500 flex justify-between items-center">
              <div><div className="font-bold">Chartered Accountant (CA)</div><div className="text-[11px] text-slate-500">Direct access to GSTR-1, GSTR-3B &amp; Monthly Pack</div></div>
              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px]">GST</span>
            </button>
          </div>
        </div>
      )}

      {/* ===== BARCODE & MRP STICKER PRINT MODAL ===== */}
      {barcodeSheetOpen && (
        <div className="fixed inset-0 z-50 bg-ink-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 space-y-4 text-xs max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-2.5">
              <h3 className="text-sm font-extrabold">Product Barcode &amp; MRP Labels ({items.length})</h3>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-brand-500 text-white font-bold">Print Sheet</button>
                <button type="button" onClick={() => setBarcodeSheetOpen(false)} className="text-slate-400">✕</button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
              {items.map((it) => (
                <div key={it.id} className="border border-dashed border-slate-300 rounded-xl p-3 space-y-1">
                  <div className="font-extrabold text-[11px] truncate">{it.name}</div>
                  <div className="font-mono text-[10px] tracking-[0.2em] bg-slate-900 text-white py-1 rounded">||| {it.hsn_sac || "HSN"} |||</div>
                  <div className="flex justify-between text-[10px] font-mono pt-1"><span>HSN {it.hsn_sac}</span><span className="font-bold">₹{it.rate}</span></div>
                </div>
              ))}
              {items.length === 0 && <div className="col-span-3 py-8 text-slate-400">Add items in Inventory first to generate barcode stickers.</div>}
            </div>
          </div>
        </div>
      )}

      <datalist id="ledgerfy-hsn-list">
        {HSN_SAC_CATALOG.map((h) => (
          <option key={h.hsn} value={h.hsn}>{`${h.hsn} — ${h.name} (${h.gst}% GST)`}</option>
        ))}
      </datalist>

      <PrintPreviewModal mode={previewMode} data={previewData} org={org} onClose={() => setPreviewMode(null)} />
      <PartyStatementModal party={statementParty} org={org} invoices={invoices} purchases={purchases} onClose={() => setStatementParty(null)} />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-[#0b162c] text-white text-xs font-bold shadow-xl border border-brand-500/40">
          {toast}
        </div>
      )}
    </div>
  );
}
