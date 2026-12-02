import { GST_STATES } from './validators';

export function fmtINR(val: number | string | null | undefined): string {
  const n = Number(val) || 0;
  return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function getStateLabel(code: string): string {
  const st = GST_STATES.find((s) => s.code === String(code).padStart(2, '0'));
  return st ? `${st.code} - ${st.name}` : code;
}

export function numberToIndianWords(num: number): string {
  const n = Math.round(Math.abs(Number(num) || 0));
  if (n === 0) return 'Rupees Zero Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const td = (v: number) => (v < 20 ? ones[v] : tens[Math.floor(v / 10)] + (v % 10 ? ' ' + ones[v % 10] : ''));
  const thd = (v: number) => (v < 100 ? td(v) : ones[Math.floor(v / 100)] + ' Hundred' + (v % 100 ? ' ' + td(v % 100) : ''));
  let r = '';
  const cr = Math.floor(n / 10000000);
  const lk = Math.floor((n % 10000000) / 100000);
  const th = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  if (cr) r += td(cr) + ' Crore ';
  if (lk) r += td(lk) + ' Lakh ';
  if (th) r += td(th) + ' Thousand ';
  if (rest) r += thd(rest);
  return 'Rupees ' + r.trim() + ' Only';
}

export function buildQrCells(seed: string): { x: number; y: number }[] {
  const size = 21;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const cells: { x: number; y: number }[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const f = (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
      let on = false;
      if (f) {
        const lr = r < 7 ? r : r - (size - 7);
        const lc = c < 7 ? c : c - (size - 7);
        on = lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else {
        h = Math.imul(h ^ (r * 31 + c * 17), 16777619);
        on = (h >>> 0) % 2 === 0;
      }
      if (on) cells.push({ x: c * 4, y: r * 4 });
    }
  }
  return cells;
}
