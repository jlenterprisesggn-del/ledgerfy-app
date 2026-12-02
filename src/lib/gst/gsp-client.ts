import { calculateEwbValidity } from './validators';

export interface GstinProfile {
  gstin: string;
  legalName: string;
  tradeName: string;
  status: string;
  taxpayerType: string;
  stateCode: string;
  address: string;
  pincode: string;
  raw?: Record<string, any>;
}

export interface EwbGenerateInput {
  supplierGstin: string;
  supplyType: 'O' | 'I';
  subSupplyType: string;
  docType: 'INV' | 'BIL' | 'CHL';
  docNo: string;
  docDate: string; // YYYY-MM-DD
  fromPincode: string;
  fromStateCode: string;
  toGstin: string;
  toName: string;
  toPincode: string;
  toStateCode: string;
  mainHsn: string;
  taxableValue: number;
  cgstValue: number;
  sgstValue: number;
  igstValue: number;
  totalValue: number;
  transMode: '1' | '2' | '3' | '4';
  vehicleType: 'R' | 'O';
  vehicleNo: string;
  distanceKm: number;
  transporterName?: string;
  transporterId?: string;
  lrNo?: string;
  lrDate?: string;
}

const provider = (process.env.GSP_PROVIDER || 'mock').toLowerCase();

/**
 * 1. Fetch Live GSTIN Details from configured GSP (Sandbox.co.in / gstincheck.co.in / mock)
 */
export async function fetchGstinFromGsp(gstin: string): Promise<GstinProfile> {
  const cleanGstin = gstin.trim().toUpperCase();

  if (provider === 'gstincheck' && process.env.GSP_API_KEY) {
    const res = await fetch(
      `https://sheet.gstincheck.co.in/check/${encodeURIComponent(process.env.GSP_API_KEY)}/${encodeURIComponent(cleanGstin)}`,
      { cache: 'no-store' }
    );
    const json = await res.json();
    if (!res.ok || !json?.flag || !json?.data) {
      throw new Error(json?.message || 'GSTIN not found on GSTN portal');
    }
    const d = json.data;
    const addr = d.pradr?.addr || {};
    return {
      gstin: cleanGstin,
      legalName: d.lgnm || '',
      tradeName: d.tradeNam || d.lgnm || '',
      status: d.sts || 'Active',
      taxpayerType: d.dty || 'Regular',
      stateCode: cleanGstin.slice(0, 2),
      address: [addr.bno, addr.bnm, addr.st, addr.loc, addr.dst, addr.stcd].filter(Boolean).join(', '),
      pincode: addr.pncd || '',
      raw: json,
    };
  }

  if (provider === 'sandbox' && process.env.GSP_API_KEY && process.env.GSP_API_SECRET) {
    // Step A: Authenticate with Sandbox.co.in to get JWT access_token
    const baseUrl = process.env.GSP_BASE_URL || 'https://api.sandbox.co.in';
    const authRes = await fetch(`${baseUrl}/authenticate`, {
      method: 'POST',
      headers: {
        'x-api-key': process.env.GSP_API_KEY,
        'x-api-secret': process.env.GSP_API_SECRET,
        'x-api-version': '1.0',
      },
    });
    const authJson = await authRes.json();
    if (!authRes.ok || !authJson?.access_token) {
      throw new Error('GSP authentication failed');
    }

    // Step B: Query GSTIN Public Search API
    const searchRes = await fetch(`${baseUrl}/gst/compliance/public/gstin/search`, {
      method: 'POST',
      headers: {
        Authorization: authJson.access_token,
        'x-api-key': process.env.GSP_API_KEY,
        'x-api-version': '1.0',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ gstin: cleanGstin }),
    });
    const searchJson = await searchRes.json();
    const d = searchJson?.data?.data;
    if (!searchRes.ok || !d) {
      throw new Error(searchJson?.message || 'GSTIN lookup failed');
    }
    const adr = d.pradr?.addr || {};
    return {
      gstin: cleanGstin,
      legalName: d.lgnm || '',
      tradeName: d.tradeNam || d.lgnm || '',
      status: d.sts || 'Active',
      taxpayerType: d.dty || 'Regular',
      stateCode: cleanGstin.slice(0, 2),
      address: [adr.bno, adr.bnm, adr.st, adr.loc, adr.dst, adr.stcd].filter(Boolean).join(', '),
      pincode: adr.pncd || '',
      raw: searchJson,
    };
  }

  // Mock fallback for local development without paid GSP credentials
  return {
    gstin: cleanGstin,
    legalName: `Sample Registered Taxpayer (${cleanGstin.slice(2, 12)})`,
    tradeName: `Demo Enterprise ${cleanGstin.slice(0, 2)}`,
    status: 'Active',
    taxpayerType: 'Regular',
    stateCode: cleanGstin.slice(0, 2),
    address: 'Plot 42, Udyog Vihar Phase IV, Gurugram, Haryana',
    pincode: '122015',
    raw: { mode: 'mock' },
  };
}

/**
 * 2. Generate Live E-Way Bill (NIC Part-A & Part-B)
 */
export async function generateLiveEwb(input: EwbGenerateInput) {
  const { validDays, validUntilIso } = calculateEwbValidity(input.distanceKm, input.vehicleType);

  if (provider === 'sandbox' && process.env.GSP_API_KEY) {
    // Wire your Sandbox.co.in / Masters India NIC E-Way Bill endpoint here using
    // process.env.EWB_NIC_USERNAME & process.env.EWB_NIC_PASSWORD
    throw new Error('Configure live NIC EWB endpoint & session token for Sandbox GSP in gsp-client.ts');
  }

  // Local / Sandbox simulated NIC response
  const ewbNo = '34' + String(Math.floor(1000000000 + Math.random() * 9000000000));
  return {
    ewbNo,
    validDays,
    validUntilIso,
    nicRawResponse: {
      mode: provider,
      ewayBillNo: ewbNo,
      ewayBillDate: new Date().toISOString(),
      validUpto: validUntilIso,
    },
  };
}
