// Client-side 5-Step Accounting & Indonesian Tax (SPT 1771) Pipeline Engine

export const FISCAL_GROUPS = {
  'Golongan 1': { years: 4, rate: 0.25, label: 'Golongan 1 (4 Tahun - 25%)' },
  'Golongan 2': { years: 8, rate: 0.125, label: 'Golongan 2 (8 Tahun - 12.5%)' },
  'Golongan 3': { years: 16, rate: 0.0625, label: 'Golongan 3 (16 Tahun - 6.25%)' },
  'Golongan 4': { years: 20, rate: 0.05, label: 'Golongan 4 (20 Tahun - 5%)' },
  'Bangunan Permanen': { years: 20, rate: 0.05, label: 'Bangunan Permanen (20 Tahun - 5%)' },
  'Bangunan Non-Permanen': { years: 10, rate: 0.10, label: 'Bangunan Non-Permanen (10 Tahun - 10%)' },
};

export const WP_TEMPLATE_LINES = [
  { desc: 'Kas dan setara kas', section: 'ASSET', sign: 1, spt: 'Kas dan Setara Kas' },
  { desc: 'Piutang usaha', section: 'ASSET', sign: 1, spt: 'Piutang Usaha' },
  { desc: 'Biaya Dibayar Di muka', section: 'ASSET', sign: 1, spt: 'Biaya Dibayar di Muka' },
  { desc: 'Pajak dibayar di muka', section: 'ASSET', sign: 1, spt: 'Pajak Dibayar di Muka' },
  { desc: 'Persediaan', section: 'ASSET', sign: 1, spt: 'Persediaan' },
  { desc: 'Aset Tetap', section: 'ASSET_FIXED', sign: 1, spt: 'Aset Tetap' },
  { desc: 'Akumulasi Penyusutan Aset Tetap', section: 'ASSET_FIXED', sign: 1, spt: 'Akumulasi Penyusutan Aset Tetap' },
  { desc: 'Hutang Usaha', section: 'LIABILITY', sign: -1, spt: 'Hutang Usaha' },
  { desc: 'Hutang Bank', section: 'LIABILITY', sign: -1, spt: 'Hutang Bank' },
  { desc: 'Hutang Pajak', section: 'LIABILITY', sign: -1, spt: 'Hutang Pajak' },
  { desc: 'Biaya yang masih harus dibayar', section: 'LIABILITY', sign: -1, spt: 'Biaya yang Masih Harus Dibayar' },
  { desc: 'Modal Saham', section: 'EQUITY', sign: -1, spt: 'Modal' },
  { desc: 'Laba Ditahan', section: 'EQUITY', sign: -1, spt: 'Saldo Laba / (Rugi) Ditahan' },
  { desc: 'Laba Berjalan', section: 'EQUITY_CURRENT', sign: -1, spt: 'Saldo Laba / (Rugi) Tahun Berjalan' },
  { desc: 'Penjualan', section: 'REVENUE', sign: -1, spt: 'Penjualan' },
  { desc: 'Beban Pokok Penjualan', section: 'COGS', sign: 1, spt: 'Harga Pokok Penjualan' },
  { desc: 'Beban Gaji', section: 'OPEX', sign: 1, spt: 'Beban Gaji, Upah, dan THR' },
  { desc: 'Beban Sewa', section: 'OPEX', sign: 1, spt: 'Beban Sewa' },
  { desc: 'Beban Bongkar Muat', section: 'OPEX', sign: 1, spt: 'Beban Bongkar Muat' },
  { desc: 'Beban Administrasi dan rumah tangga kantor', section: 'OPEX', sign: 1, spt: 'Beban Administrasi dan RTK' },
  { desc: 'Beban Profesional', section: 'OPEX', sign: 1, spt: 'Beban Profesional' },
  { desc: 'Beban Konsumsi', section: 'OPEX', sign: 1, spt: 'Beban Konsumsi' },
  { desc: 'Beban Utilitas', section: 'OPEX', sign: 1, spt: 'Beban Utilitas' },
  { desc: 'Beban penyusutan aset tetap', section: 'OPEX', sign: 1, spt: 'Beban Penyusutan Aset Tetap' },
  { desc: 'Beban pemeliharaan aset tetap', section: 'OPEX', sign: 1, spt: 'Beban Pemeliharaan Aset Tetap' },
  { desc: 'Beban pajak', section: 'OPEX', sign: 1, spt: 'Beban Pajak' },
  { desc: 'Beban Umum dan Administrasi Lain', section: 'OPEX', sign: 1, spt: 'Beban Umum dan Administrasi Lain' },
  { desc: 'Pendapatan Bunga Bank', section: 'OTHER', sign: -1, spt: 'Pendapatan Bunga Bank' },
  { desc: 'Beban Bunga Bank', section: 'OTHER', sign: -1, spt: 'Beban Bunga Bank' },
  { desc: 'Beban Administrasi Bank', section: 'OTHER', sign: -1, spt: 'Beban Administrasi Bank' },
];

export const PENGGOLONGAN_OPTIONS = WP_TEMPLATE_LINES.map((l) => l.desc);

export const FISCAL_CORRECTION_LINES = [
  { label: 'Penyusutan', type: 'Beda Waktu' },
  { label: 'Final', type: 'Beda Tetap' },
  { label: 'Daftar Nominatif Promosi', type: 'Beda Tetap' },
  { label: 'Pajak Penghasilan', type: 'Beda Tetap' },
  { label: 'Sanksi Administrasi Pajak', type: 'Beda Tetap' },
  { label: 'Natura jika bukan obyek PPh 21', type: 'Beda Tetap' },
  { label: 'Positif Lainnya', type: 'Beda Tetap' },
];

export const BS_LEFT_CURRENT = ['Kas dan Setara Kas', 'Piutang Usaha', 'Biaya Dibayar di Muka', 'Pajak Dibayar di Muka', 'Persediaan'];
export const BS_LEFT_FIXED = ['Aset Tetap', 'Akumulasi Penyusutan Aset Tetap'];
export const BS_RIGHT_LIAB = ['Hutang Usaha', 'Hutang Bank', 'Hutang Pajak', 'Biaya yang Masih Harus Dibayar'];
export const BS_RIGHT_EQUITY = ['Modal', 'Saldo Laba / (Rugi) Ditahan', 'Saldo Laba / (Rugi) Tahun Berjalan'];

export const PL_OPEX_CAPTIONS = [
  'Beban Gaji, Upah, dan THR', 'Beban Sewa', 'Beban Bongkar Muat', 'Beban Administrasi dan RTK',
  'Beban Profesional', 'Beban Konsumsi', 'Beban Utilitas', 'Beban Penyusutan Aset Tetap',
  'Beban Pemeliharaan Aset Tetap', 'Beban Pajak', 'Beban Umum dan Administrasi Lain',
];
export const PL_OTHER_CAPTIONS = ['Pendapatan Bunga Bank', 'Beban Bunga Bank', 'Beban Administrasi Bank'];

export function toFloat(val) {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'object' && val.result !== undefined) val = val.result;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  let s = String(val).trim();
  if (!s || s === '-') return 0;
  let neg = false;
  if (s.startsWith('(') && s.endsWith(')')) {
    neg = true;
    s = s.slice(1, -1).trim();
  }
  s = s.replace(/Rp|IDR/gi, '').trim();
  if (s.includes(',') && s.includes('.')) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (s.includes(',')) {
    const parts = s.split(',');
    s = parts.length === 2 && (parts[1].length === 1 || parts[1].length === 2) ? s.replace(',', '.') : s.replace(/,/g, '');
  } else if (s.includes('.')) {
    const parts = s.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) s = s.replace(/\./g, '');
  }
  const n = Number(s);
  return Number.isFinite(n) ? (neg ? -n : n) : 0;
}

export function parseExcelDate(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'object' && val.result !== undefined) val = val.result;
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getUTCFullYear();
    const m = String(val.getUTCMonth() + 1).padStart(2, '0');
    const d = String(val.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof val === 'number' && val > 20000 && val < 80000) {
    const dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(val) * 86400000);
    return dt.toISOString().slice(0, 10);
  }
  const s = String(val).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return null;
}

const yieldUi = () => new Promise((r) => setTimeout(r, 0));

function readXlsxFast(arrayBuffer, extraOpts = {}) {
  const bytes = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
  return window.XLSX.read(bytes, {
    type: 'array',
    cellStyles: false,
    cellFormula: false,
    cellHTML: false,
    cellNF: false,
    ...extraOpts,
  });
}

function sheetToRows(ws, maxRows = 0) {
  if (!ws) return [];
  const opts = { header: 1, raw: true, defval: null };
  if (maxRows > 0 && ws['!ref']) {
    const rng = window.XLSX.utils.decode_range(ws['!ref']);
    rng.e.r = Math.min(rng.e.r, maxRows - 1);
    opts.range = rng;
  }
  return window.XLSX.utils.sheet_to_json(ws, opts);
}

export function inferFsType(kode, nama = '') {
  const k = String(kode || '').trim();
  const n = String(nama || '').toLowerCase();
  if (/^[123]/.test(k)) return 'BS';
  if (/^[456789]/.test(k)) return 'PL';
  if (/kas|bank|piutang|persediaan|aset|aktiva|utang|hutang|modal|ditahan|ekuitas/.test(n)) return 'BS';
  return 'PL';
}

export function inferPenggolongan(kode, nama) {
  const k = String(kode || '').trim();
  const n = String(nama || '').toLowerCase();
  if (k.startsWith('11.01') || k.startsWith('101') || k.startsWith('111') || n.includes('kas') || (n.includes('bank') && !/utang|hutang|bunga|admin/.test(n))) return 'Kas dan setara kas';
  if (k.startsWith('11.02') || k.startsWith('121') || k.startsWith('122') || n.includes('piutang')) return 'Piutang usaha';
  if (k.startsWith('141') || k.startsWith('11.05') || n.includes('persediaan')) return 'Persediaan';
  if (k.startsWith('151') || n.includes('dibayar dimuka') || n.includes('dibayar di muka')) {
    return /pajak|pph|ppn/.test(n) ? 'Pajak dibayar di muka' : 'Biaya Dibayar Di muka';
  }
  if (k.startsWith('161') || k.startsWith('162') || (n.includes('pajak') && n.includes('dibayar'))) return 'Pajak dibayar di muka';
  if (k.startsWith('181') || k.startsWith('182') || k.startsWith('12.9') || (n.includes('akumulasi') && n.includes('penyusutan'))) return 'Akumulasi Penyusutan Aset Tetap';
  if (k.startsWith('611') || (n.includes('penyusutan') && /beban|biaya/.test(n))) return 'Beban penyusutan aset tetap';
  if (k.startsWith('12.') || k.startsWith('171') || k.startsWith('172') || /aset tetap|inventaris|kendaraan|mesin|bangunan|tanah|peralatan/.test(n)) return 'Aset Tetap';
  if (k.startsWith('201') || k.startsWith('202') || k.startsWith('21.01') || /utang usaha|hutang usaha/.test(n)) return 'Hutang Usaha';
  if (k.startsWith('203') || k.startsWith('21.02') || /utang bank|hutang bank/.test(n)) return 'Hutang Bank';
  if (k.startsWith('221') || k.startsWith('222') || k.startsWith('223') || k.startsWith('224') || k.startsWith('225') || k.startsWith('21.03') || /utang pajak|hutang pajak/.test(n)) return 'Hutang Pajak';
  if (k.startsWith('211') || /masih harus dibayar|ymhd/.test(n)) return 'Biaya yang masih harus dibayar';
  if (k.startsWith('301') || k.startsWith('31.01') || n.includes('modal')) return 'Modal Saham';
  if (k.startsWith('311') || k.startsWith('31.02') || n.includes('ditahan')) return 'Laba Ditahan';
  if (k.startsWith('312') || k.startsWith('31.03') || n.includes('tahun berjalan')) return 'Laba Berjalan';
  if (k.startsWith('5') || /pokok penjualan|hpp|biaya usaha/.test(n)) return 'Beban Pokok Penjualan';
  if (k.startsWith('4') || /penjualan|pendapatan usaha/.test(n)) return 'Penjualan';
  if (k.startsWith('601') || /gaji|upah|thr/.test(n)) return 'Beban Gaji';
  if (k.startsWith('608') || n.includes('sewa')) return 'Beban Sewa';
  if (n.includes('bongkar muat')) return 'Beban Bongkar Muat';
  if (k.startsWith('604') || /administrasi dan|rtk|perlengkapan/.test(n)) return 'Beban Administrasi dan rumah tangga kantor';
  if (/profesional|konsultan/.test(n)) return 'Beban Profesional';
  if (/konsumsi|makan/.test(n)) return 'Beban Konsumsi';
  if (/^60[567]/.test(k) || /listrik|air|pdam|internet|telepon|telpon|utilitas/.test(n)) return 'Beban Utilitas';
  if (/pemeliharaan|perbaikan/.test(n)) return 'Beban pemeliharaan aset tetap';
  if (k.startsWith('610') || /biaya pajak|beban pajak/.test(n)) return 'Beban pajak';
  if (k.startsWith('801') || (n.includes('bunga bank') && n.includes('pendapatan'))) return 'Pendapatan Bunga Bank';
  if (k.startsWith('902') || (n.includes('bunga') && /beban|biaya/.test(n))) return 'Beban Bunga Bank';
  if (k.startsWith('901') || (n.includes('admin') && n.includes('bank'))) return 'Beban Administrasi Bank';
  if (k.startsWith('6') || k.startsWith('9')) return 'Beban Umum dan Administrasi Lain';
  if (k.startsWith('8')) return 'Pendapatan Bunga Bank';
  return '';
}

function findHeaderRow(rows) {
  const aliases = {
    tanggal: ['tanggal', 'tgl', 'date', 'posting date'],
    kode_akun: ['kode akun', 'kode', 'account code', 'no akun', 'akun'],
    nama_akun: ['nama akun', 'account name', 'nama perkiraan'],
    fs: ['fs', 'fs (bs/pl)', 'type'],
    ref: ['ref', 'no. bukti', 'no bukti', 'referensi', 'voucher'],
    sumber: ['sumber', 'source', 'sheet'],
    keterangan: ['keterangan', 'uraian', 'description', 'memo', 'detail'],
    debet: ['debet', 'debit', 'dr'],
    kredit: ['kredit', 'credit', 'cr'],
  };
  for (let idx = 0; idx < Math.min(15, rows.length); idx++) {
    const colMap = {};
    rows[idx].forEach((cell, cIdx) => {
      if (cell === null || cell === undefined) return;
      const txt = String(cell).trim().toLowerCase().replace(/\s+/g, ' ');
      for (const [field, names] of Object.entries(aliases)) {
        if (names.includes(txt) && colMap[field] === undefined) colMap[field] = cIdx;
      }
    });
    if (colMap.tanggal !== undefined && colMap.kode_akun !== undefined && colMap.debet !== undefined && colMap.kredit !== undefined) {
      return { hdrIdx: idx, colMap };
    }
  }
  return { hdrIdx: -1, colMap: {} };
}

function extractCoaFromWorkbook(wb) {
  const coa = [];
  const seen = new Set();
  for (const name of wb.SheetNames) {
    if (!/wp|coa|akun|tb|datacenter/i.test(name)) continue;
    const rows = sheetToRows(wb.Sheets[name]);
    let kodeCol = -1; let namaCol = -1; let hdrIdx = -1;
    for (let r = 0; r < Math.min(15, rows.length); r++) {
      (rows[r] || []).forEach((cell, c) => {
        if (cell === null || cell === undefined) return;
        const t = String(cell).trim().toLowerCase().replace(/\s+/g, ' ');
        if (['kode akun', 'kode', 'no akun', 'account code'].includes(t) && kodeCol < 0) kodeCol = c;
        else if (['nama akun', 'account name', 'nama perkiraan'].includes(t) && namaCol < 0) namaCol = c;
      });
      if (kodeCol >= 0 && namaCol >= 0) { hdrIdx = r; break; }
    }
    if (hdrIdx < 0) continue;
    for (let r = hdrIdx + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const kode = String(row[kodeCol] ?? '').trim();
      const nama = String(row[namaCol] ?? '').trim();
      if (kode && nama && /^\d/.test(kode) && !seen.has(kode)) {
        seen.add(kode);
        coa.push({ kode_akun: kode, nama_akun: nama });
      }
    }
  }
  return coa;
}

function suggestCounterAccount(sheetName, coa) {
  if (!coa.length) return ['', ''];
  const sClean = sheetName.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').trim();
  const tokens = sClean.split(/\s+/).filter(Boolean);
  let bestScore = 0; let bestPair = ['', ''];
  for (const item of coa) {
    const nClean = item.nama_akun.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').trim();
    const isCashBank = /^(11\.01|101|111|1-1)/.test(item.kode_akun) || nClean.includes('kas') || nClean.includes('bank');
    if (!isCashBank) continue;
    let score = 0;
    if (nClean.includes(sClean)) score += 50;
    for (const tok of tokens) {
      if (nClean.includes(tok)) score += /^\d+$/.test(tok) ? 15 : 10;
    }
    if (tokens.includes('kas') && nClean.includes('kas') && !/bank|kecil/.test(nClean)) score += 10;
    if (item.kode_akun.endsWith('.00')) score -= 5;
    if (score > bestScore) { bestScore = score; bestPair = [item.kode_akun, item.nama_akun]; }
  }
  return bestScore >= 10 ? bestPair : ['', ''];
}

export async function inspectExcelSheetsClient(arrayBuffer) {
  const bytes = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
  // Pass 1: read only top 20 rows of each sheet to find candidates & CoA tabs fast
  const previewWb = readXlsxFast(bytes, { sheetRows: 20 });
  await yieldUi();

  const headerInfo = {};
  const targetSheets = [];
  for (const name of previewWb.SheetNames) {
    const sample = sheetToRows(previewWb.Sheets[name], 15);
    const { hdrIdx, colMap } = findHeaderRow(sample);
    headerInfo[name] = { hdrIdx, colMap, isCandidate: hdrIdx >= 0 };
    if (hdrIdx >= 0 || /wp|coa|akun|tb|datacenter/i.test(name)) {
      targetSheets.push(name);
    }
  }

  // Pass 2: parse full rows ONLY for candidate GL sheets + CoA sheets
  const fullWb = targetSheets.length ? readXlsxFast(bytes, { sheets: targetSheets }) : previewWb;
  await yieldUi();

  const coaAccounts = extractCoaFromWorkbook(fullWb);
  const sheets = [];

  for (const name of previewWb.SheetNames) {
    const info = headerInfo[name];
    let hasSaldoAwal = false;
    let srcDebet = 0; let srcKredit = 0; let rowEstimate = 0;
    let maxRow = 0;

    if (info.isCandidate && fullWb.Sheets[name]) {
      const rows = sheetToRows(fullWb.Sheets[name]);
      maxRow = rows.length;
      const { hdrIdx, colMap } = info;
      for (let r = hdrIdx + 1; r < rows.length; r++) {
        const row = rows[r] || [];
        const ket = colMap.keterangan !== undefined ? String(row[colMap.keterangan] ?? '').trim() : '';
        if (ket.toLowerCase().includes('saldo awal')) { hasSaldoAwal = true; continue; }
        const dt = parseExcelDate(row[colMap.tanggal]);
        const kode = String(row[colMap.kode_akun] ?? '').trim();
        if (dt && kode) {
          rowEstimate++;
          srcDebet += toFloat(row[colMap.debet]);
          srcKredit += toFloat(row[colMap.kredit]);
        }
      }
      await yieldUi();
    }
    const up = name.trim().toUpperCase();
    const isMemo = /MEMO|JU|JURNAL|AJE/.test(up);
    const isBalNoAwal = !hasSaldoAwal && rowEstimate > 0 && Math.abs(srcDebet - srcKredit) < 0.01;
    const mode = (isMemo || isBalNoAwal) ? 'double_entry' : 'auto_mirror';
    const [counterKode, counterNama] = (info.isCandidate && mode === 'auto_mirror') ? suggestCounterAccount(name, coaAccounts) : ['', ''];

    sheets.push({
      name,
      max_row: maxRow,
      is_candidate: info.isCandidate,
      suggested: info.isCandidate,
      mode,
      counter_kode: counterKode,
      counter_nama: counterNama,
      row_estimate: rowEstimate,
      has_saldo_awal: hasSaldoAwal,
    });
  }
  return { sheets, coa_accounts: coaAccounts };
}

export async function parseGlWorkbookClient(arrayBuffer, configs) {
  const sheetNames = configs.map((c) => c.name);
  const wb = readXlsxFast(arrayBuffer, { sheets: sheetNames });
  await yieldUi();

  const extracted = [];
  const sheetStats = [];

  for (const cfg of configs) {
    const ws = wb.Sheets[cfg.name];
    if (!ws) continue;
    const rows = sheetToRows(ws);
    const { hdrIdx, colMap } = findHeaderRow(rows.slice(0, 15));
    if (hdrIdx < 0) continue;

    let srcCount = 0; let mirCount = 0; let sDebet = 0; let sKredit = 0;
    for (let r = hdrIdx + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const ket = colMap.keterangan !== undefined ? String(row[colMap.keterangan] ?? '').trim() : '';
      if (ket.toLowerCase().includes('saldo awal')) continue;
      const dt = parseExcelDate(row[colMap.tanggal]);
      const kode = String(row[colMap.kode_akun] ?? '').trim();
      if (!dt || !kode) continue;

      const nama = colMap.nama_akun !== undefined ? String(row[colMap.nama_akun] ?? '').trim() : '';
      const ref = colMap.ref !== undefined ? String(row[colMap.ref] ?? '').trim() : '';
      const debet = toFloat(row[colMap.debet]);
      const kredit = toFloat(row[colMap.kredit]);

      extracted.push({
        tanggal: dt, kode_akun: kode, nama_akun: nama, fs: inferFsType(kode, nama),
        ref, sumber: cfg.name, keterangan: ket, debet, kredit, nde_c: 0, nde_a: 0, ket_fiskal: '',
      });
      srcCount++; sDebet += debet; sKredit += kredit;

      if (cfg.mode === 'auto_mirror') {
        const cKode = String(cfg.counter_kode || '11.01.00').trim();
        const cNama = String(cfg.counter_nama || cfg.name).trim();
        extracted.push({
          tanggal: dt, kode_akun: cKode, nama_akun: cNama, fs: inferFsType(cKode, cNama),
          ref, sumber: cfg.name, keterangan: ket, debet: kredit, kredit: debet, nde_c: 0, nde_a: 0, ket_fiskal: '',
        });
        mirCount++; sDebet += kredit; sKredit += debet;
      }
    }
    sheetStats.push({
      sumber: cfg.name, mode: cfg.mode, source_rows: srcCount, mirrored_rows: mirCount,
      final_rows: srcCount + mirCount, debet: Math.round(sDebet * 100) / 100,
      kredit: Math.round(sKredit * 100) / 100, variance: Math.round((sDebet - sKredit) * 100) / 100,
    });
    await yieldUi();
  }
  return consolidateGlRowsClient(extracted, sheetStats);
}

export function consolidateGlRowsClient(rawRows, sheetStats = null) {
  const normalized = [];
  const derived = {};
  let totalDebet = 0; let totalKredit = 0;

  rawRows.forEach((r, idx) => {
    const dt = parseExcelDate(r.tanggal) || '';
    const kode = String(r.kode_akun || '').trim();
    const nama = String(r.nama_akun || '').trim();
    const fs = (r.fs === 'BS' || r.fs === 'PL') ? r.fs : inferFsType(kode, nama);
    const debet = toFloat(r.debet);
    const kredit = toFloat(r.kredit);
    const sumber = String(r.sumber || 'Manual').trim();

    normalized.push({
      id: idx + 1, tanggal: dt, kode_akun: kode, nama_akun: nama, fs,
      ref: String(r.ref || '').trim(), sumber, keterangan: String(r.keterangan || '').trim(),
      debet, kredit, saldo: debet - kredit, bulan: dt ? Number(dt.slice(5, 7)) : 0,
      nde_c: toFloat(r.nde_c), nde_a: toFloat(r.nde_a), ket_fiskal: String(r.ket_fiskal || '').trim(),
    });
    totalDebet += debet; totalKredit += kredit;

    if (!derived[sumber]) derived[sumber] = { sumber, mode: 'manual', source_rows: 0, mirrored_rows: 0, final_rows: 0, debet: 0, kredit: 0, variance: 0 };
    derived[sumber].source_rows++; derived[sumber].final_rows++;
    derived[sumber].debet += debet; derived[sumber].kredit += kredit;
    derived[sumber].variance = derived[sumber].debet - derived[sumber].kredit;
  });

  normalized.sort((a, b) => `${a.tanggal || '9999-12-31'}-${a.kode_akun}`.localeCompare(`${b.tanggal || '9999-12-31'}-${b.kode_akun}`));
  const variance = Math.round((totalDebet - totalKredit) * 100) / 100;
  const breakdown = sheetStats || Object.values(derived);
  const unbalancedSheets = breakdown.filter((b) => Math.abs(b.variance || 0) >= 0.01).map((b) => b.sumber);

  return {
    rows: normalized,
    row_count: normalized.length,
    total_debet: Math.round(totalDebet * 100) / 100,
    total_kredit: Math.round(totalKredit * 100) / 100,
    variance,
    balanced: Math.abs(variance) < 0.01,
    unbalanced_sheets: unbalancedSheets,
    breakdown,
  };
}

export async function parsePriorYearReferenceClient(arrayBuffer, mode = 'B') {
  const wb = readXlsxFast(arrayBuffer);
  await yieldUi();
  const priorTb = {};
  let priorWpYears = [];
  const priorWpRows = [];
  let rolledLabaBerjalan = 0;

  const tbName = wb.SheetNames.find((n) => n.trim().toLowerCase() === 'tb') ||
    wb.SheetNames.find((n) => /tb|trial/i.test(n)) || wb.SheetNames[0];
  if (tbName && wb.Sheets[tbName]) {
    const rows = sheetToRows(wb.Sheets[tbName]);
    let hdrIdx = -1; const colMap = {};
    for (let r = 0; r < Math.min(15, rows.length); r++) {
      (rows[r] || []).forEach((cell, c) => {
        if (cell === null || cell === undefined) return;
        const t = String(cell).trim().toLowerCase().replace(/\s+/g, ' ');
        if (['kode akun', 'kode', 'account code', 'no akun'].includes(t)) colMap.kode = c;
        else if (['nama akun', 'account name', 'nama perkiraan'].includes(t)) colMap.nama = c;
        else if (['fs', 'bs/pl', 'fs (bs/pl)'].includes(t)) colMap.fs = c;
        else if (['saldo akhir after aje', 'saldo akhir', 'ending balance', 'after aje'].includes(t)) colMap.akhir = c;
        else if (['penggolongan', 'mapping', 'wp mapping'].includes(t)) colMap.pengg = c;
      });
      if (colMap.kode !== undefined) { hdrIdx = r; break; }
    }
    if (hdrIdx >= 0) {
      const items = [];
      for (let r = hdrIdx + 1; r < rows.length; r++) {
        const row = rows[r] || [];
        const kode = String(row[colMap.kode] ?? '').trim();
        if (!kode || /^(total|jumlah)/i.test(kode)) continue;
        const nama = colMap.nama !== undefined ? String(row[colMap.nama] ?? '').trim() : '';
        let fs = colMap.fs !== undefined ? String(row[colMap.fs] ?? '').trim().toUpperCase() : '';
        if (fs !== 'BS' && fs !== 'PL') fs = inferFsType(kode, nama);
        const akhir = colMap.akhir !== undefined ? toFloat(row[colMap.akhir]) : 0;
        let pengg = colMap.pengg !== undefined ? String(row[colMap.pengg] ?? '').trim() : '';
        if (!pengg) pengg = inferPenggolongan(kode, nama);
        items.push({ kode, nama, fs, akhir, pengg });
      }
      const lbCodes = new Set(items.filter((i) => i.fs === 'BS' && (i.pengg.toLowerCase() === 'laba berjalan' || /tahun berjalan|laba berjalan/i.test(i.nama))).map((i) => i.kode));
      const ldCode = items.find((i) => i.fs === 'BS' && (i.pengg.toLowerCase() === 'laba ditahan' || /ditahan/i.test(i.nama)))?.kode;
      const plNet = items.filter((i) => i.fs === 'PL').reduce((s, i) => s + i.akhir, 0);
      const lbVal = items.filter((i) => lbCodes.has(i.kode)).reduce((s, i) => s + i.akhir, 0);
      rolledLabaBerjalan = Math.round((Math.abs(lbVal) > 0.001 ? lbVal : plNet) * 100) / 100;

      for (const it of items) {
        let awal = 0;
        if (it.fs === 'PL' || lbCodes.has(it.kode)) awal = 0;
        else if (ldCode && it.kode === ldCode) awal = Math.round((it.akhir + rolledLabaBerjalan) * 100) / 100;
        else awal = Math.round(it.akhir * 100) / 100;
        priorTb[it.kode] = { kode_akun: it.kode, nama_akun: it.nama, fs: it.fs, saldo_awal: awal, aje: 0, penggolongan: it.pengg };
      }
    }
  }

  if (mode === 'C') {
    const wpName = wb.SheetNames.find((n) => n.trim().toLowerCase() === 'wp') ||
      wb.SheetNames.find((n) => /wp|working/i.test(n));
    if (wpName && wb.Sheets[wpName]) {
      const rows = sheetToRows(wb.Sheets[wpName]);
      const yearCols = []; let sptCol = -1; let wpHdr = -1;
      for (let r = 0; r < Math.min(10, rows.length); r++) {
        (rows[r] || []).forEach((cell, c) => {
          if (cell === null || cell === undefined) return;
          const s = String(cell).trim();
          if (s.toLowerCase() === 'penggolongan spt') sptCol = c;
          if (/^20\d{2}(?:\s*\([AC]\))?$/i.test(s)) yearCols.push({ c, label: s });
        });
        if (yearCols.length) { wpHdr = r; break; }
      }
      priorWpYears = yearCols.map((y) => y.label);
      if (yearCols.length) {
        for (let r = wpHdr + 1; r < rows.length; r++) {
          const row = rows[r] || [];
          const desc = String(row[0] ?? '').trim();
          if (!desc) continue;
          const spt = sptCol >= 0 ? String(row[sptCol] ?? '').trim() : '';
          const histValues = yearCols.map((y) => Math.round(toFloat(row[y.c]) * 100) / 100);
          priorWpRows.push({ description: desc, penggolongan_spt: spt, hist_values: histValues });
        }
      }
    }
  }

  const sumAwal = Math.round(Object.values(priorTb).reduce((s, v) => s + v.saldo_awal, 0) * 100) / 100;
  return {
    mode,
    prior_tb_accounts: priorTb,
    prior_wp_years: priorWpYears,
    prior_wp_rows: priorWpRows,
    rollover_summary: {
      account_count: Object.keys(priorTb).length,
      rolled_laba_berjalan: rolledLabaBerjalan,
      sum_saldo_awal: sumAwal,
      balanced: Math.abs(sumAwal) < 1.0,
    },
  };
}

export function computeFixedAssetsClient(assets, glRows, fiscalYear = 2025, detectFromGl = false) {
  const list = [...assets];
  if (detectFromGl) {
    const seen = new Set(list.map((a) => `${a.keterangan}|${a.waktu_perolehan}|${Number(a.harga_perolehan)}`));
    for (const r of glRows) {
      const k = String(r.kode_akun || '').trim();
      if (r.debet > 0 && (k.startsWith('12.') || k === '171' || k === '172')) {
        const dt = parseExcelDate(r.tanggal) || `${fiscalYear}-01-01`;
        const key = `${r.keterangan || r.nama_akun}|${dt}|${r.debet}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({
            mapping: 'Aset Tetap',
            keterangan: r.keterangan || r.nama_akun || `Aset ${k}`,
            waktu_perolehan: dt,
            harga_perolehan: r.debet,
            golongan: (r.nama_akun || '').toLowerCase().includes('kendaraan') ? 'Golongan 2' : 'Golongan 1',
          });
        }
      }
    }
  }

  const computed = [];
  let totalCost = 0; let totalCurr = 0; let totalAccum = 0; let totalNbv = 0;
  list.forEach((a, idx) => {
    const gol = FISCAL_GROUPS[a.golongan] ? a.golongan : 'Golongan 1';
    const spec = FISCAL_GROUPS[gol];
    const dt = parseExcelDate(a.waktu_perolehan) || `${fiscalYear}-01-01`;
    const bln = Number(dt.slice(5, 7));
    const thn = Number(dt.slice(0, 4));
    const thnEnd = thn + spec.years;
    const cost = Math.round(toFloat(a.harga_perolehan) * 100) / 100;

    let priorAccum = 0; let nbvAwal = 0; let currDepr = 0;
    if (fiscalYear >= thn) {
      if (fiscalYear > thn) {
        const y1 = (spec.rate * cost) / 12 * (13 - bln);
        const fullYrs = Math.max(0, Math.min(fiscalYear - 1, thnEnd - 1) - thn);
        priorAccum = fiscalYear > thnEnd ? cost : Math.min(cost, y1 + fullYrs * (spec.rate * cost));
      }
      nbvAwal = Math.max(0, Math.round((cost - priorAccum) * 100) / 100);
      if (fiscalYear <= thnEnd && nbvAwal > 0) {
        currDepr = fiscalYear === thn
          ? Math.min(cost, Math.round(((spec.rate * cost) / 12 * (13 - bln)) * 100) / 100)
          : Math.min(nbvAwal, Math.round((spec.rate * cost) * 100) / 100);
      }
    }
    const accum = Math.round(Math.min(cost, priorAccum + currDepr) * 100) / 100;
    const nbv = Math.round(Math.max(0, cost - accum) * 100) / 100;

    computed.push({
      no: idx + 1, mapping: a.mapping || 'Aset Tetap', keterangan: a.keterangan || `Aset #${idx + 1}`,
      waktu_perolehan: dt, harga_perolehan: cost, golongan: gol, tarif: spec.rate, metode: 'Garis Lurus',
      masa_manfaat: spec.years, bulan_perolehan: bln, tahun_perolehan: thn, tahun_berakhir: thnEnd,
      nilai_buku_awal: nbvAwal, penyusutan_tahun_berjalan: currDepr, beda_tetap: toFloat(a.beda_tetap),
      akumulasi_penyusutan: accum, nilai_buku: nbv,
    });
    totalCost += cost; totalCurr += currDepr; totalAccum += accum; totalNbv += nbv;
  });

  totalCurr = Math.round(totalCurr * 100) / 100;
  const baseGl = glRows.filter((r) => r.sumber !== 'Auto-FA');
  const faJournals = totalCurr > 0 ? [
    { tanggal: `${fiscalYear}-12-31`, kode_akun: '611', nama_akun: 'Beban Penyusutan Aset Tetap', fs: 'PL', ref: `FA-${fiscalYear}`, sumber: 'Auto-FA', keterangan: `Penyusutan Aset Tetap Tahun ${fiscalYear} (${computed.length} aset)`, debet: totalCurr, kredit: 0, nde_c: 0, nde_a: 0, ket_fiskal: '' },
    { tanggal: `${fiscalYear}-12-31`, kode_akun: '181', nama_akun: 'Akumulasi Penyusutan Aset Tetap', fs: 'BS', ref: `FA-${fiscalYear}`, sumber: 'Auto-FA', keterangan: `Akumulasi Penyusutan Aset Tetap Tahun ${fiscalYear}`, debet: 0, kredit: totalCurr, nde_c: 0, nde_a: 0, ket_fiskal: '' },
  ] : [];

  return {
    fiscal_year: fiscalYear,
    assets: computed,
    total_cost: Math.round(totalCost * 100) / 100,
    total_current_depreciation: totalCurr,
    total_accumulated_depreciation: Math.round(totalAccum * 100) / 100,
    total_nbv: Math.round(totalNbv * 100) / 100,
    journal_entries: faJournals,
    gl_result: consolidateGlRowsClient([...baseGl, ...faJournals]),
  };
}

export function computeTrialBalanceClient(glRows, overrides = {}, priorTb = {}) {
  const agg = {};
  const nameCounts = {};
  for (const r of glRows) {
    const kode = String(r.kode_akun || '').trim();
    if (!kode) continue;
    const rawNama = String(r.nama_akun || '').trim();
    if (rawNama) {
      nameCounts[kode] = nameCounts[kode] || {};
      nameCounts[kode][rawNama] = (nameCounts[kode][rawNama] || 0) + 1;
    }
    if (!agg[kode]) agg[kode] = { kode_akun: kode, nama_akun: rawNama, fs: r.fs || inferFsType(kode, rawNama), debit: 0, kredit: 0, nde_c: 0, nde_a: 0 };
    agg[kode].debit = Math.round((agg[kode].debit + toFloat(r.debet)) * 100) / 100;
    agg[kode].kredit = Math.round((agg[kode].kredit + toFloat(r.kredit)) * 100) / 100;
    agg[kode].nde_c = Math.round((agg[kode].nde_c + toFloat(r.nde_c)) * 100) / 100;
    agg[kode].nde_a = Math.round((agg[kode].nde_a + toFloat(r.nde_a)) * 100) / 100;
  }
  for (const src of [priorTb, overrides]) {
    for (const [k, ov] of Object.entries(src)) {
      const kode = k.trim();
      if (kode && !agg[kode]) {
        agg[kode] = { kode_akun: kode, nama_akun: ov.nama_akun || '', fs: ov.fs || inferFsType(kode, ov.nama_akun), debit: 0, kredit: 0, nde_c: 0, nde_a: 0 };
      }
    }
  }

  const tbRows = []; const unmapped = []; const nameConflicts = [];
  let sumAwal = 0; let sumDebit = 0; let sumKredit = 0; let sumBefore = 0; let sumAje = 0; let sumAfter = 0;

  for (const kode of Object.keys(agg).sort()) {
    const base = agg[kode];
    const ov = overrides[kode] || {};
    const pr = priorTb[kode] || {};
    const glNames = nameCounts[kode] || {};
    const variants = Object.keys(glNames);
    const mostFreq = variants.length ? variants.sort((a, b) => glNames[b] - glNames[a])[0] : '';
    if (variants.length > 1) nameConflicts.push({ kode_akun: kode, variants });

    const nama = String(ov.nama_akun || pr.nama_akun || mostFreq || base.nama_akun || `Akun ${kode}`).trim();
    let fs = String(ov.fs || pr.fs || base.fs || inferFsType(kode, nama)).trim();
    if (fs !== 'BS' && fs !== 'PL') fs = inferFsType(kode, nama);
    const saldoAwal = Math.round(toFloat(ov.saldo_awal !== undefined ? ov.saldo_awal : (pr.saldo_awal || 0)) * 100) / 100;
    const aje = Math.round(toFloat(ov.aje || 0) * 100) / 100;
    const penggolongan = String(ov.penggolongan || pr.penggolongan || '').trim() || inferPenggolongan(kode, nama);
    const saldoBefore = Math.round((saldoAwal + base.debit - base.kredit) * 100) / 100;
    const saldoAfter = Math.round((saldoBefore + aje) * 100) / 100;

    if (!penggolongan && (saldoAwal !== 0 || base.debit !== 0 || base.kredit !== 0 || saldoAfter !== 0)) {
      unmapped.push(`${kode} - ${nama}`);
    }
    tbRows.push({
      kode_akun: kode, nama_akun: nama, fs, saldo_awal: saldoAwal, debit: base.debit, kredit: base.kredit,
      saldo_before_aje: saldoBefore, aje, saldo_after_aje: saldoAfter, note: ov.note || '',
      penggolongan, nde_c: base.nde_c, nde_a: base.nde_a, has_name_conflict: variants.length > 1,
    });
    sumAwal += saldoAwal; sumDebit += base.debit; sumKredit += base.kredit;
    sumBefore += saldoBefore; sumAje += aje; sumAfter += saldoAfter;
  }

  return {
    rows: tbRows,
    unmapped_accounts: unmapped,
    name_conflicts: nameConflicts,
    checks: {
      sum_saldo_awal: Math.round(sumAwal * 100) / 100,
      sum_debit: Math.round(sumDebit * 100) / 100,
      sum_kredit: Math.round(sumKredit * 100) / 100,
      debit_kredit_diff: Math.round((sumDebit - sumKredit) * 100) / 100,
      sum_saldo_before: Math.round(sumBefore * 100) / 100,
      sum_aje: Math.round(sumAje * 100) / 100,
      sum_saldo_after: Math.round(sumAfter * 100) / 100,
      awal_balanced: Math.abs(sumAwal) < 1.0,
      mutation_balanced: Math.abs(sumDebit - sumKredit) < 1.0,
      akhir_balanced: Math.abs(sumAfter) < 1.0,
    },
  };
}

export function computePasal31ETax(pkp, turnover) {
  if (pkp <= 0) return 0;
  if (turnover <= 0 || turnover < 4800000000) return Math.round(pkp * 0.11);
  if (turnover > 50000000000) return Math.round(pkp * 0.22);
  const pkpFas = (4800000000 / turnover) * pkp;
  return Math.round(pkpFas * 0.11 + (pkp - pkpFas) * 0.22);
}

export function computeWorkingPaperClient(tbRows, glRows, pph22 = 0, pph25 = 0, priorMode = 'A', priorWpYears = [], priorWpRows = []) {
  const histMap = {};
  for (const r of priorWpRows) histMap[String(r.description || '').trim().toLowerCase()] = r;

  const byBefore = {}; const byAfter = {};
  for (const r of tbRows) {
    if (!r.penggolongan) continue;
    byBefore[r.penggolongan] = (byBefore[r.penggolongan] || 0) + toFloat(r.saldo_before_aje);
    byAfter[r.penggolongan] = (byAfter[r.penggolongan] || 0) + toFloat(r.saldo_after_aje);
  }

  const totals = { ASSET: { b: 0, a: 0 }, ASSET_FIXED: { b: 0, a: 0 }, LIABILITY: { b: 0, a: 0 }, EQUITY: { b: 0, a: 0 }, REVENUE: { b: 0, a: 0 }, COGS: { b: 0, a: 0 }, OPEX: { b: 0, a: 0 }, OTHER: { b: 0, a: 0 } };
  const lines = WP_TEMPLATE_LINES.map((spec) => {
    const bVal = Math.round(spec.sign * (byBefore[spec.desc] || 0) * 100) / 100;
    const aVal = Math.round(spec.sign * (byAfter[spec.desc] || 0) * 100) / 100;
    const hRow = histMap[spec.desc.toLowerCase()] || {};
    if (totals[spec.section]) {
      totals[spec.section].b += bVal;
      totals[spec.section].a += aVal;
    }
    return {
      description: spec.desc, section: spec.section, sign: spec.sign,
      hist_values: hRow.hist_values || priorWpYears.map(() => 0),
      before_aje: bVal, after_aje: aVal,
      penggolongan_spt: hRow.penggolongan_spt || spec.spt,
    };
  });

  const gpB = totals.REVENUE.b - totals.COGS.b; const gpA = totals.REVENUE.a - totals.COGS.a;
  const opB = gpB - totals.OPEX.b; const opA = gpA - totals.OPEX.a;
  const ebtB = Math.round((opB + totals.OTHER.b) * 100) / 100;
  const ebtA = Math.round((opA + totals.OTHER.a) * 100) / 100;

  const fcC = {}; const fcA = {};
  for (const r of glRows) {
    if (!r.ket_fiskal) continue;
    fcC[r.ket_fiskal] = (fcC[r.ket_fiskal] || 0) + toFloat(r.nde_c);
    fcA[r.ket_fiskal] = (fcA[r.ket_fiskal] || 0) + toFloat(r.nde_a);
  }
  const bungaRow = lines.find((l) => l.description === 'Pendapatan Bunga Bank') || { before_aje: 0, after_aje: 0 };
  if (fcC.Final === undefined && bungaRow.before_aje !== 0) fcC.Final = -bungaRow.before_aje;
  if (fcA.Final === undefined && bungaRow.after_aje !== 0) fcA.Final = -bungaRow.after_aje;

  let korB = 0; let korA = 0;
  const fiscalLines = FISCAL_CORRECTION_LINES.map((f) => {
    const vc = Math.round((fcC[f.label] || 0) * 100) / 100;
    const va = Math.round((fcA[f.label] || 0) * 100) / 100;
    korB += vc; korA += va;
    return { label: f.label, type: f.type, before_aje: vc, after_aje: va };
  });

  const netoB = ebtB + korB; const netoA = ebtA + korA;
  const pkpB = netoB > 0 ? Math.floor(netoB / 1000) * 1000 : 0;
  const pkpA = netoA > 0 ? Math.floor(netoA / 1000) * 1000 : 0;
  const pphB = computePasal31ETax(pkpB, totals.REVENUE.b + bungaRow.before_aje);
  const pphA = computePasal31ETax(pkpA, totals.REVENUE.a + bungaRow.after_aje);

  for (const l of lines) {
    if (l.description === 'Laba Berjalan') {
      l.before_aje = ebtB; l.after_aje = ebtA;
      totals.EQUITY.b += ebtB; totals.EQUITY.a += ebtA;
    }
  }
  const totAssB = totals.ASSET.b + totals.ASSET_FIXED.b; const totAssA = totals.ASSET.a + totals.ASSET_FIXED.a;
  const totLiabB = totals.LIABILITY.b + totals.EQUITY.b; const totLiabA = totals.LIABILITY.a + totals.EQUITY.a;

  for (const l of lines) {
    const db = ['ASSET', 'ASSET_FIXED'].includes(l.section) ? totAssB : ['LIABILITY', 'EQUITY', 'EQUITY_CURRENT'].includes(l.section) ? totLiabB : totals.REVENUE.b;
    const da = ['ASSET', 'ASSET_FIXED'].includes(l.section) ? totAssA : ['LIABILITY', 'EQUITY', 'EQUITY_CURRENT'].includes(l.section) ? totLiabA : totals.REVENUE.a;
    l.pct_before = db ? Math.round((l.before_aje / db) * 10000) / 100 : 0;
    l.pct_after = da ? Math.round((l.after_aje / da) * 10000) / 100 : 0;
  }

  return {
    prior_mode: priorMode,
    hist_years: priorWpYears,
    lines,
    fiscal_lines: fiscalLines,
    summary: {
      total_assets_before: totAssB, total_assets_after: totAssA,
      total_liab_eq_before: totLiabB, total_liab_eq_after: totLiabA,
      bs_diff_before: Math.round((totAssB - totLiabB) * 100) / 100,
      bs_diff_after: Math.round((totAssA - totLiabA) * 100) / 100,
      bs_balanced: Math.abs(totAssA - totLiabA) < 1.0,
      revenue_before: totals.REVENUE.b, revenue_after: totals.REVENUE.a,
      cogs_before: totals.COGS.b, cogs_after: totals.COGS.a,
      gross_profit_before: gpB, gross_profit_after: gpA,
      opex_before: totals.OPEX.b, opex_after: totals.OPEX.a,
      ebt_before: ebtB, ebt_after: ebtA,
      koreksi_before: korB, koreksi_after: korA,
      neto_fiskal_before: netoB, neto_fiskal_after: netoA,
      pkp_before: pkpB, pkp_after: pkpA,
      pph_terutang_before: pphB, pph_terutang_after: pphA,
      pph_22: pph22, pph_25: pph25,
      pph_kurang_lebih: Math.round((pphA - pph22 - pph25) * 100) / 100,
    },
  };
}

export function computeFinancialStatementsClient(wpResult) {
  const bySpt = {};
  for (const l of wpResult.lines) bySpt[l.penggolongan_spt] = (bySpt[l.penggolongan_spt] || 0) + toFloat(l.after_aje);
  const aktivaLancar = BS_LEFT_CURRENT.map((c) => ({ label: c, amount: bySpt[c] || 0 }));
  const aktivaTetap = BS_LEFT_FIXED.map((c) => ({ label: c, amount: bySpt[c] || 0 }));
  const kewajiban = BS_RIGHT_LIAB.map((c) => ({ label: c, amount: bySpt[c] || 0 }));
  const ekuitas = BS_RIGHT_EQUITY.map((c) => ({ label: c, amount: bySpt[c] || 0 }));
  const totLancar = aktivaLancar.reduce((s, x) => s + x.amount, 0);
  const totTetap = aktivaTetap.reduce((s, x) => s + x.amount, 0);
  const totAktiva = totLancar + totTetap;
  const totKew = kewajiban.reduce((s, x) => s + x.amount, 0);
  const totEq = ekuitas.reduce((s, x) => s + x.amount, 0);
  const totPasiva = totKew + totEq;

  const bwDepr = wpResult.fiscal_lines.filter((f) => f.type === 'Beda Waktu').reduce((s, f) => s + f.after_aje, 0);
  const btOther = wpResult.fiscal_lines.filter((f) => f.label !== 'Final' && f.type === 'Beda Tetap').reduce((s, f) => s + f.after_aje, 0);
  const finalBunga = wpResult.fiscal_lines.filter((f) => f.label === 'Final').reduce((s, f) => s + f.after_aje, 0);

  const penj = bySpt.Penjualan || 0; const hpp = bySpt['Harga Pokok Penjualan'] || 0;
  const opexRows = PL_OPEX_CAPTIONS.map((cap) => {
    const kom = bySpt[cap] || 0;
    const bt = cap === 'Beban Umum dan Administrasi Lain' ? -btOther : 0;
    const bw = cap === 'Beban Penyusutan Aset Tetap' ? -bwDepr : 0;
    return { label: cap, komersial: kom, beda_tetap: bt, beda_waktu: bw, fiskal: kom - bt - bw };
  });
  const otherRows = PL_OTHER_CAPTIONS.map((cap) => {
    const kom = bySpt[cap] || 0;
    const bt = cap === 'Pendapatan Bunga Bank' ? finalBunga : 0;
    return { label: cap, komersial: kom, beda_tetap: bt, beda_waktu: 0, fiskal: kom + bt };
  });
  const totOpexK = opexRows.reduce((s, r) => s + r.komersial, 0);
  const totOpexF = opexRows.reduce((s, r) => s + r.fiskal, 0);
  const totOtherK = otherRows.reduce((s, r) => s + r.komersial, 0);
  const totOtherF = otherRows.reduce((s, r) => s + r.fiskal, 0);
  const ebtK = (penj - hpp) - totOpexK + totOtherK;
  const ebtF = (penj - hpp) - totOpexF + totOtherF;
  const tieDiff = Math.round((ebtF - wpResult.summary.neto_fiskal_after) * 100) / 100;

  return {
    bs: {
      aktiva_lancar: aktivaLancar, total_aktiva_lancar: totLancar,
      aktiva_tetap: aktivaTetap, total_aktiva_tetap: totTetap, total_aktiva: totAktiva,
      kewajiban, total_kewajiban: totKew, ekuitas, total_ekuitas: totEq, total_pasiva: totPasiva,
      diff: Math.round((totAktiva - totPasiva) * 100) / 100,
      balanced: Math.abs(totAktiva - totPasiva) < 1.0,
    },
    pl: {
      penjualan: { komersial: penj, fiskal: penj },
      hpp: { komersial: hpp, fiskal: hpp },
      laba_kotor: { komersial: penj - hpp, fiskal: penj - hpp },
      opex_rows: opexRows,
      total_opex: { komersial: totOpexK, fiskal: totOpexF },
      laba_operasi: { komersial: (penj - hpp) - totOpexK, fiskal: (penj - hpp) - totOpexF },
      other_rows: otherRows,
      total_other: { komersial: totOtherK, fiskal: totOtherF },
      ebt: { komersial: ebtK, fiskal: ebtF },
      pph_terutang: wpResult.summary.pph_terutang_after,
      pph_kurang_lebih: wpResult.summary.pph_kurang_lebih,
      wp_tie_out_diff: tieDiff,
      tied_out: Math.abs(tieDiff) < 1.0,
    },
  };
}

export async function parseFaWorkbookClient(arrayBuffer) {
  const wb = readXlsxFast(arrayBuffer);
  const ws = wb.Sheets.FA || wb.Sheets[wb.SheetNames[0]];
  if (!ws) return [];
  const rows = sheetToRows(ws);
  let hdrIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const joined = (rows[i] || []).map((c) => String(c || '').toUpperCase()).join(' ');
    if (joined.includes('KETERANGAN') && (joined.includes('HARGA PEROLEHAN') || joined.includes('GOLONGAN'))) {
      hdrIdx = i;
      break;
    }
  }
  if (hdrIdx < 0) return [];
  const hdr = rows[hdrIdx].map((c) => String(c || '').trim().toUpperCase());
  const findCol = (pats) => hdr.findIndex((h) => pats.some((p) => h.includes(p)));
  const cMap = findCol(['MAPPING']);
  const cKet = findCol(['KETERANGAN', 'NAMA ASET']);
  const cTgl = findCol(['WAKTU PEROLEHAN', 'TANGGAL']);
  const cCost = findCol(['HARGA PEROLEHAN', 'COST']);
  const cGol = findCol(['GOLONGAN']);
  const cBeda = findCol(['BEDA TETAP']);

  const assets = [];
  for (let r = hdrIdx + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const ket = cKet >= 0 ? String(row[cKet] || '').trim() : '';
    const cost = cCost >= 0 ? toFloat(row[cCost]) : 0;
    if (!ket && cost === 0) continue;
    if (ket.toUpperCase().startsWith('TOTAL') || ket.toUpperCase().startsWith('JUMLAH')) continue;
    assets.push({
      mapping: cMap >= 0 && row[cMap] ? String(row[cMap]).trim() : 'Aset Tetap',
      keterangan: ket || 'Aset Tetap',
      waktu_perolehan: cTgl >= 0 ? parseExcelDate(row[cTgl]) : '2025-01-01',
      harga_perolehan: cost,
      golongan: cGol >= 0 && row[cGol] ? String(row[cGol]).trim() : 'Golongan 1',
      beda_tetap: cBeda >= 0 ? toFloat(row[cBeda]) : 0,
    });
  }
  return assets;
}

export async function parseTbWorkbookClient(arrayBuffer) {
  const wb = readXlsxFast(arrayBuffer);
  const ws = wb.Sheets.TB || wb.Sheets[wb.SheetNames[0]];
  if (!ws) return {};
  const rows = sheetToRows(ws);
  let hdrIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const joined = (rows[i] || []).map((c) => String(c || '').toUpperCase()).join(' ');
    if (joined.includes('KODE AKUN') || joined.includes('NO AKUN')) {
      hdrIdx = i;
      break;
    }
  }
  if (hdrIdx < 0) return {};
  const hdr = rows[hdrIdx].map((c) => String(c || '').trim().toUpperCase());
  const findCol = (pats) => hdr.findIndex((h) => pats.some((p) => h.includes(p)));
  const cCode = findCol(['KODE AKUN', 'NO AKUN', 'ACCOUNT']);
  const cName = findCol(['NAMA AKUN']);
  const cAwal = findCol(['SALDO AWAL', 'OPENING']);
  const cAje = findCol(['AJE']);
  const cMap = findCol(['PENGGOLONGAN']);

  const overrides = {};
  for (let r = hdrIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    const code = cCode >= 0 ? String(row[cCode] || '').trim() : '';
    if (!code || code.toUpperCase() === 'TOTAL') continue;
    overrides[code] = {
      nama_akun: cName >= 0 && row[cName] ? String(row[cName]).trim() : undefined,
      saldo_awal: cAwal >= 0 ? toFloat(row[cAwal]) : 0,
      aje: cAje >= 0 ? toFloat(row[cAje]) : 0,
      penggolongan: cMap >= 0 && row[cMap] ? String(row[cMap]).trim() : '',
    };
  }
  return overrides;
}

