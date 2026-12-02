export interface GstState {
  code: string;
  name: string;
  intraEwbLimit: number;
}

export const GST_STATES: GstState[] = [
  { code: '01', name: 'Jammu & Kashmir', intraEwbLimit: 50000 },
  { code: '02', name: 'Himachal Pradesh', intraEwbLimit: 50000 },
  { code: '03', name: 'Punjab', intraEwbLimit: 50000 },
  { code: '04', name: 'Chandigarh', intraEwbLimit: 50000 },
  { code: '05', name: 'Uttarakhand', intraEwbLimit: 50000 },
  { code: '06', name: 'Haryana', intraEwbLimit: 50000 },
  { code: '07', name: 'Delhi', intraEwbLimit: 100000 },
  { code: '08', name: 'Rajasthan', intraEwbLimit: 100000 },
  { code: '09', name: 'Uttar Pradesh', intraEwbLimit: 50000 },
  { code: '10', name: 'Bihar', intraEwbLimit: 100000 },
  { code: '19', name: 'West Bengal', intraEwbLimit: 50000 },
  { code: '23', name: 'Madhya Pradesh', intraEwbLimit: 50000 },
  { code: '24', name: 'Gujarat', intraEwbLimit: 50000 },
  { code: '27', name: 'Maharashtra', intraEwbLimit: 100000 },
  { code: '29', name: 'Karnataka', intraEwbLimit: 50000 },
  { code: '32', name: 'Kerala', intraEwbLimit: 50000 },
  { code: '33', name: 'Tamil Nadu', intraEwbLimit: 100000 },
  { code: '36', name: 'Telangana', intraEwbLimit: 50000 },
  { code: '37', name: 'Andhra Pradesh', intraEwbLimit: 50000 },
];

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function validateGstinFormat(gstin: string): boolean {
  return GSTIN_REGEX.test((gstin || '').trim().toUpperCase());
}

/**
 * Official GSTN Mod-36 checksum verification for 15-character GSTINs.
 */
export function verifyGstinChecksum(rawGstin: string): boolean {
  const gstin = (rawGstin || '').trim().toUpperCase();
  if (!GSTIN_REGEX.test(gstin)) return false;

  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const codePoint = CHARSET.indexOf(gstin[i]);
    if (codePoint < 0) return false;
    const factor = i % 2 === 0 ? 1 : 2;
    const product = codePoint * factor;
    sum += Math.floor(product / 36) + (product % 36);
  }
  const checkIndex = (36 - (sum % 36)) % 36;
  return CHARSET[checkIndex] === gstin[14];
}

/**
 * Rule 138(10) CGST Rules E-Way Bill Validity Calculator
 * Regular cargo: 1 day per 200 km (or part thereof)
 * Over-Dimensional Cargo (ODC): 1 day per 20 km (or part thereof)
 */
export function calculateEwbValidity(distanceKm: number, vehicleType: 'R' | 'O') {
  const kmPerDay = vehicleType === 'O' ? 20 : 200;
  const validDays = Math.max(1, Math.ceil(Math.max(1, distanceKm) / kmPerDay));
  const until = new Date();
  until.setDate(until.getDate() + validDays);
  until.setHours(23, 59, 59, 0);
  return { validDays, validUntilIso: until.toISOString() };
}

/**
 * Enforces the Jan 2025 GSTN rule: E-Way Bills cannot be generated for documents > 180 days old.
 */
export function isWithin180DayEwbWindow(docDateIso: string): boolean {
  const docMs = new Date(docDateIso + 'T00:00:00Z').getTime();
  const diffDays = (Date.now() - docMs) / (1000 * 60 * 60 * 24);
  return diffDays >= -1 && diffDays <= 180;
}

export function getApplicableEwbLimit(supplierState: string, buyerState: string): number {
  if (supplierState !== buyerState) return 50000;
  const st = GST_STATES.find((s) => s.code === supplierState);
  return st ? st.intraEwbLimit : 50000;
}
