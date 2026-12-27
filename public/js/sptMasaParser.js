// Client-side Rekap SPT Masa PDF Parser (CoreTax 2025+ & Legacy DJP Online <=2024)
import { extractPdfPages } from './pdfUtils.js';

const MONTH_MAP = {
  januari: 1, january: 1, jan: 1, februari: 2, february: 2, feb: 2,
  maret: 3, march: 3, mar: 3, april: 4, apr: 4, mei: 5, may: 5,
  juni: 6, june: 6, jun: 6, juli: 7, july: 7, jul: 7,
  agustus: 8, august: 8, agu: 8, agt: 8, september: 9, sep: 9, sept: 9,
  oktober: 10, october: 10, okt: 10, november: 11, nopember: 11,
  desember: 12, december: 12, des: 12,
};

const ID_NUM_RE = /-?\d{1,3}(?:\.\d{3})+|-?\d+/g;

function parseIdNum(tok) {
  let s = String(tok || '').trim();
  if (!s || s === '-') return 0;
  let neg = false;
  if (s.startsWith('(') && s.endsWith(')')) { neg = true; s = s.slice(1, -1).trim(); }
  s = s.replace(/\./g, '').replace(',', '.');
  const v = Number(s);
  return Number.isFinite(v) ? (neg ? -v : v) : 0;
}

function numsFromLine(line) {
  return (String(line || '').match(ID_NUM_RE) || []).map(parseIdNum);
}

function detectFormatAndType(text, forcedFormat = 'auto') {
  const low = text.toLowerCase();
  let taxType = 'UNKNOWN';
  let detFmt = 'coretax';

  if (low.includes('spt masa ppn') || low.includes('pajak pertambahan nilai') || low.includes('formulir 1111') || low.includes('1111 ab')) taxType = 'PPN';
  else if (low.includes('unifikasi') || low.includes('411128') || low.includes('pph yang disetor sendiri') || low.includes('pajak penghasilan setor sendiri')) taxType = 'PPh Unifikasi';
  else if (low.includes('pasal 21') || low.includes('pegawai tetap') || low.includes('411121-100')) taxType = 'PPh 21';

  if (taxType === 'PPN') {
    if (low.includes('dpp nilai lain/dpp') || low.includes('kode 04 dan 05') || low.includes('i.a.9')) detFmt = 'coretax';
    else if (low.includes('formulir 1111') || low.includes('1111 ab') || low.includes('harus dipungut sendiri')) detFmt = 'legacy';
  } else if (taxType === 'PPh Unifikasi') {
    if ((low.includes('setor sendiri') && low.includes('411128')) || low.includes('kjs :') || low.includes('kjs:')) detFmt = 'coretax';
    else if (low.includes('i. pph yang disetor sendiri') || low.includes('pemotongan/pemungutan')) detFmt = 'legacy';
  } else if (taxType === 'PPh 21') {
    if (low.includes('b. pajak penghasilan pasal 21') && (low.includes('kap-kjs') || low.includes('411121-100'))) detFmt = 'coretax';
    else if (low.includes('pegawai tetap') && low.includes('penerima pensiun berkala')) detFmt = 'legacy';
  }

  return [(!forcedFormat || forcedFormat === 'auto') ? detFmt : forcedFormat, taxType];
}

function extractMetadata(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const hdrLines = [];
  for (const l of lines.slice(0, 15)) {
    if (/^(A\.\s*IDENTITAS|I\.\s*PENYERAHAN|I\.\s*PPH)/i.test(l)) break;
    hdrLines.push(l);
  }
  const hdrText = hdrLines.length ? hdrLines.join('\n') : lines.slice(0, 10).join('\n');

  let namaWp = ''; let npwp = ''; let masa = 0; let tahun = 0; let pembetulan = 0; let statusLabel = 'NORMAL';
  const mNpwp = text.match(/NPWP(?:\/NIK)?\s*[:\-]\s*([0-9.\-]+)/i);
  if (mNpwp) npwp = mNpwp[1].trim();

  for (const pat of [
    /NAMA\s+PKP\s*[:\-]\s*(.+?)(?:\s+NPWP|$)/i,
    /A\.2\s+NAMA\s*[:\-]\s*(.+)/i,
    /NAMA\s+WP\s*[:\-]\s*(.+?)(?:\s+NPWP|$)/i,
    /NAMA\s*[:\-]\s*(.+?)(?:\s+NPWP|$)/i,
  ]) {
    const m = text.match(pat);
    if (m && m[1].trim() && !/^(pitria|wajib pajak)/i.test(m[1].trim())) { namaWp = m[1].trim(); break; }
  }

  const mNumDt = hdrText.match(/\b(\d{1,2})\s+(20\d{2})\s+(NORMAL|PEMBETULAN(?:\s+KE[- ]?\d+)?)/i);
  if (mNumDt) {
    masa = Number(mNumDt[1]); tahun = Number(mNumDt[2]); statusLabel = mNumDt[3].toUpperCase();
  }
  if (!masa) {
    for (const [mName, mNum] of Object.entries(MONTH_MAP)) {
      const mDt = hdrText.match(new RegExp(`\\b${mName}\\s+(20\\d{2})\\b`, 'i'));
      if (mDt) { masa = mNum; tahun = Number(mDt[1]); break; }
    }
  }
  if (!masa) {
    const mSlash = hdrText.match(/Masa\s+Pajak\s*[:\-]?\s*(\d{1,2})\s*[\/\-]\s*(20\d{2})/i);
    if (mSlash) { masa = Number(mSlash[1]); tahun = Number(mSlash[2]); }
  }

  const cleanedHdr = hdrText.replace(/Normal\/Pembetulan/gi, '');
  if (/\bNORMAL\b/i.test(cleanedHdr)) { pembetulan = 0; statusLabel = 'NORMAL'; }
  else {
    const mPb = cleanedHdr.match(/PEMBETULAN(?:\s*(?:KE[- ]?)?(\d+))?/i);
    if (mPb) { pembetulan = mPb[1] ? Number(mPb[1]) : 1; statusLabel = `PEMBETULAN ke-${pembetulan}`; }
  }

  return {
    nama_wp: namaWp, npwp,
    masa: (masa >= 1 && masa <= 12) ? masa : 1,
    tahun: tahun || 2025, pembetulan,
    status_code: `P${pembetulan}`, status_label: statusLabel,
  };
}

function collectSection(lines, startRe, endRes) {
  let on = false; const out = [];
  for (const l of lines) {
    if (!on && startRe.test(l)) { on = true; out.push(l); continue; }
    if (on) {
      if (endRes.some((re) => re.test(l))) break;
      out.push(l);
    }
  }
  return out;
}

function parseCoretaxPpn(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const data = {
    'I.A.1': { dpp: 0, ppn: 0 }, 'I.A.2': { dpp: 0, ppn: 0 }, 'I.A.3': { dpp: 0, ppn: 0 },
    'I.A.4': { dpp: 0, ppn: 0 }, 'I.A.5': { dpp: 0, ppn: 0 }, 'I.A.6': { dpp: 0, ppn: 0 },
    'I.A.7': { dpp: 0, ppn: 0 }, 'I.A.8': { dpp: 0, ppn: 0 }, 'I.A.9': { dpp: 0, ppn: 0 },
    'I.B': { dpp: 0, ppn: 0 },
    'II.A': { dpp: 0, ppn: 0 }, 'II.B': { dpp: 0, ppn: 0 }, 'II.C': { dpp: 0, ppn: 0 },
    'II.D': { dpp: 0, ppn: 0 }, 'II.E': { dpp: 0, ppn: 0 }, 'II.F': { dpp: 0, ppn: 0 },
    'II.H': { dpp: 0, ppn: 0 }, 'II.I': { dpp: 0, ppn: 0 },
    'III.B': 0, 'III.D': 0, 'III.F': 0, 'III.H_1': '', 'III.H_2': '', 'III.H_3': '',
  };
  const cleanNums = (l, pfxRe) => numsFromLine(
    l.replace(pfxRe, '').replace(/Kode\s+[\d,\s]+(?:dan\s+\d+)?/gi, '').replace(/Pasal\s+\d+\w*/gi, '')
  );

  for (const l of collectSection(lines, /^I\.\s*PENYERAHAN/i, [/^II\.\s*PEROLEHAN/i])) {
    if (/^1\.\s*Ekspor/i.test(l)) { const n = cleanNums(l, /^1\./); if (n.length) data['I.A.1'].dpp = n[0]; }
    else if (/^([2-9])\./.test(l)) {
      const idx = l.match(/^([2-9])\./)[1]; const n = cleanNums(l, /^[2-9]\./);
      if (n.length >= 4) data[`I.A.${idx}`] = { dpp: n[0], ppn: n[2] };
      else if (n.length >= 2) data[`I.A.${idx}`] = { dpp: n[0], ppn: n[1] };
    } else if (/^B\.\s*Penyerahan/i.test(l)) { const n = cleanNums(l, /^B\./); if (n.length) data['I.B'].dpp = n[0]; }
  }
  for (const l of collectSection(lines, /^II\.\s*PEROLEHAN/i, [/^III\.\s*PENGHITUNGAN/i])) {
    const m = l.match(/^([A-I])\./);
    if (!m || m[1] === 'G') continue;
    const c = m[1]; const n = cleanNums(l, /^[A-I]\./);
    if (c === 'E' || c === 'F') { if (n.length) data[`II.${c}`].ppn = n[n.length - 1]; }
    else if (c === 'I') { if (n.length) data['II.I'].dpp = n[0]; }
    else if (['A', 'B', 'C', 'D', 'H'].includes(c)) {
      if (n.length >= 4) data[`II.${c}`] = { dpp: n[0], ppn: n[2] };
      else if (n.length >= 2) data[`II.${c}`] = { dpp: n[0], ppn: n[1] };
    }
  }
  for (const l of collectSection(lines, /^III\.\s*PENGHITUNGAN/i, [/^IV\.\s*PPN/i])) {
    if (/^B\./.test(l)) { const n = cleanNums(l, /^B\./); if (n.length) data['III.B'] = n[n.length - 1]; }
    else if (/^D\./.test(l)) { const n = cleanNums(l, /^D\./); if (n.length) data['III.D'] = n[n.length - 1]; }
    else if (/^F\./.test(l)) { const n = cleanNums(l, /^F\./); if (n.length) data['III.F'] = n[n.length - 1]; }
    if (/dikompensasikan/i.test(l) && /[xv✓]\s*1\./i.test(l)) data['III.H_1'] = 'v';
    if (/pengembalian pendahuluan/i.test(l) && /[xv✓]\s*2\./i.test(l)) data['III.H_2'] = 'v';
    if (/pemeriksaan/i.test(l) && /[xv✓]\s*3\./i.test(l)) data['III.H_3'] = 'v';
  }
  return data;
}

function parseCoretaxUnifikasi(text) {
  const rows = { 1: [0, 0, 0, 0, 0, 0], 2: [0, 0, 0, 0, 0, 0], 3: [0, 0, 0, 0, 0, 0], 4: [0, 0, 0, 0, 0, 0], 5: [0, 0, 0, 0, 0, 0] };
  const payments = [];
  for (const l of text.split('\n').map((x) => x.trim()).filter(Boolean)) {
    const m = l.match(/^([1-5])\s+PPh\s+Pasal\s+(?:4\s+ayat\s+2|15|22|23|26)\b(.*)$/i);
    if (m) {
      const n = numsFromLine(m[2]);
      if (n.length >= 6) rows[m[1]] = n.slice(-6);
      else if (n.length >= 3) rows[m[1]] = [...n, 0, 0, 0].slice(0, 6);
    }
    const mn = l.match(/\b([A-Z0-9]{16})\b.*?(\d{2}[-\/]\d{2}[-\/]20\d{2}|\d{4}-\d{2}-\d{2})/);
    if (mn && /ntpn|setor/i.test(text)) {
      const n = numsFromLine(l.slice(mn.index + mn[0].length));
      payments.push({ ntpn: mn[1], tanggal: mn[2], nominal: n.length ? n[n.length - 1] : 0 });
    }
  }
  return { rows, payments };
}

function parseCoretaxPph21(text) {
  const data = { B_1: 0, B_2: 0, B_3: 0, B_5: 0, B_DTP: 0, C_1: 0, C_2: 0, C_3: 0, C_5: 0, C_DTP: 0, ntpn: '', tanggal_setor: '' };
  let sec = ''; let sub = '';
  for (const l of text.split('\n').map((x) => x.trim()).filter(Boolean)) {
    if (/^B\.\s*PAJAK PENGHASILAN PASAL 21/i.test(l)) { sec = 'B'; continue; }
    if (/^C\.\s*PAJAK PENGHASILAN PASAL 26/i.test(l)) { sec = 'C'; continue; }
    if (/^I\.\s*/.test(l)) { sub = 'I'; continue; }
    if (/^II\.\s*/.test(l)) { sub = 'II'; continue; }
    if (sec === 'B' || sec === 'C') {
      const m = l.match(/^([1-6])\.\s*(.+)$/);
      if (m) {
        const rest = m[2].replace(/41112[17]-\d{3}/g, '').replace(/\(1-2-3\)|\(4-5\)|Pasal\s+2[16]|SP2D/gi, '');
        const n = numsFromLine(rest); const val = n.length ? n[n.length - 1] : 0;
        if (sub === 'II' && m[1] === '1') data[`${sec}_DTP`] = val;
        else if (sub === 'I' && ['1', '2', '3', '5'].includes(m[1])) data[`${sec}_${m[1]}`] = val;
      }
    }
    const mn = l.match(/\b([A-Z0-9]{16})\b.*?(\d{2}[-\/]\d{2}[-\/]20\d{2}|\d{4}-\d{2}-\d{2})/);
    if (mn && !data.ntpn) { data.ntpn = mn[1]; data.tanggal_setor = mn[2]; }
  }
  return data;
}

function parseLegacyPpn(text) {
  const data = {
    'I.A.1': { dpp: 0, ppn: 0 }, 'I.A.2': { dpp: 0, ppn: 0 }, 'I.A.3': { dpp: 0, ppn: 0 },
    'I.A.4': { dpp: 0, ppn: 0 }, 'I.A.5': { dpp: 0, ppn: 0 }, 'I.B': { dpp: 0, ppn: 0 },
    'II.B': 0, 'II.E': 0, AB_I_A: { dpp: 0, ppn: 0 }, AB_I_B1: { dpp: 0, ppn: 0 }, AB_I_B2: { dpp: 0, ppn: 0 },
    AB_II_A: { dpp: 0, ppn: 0 }, AB_II_B: { dpp: 0, ppn: 0 }, AB_II_C: { dpp: 0, ppn: 0 },
    AB_III_B1: 0, AB_III_B2: 0, AB_III_B3: 0,
  };
  let inAb = false;
  for (const l of text.split('\n').map((x) => x.trim()).filter(Boolean)) {
    if (l.toLowerCase().includes('1111 ab')) inAb = true;
    if (!inAb) {
      const m = l.match(/^([1-5])\.\s+/);
      if (m) {
        const n = numsFromLine(l.replace(/^[1-5]\./, ''));
        if (n.length >= 2) data[`I.A.${m[1]}`] = { dpp: n[0], ppn: n[1] };
        else if (n.length === 1) data[`I.A.${m[1]}`] = { dpp: n[0], ppn: 0 };
      } else if (/^B\.\s*Tidak Terutang/i.test(l)) { const n = numsFromLine(l.slice(2)); if (n.length) data['I.B'].dpp = n[0]; }
      else if (/^B\.\s*PPN.*Disetor\s+Dimuka/i.test(l)) { const n = numsFromLine(l.slice(2)); if (n.length) data['II.B'] = n[n.length - 1]; }
      else if (/^E\.\s*PPN\s+Kurang/i.test(l)) { const n = numsFromLine(l.slice(2)); if (n.length) data['II.E'] = n[n.length - 1]; }
    } else {
      if (/^A\.\s*Ekspor/i.test(l)) { const n = numsFromLine(l.slice(2)); if (n.length) data.AB_I_A = { dpp: n[0], ppn: n[1] || 0 }; }
      else if (/^A\.\s*Impor/i.test(l)) { const n = numsFromLine(l.slice(2)); if (n.length >= 2) data.AB_II_A = { dpp: n[0], ppn: n[1] }; }
      else if (/^B\.\s*Perolehan\s+BKP\/JKP\s+dari\s+Dalam\s+Negeri/i.test(l)) { const n = numsFromLine(l.slice(2)); if (n.length >= 2) data.AB_II_B = { dpp: n[0], ppn: n[1] }; }
      else if (/^C\.\s*Impor\s+atau\s+Perolehan/i.test(l)) { const n = numsFromLine(l.slice(2)); if (n.length >= 2) data.AB_II_C = { dpp: n[0], ppn: n[1] }; }
    }
  }
  return data;
}

function parseLegacyUnifikasi(text) {
  const rows = { 1: [0, 0, 0], 2: [0, 0, 0], 4: [0, 0, 0], 5: [0, 0, 0], 6: [0, 0, 0], 7: [0, 0, 0], 8: [0, 0, 0], 11: [0, 0, 0] };
  const payments = [];
  for (const l of text.split('\n').map((x) => x.trim()).filter(Boolean)) {
    const m = l.match(/^(1|2|4|5|6|7|8|11)\.\s*(.+)$/);
    if (m) {
      const n = numsFromLine(m[2].replace(/PASAL\s+\d+(?:\s+AYAT\s*\(\d+\))?/gi, ''));
      if (n.length >= 3) rows[m[1]] = n.slice(-3);
      else if (n.length === 1) rows[m[1]] = [n[0], 0, n[0]];
    }
  }
  return { rows, payments };
}

function parseLegacyPph21(text) {
  const keys = ['1', '2', '3', '4a', '4b', '4c', '4d', '4e', '4f', '5', '6', '7', '8', '9', '10', '12', '13', '16', '18'];
  const rows = {}; keys.forEach((k) => { rows[k] = [0, 0, 0]; });
  for (const l of text.split('\n').map((x) => x.trim()).filter(Boolean)) {
    const m = l.match(/^(4[a-f]|1[0-8]|[1-9])\.\s*(.+)$/i);
    if (m && rows[m[1].toLowerCase()]) {
      const n = numsFromLine(m[2].replace(/Pasal\s+2[16]/gi, ''));
      if (n.length >= 3) rows[m[1].toLowerCase()] = n.slice(-3);
      else if (n.length === 1) rows[m[1].toLowerCase()] = [0, 0, n[0]];
    }
  }
  return { rows, ntpn: '', tanggal: '' };
}

export async function parseSptMasaPdfClient(buffer, filename, forcedFormat = 'auto') {
  const pages = await extractPdfPages(buffer);
  const text = pages.map((p) => p.text).join('\n');
  if (!text.trim()) throw new Error(`${filename}: PDF tidak memiliki lapisan teks.`);
  const [fmt, taxType] = detectFormatAndType(text, forcedFormat);
  if (taxType === 'UNKNOWN') throw new Error(`${filename}: Jenis SPT Masa (PPN / PPh Unifikasi / PPh 21) tidak dikenali.`);
  const meta = extractMetadata(text);
  let data;
  if (fmt === 'coretax') {
    data = taxType === 'PPN' ? parseCoretaxPpn(text) : taxType === 'PPh Unifikasi' ? parseCoretaxUnifikasi(text) : parseCoretaxPph21(text);
  } else {
    data = taxType === 'PPN' ? parseLegacyPpn(text) : taxType === 'PPh Unifikasi' ? parseLegacyUnifikasi(text) : parseLegacyPph21(text);
  }
  return { filename, format: fmt, tax_type: taxType, meta, data };
}
