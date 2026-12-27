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
export const SPT_CAPTION_OPTIONS = [
  ...BS_LEFT_CURRENT,
  ...BS_LEFT_FIXED,
  ...BS_RIGHT_LIAB,
  ...BS_RIGHT_EQUITY,
  'Penjualan',
  'Harga Pokok Penjualan',
  ...PL_OPEX_CAPTIONS,
  ...PL_OTHER_CAPTIONS,
];

export const EN_LABELS = {
  'Kas dan setara kas': 'Cash and Cash Equivalents',
  'Kas dan Setara Kas': 'Cash and Cash Equivalents',
  'Piutang usaha': 'Accounts Receivable',
  'Piutang Usaha': 'Accounts Receivable',
  'Biaya Dibayar Di muka': 'Prepaid Expenses',
  'Biaya Dibayar di Muka': 'Prepaid Expenses',
  'Pajak dibayar di muka': 'Prepaid Taxes',
  'Pajak Dibayar di Muka': 'Prepaid Taxes',
  'Persediaan': 'Inventory',
  'Aset Tetap': 'Fixed Assets',
  'Akumulasi Penyusutan Aset Tetap': 'Accumulated Depreciation',
  'Hutang Usaha': 'Accounts Payable',
  'Hutang Bank': 'Bank Loans Payable',
  'Hutang Pajak': 'Taxes Payable',
  'Biaya yang masih harus dibayar': 'Accrued Expenses',
  'Biaya yang Masih Harus Dibayar': 'Accrued Expenses',
  'Modal Saham': 'Share Capital',
  'Modal': 'Share Capital',
  'Laba Ditahan': 'Retained Earnings',
  'Saldo Laba / (Rugi) Ditahan': 'Retained Earnings',
  'Laba Berjalan': 'Current Year Earnings',
  'Saldo Laba / (Rugi) Tahun Berjalan': 'Current Year Earnings',
  'Penjualan': 'Revenue / Sales',
  'Beban Pokok Penjualan': 'Cost of Goods Sold',
  'Harga Pokok Penjualan': 'Cost of Goods Sold',
  'Beban Gaji': 'Salaries & Wages',
  'Beban Gaji, Upah, dan THR': 'Salaries, Wages & Allowances',
  'Beban Sewa': 'Rent Expense',
  'Beban Bongkar Muat': 'Freight & Handling Expense',
  'Beban Administrasi dan rumah tangga kantor': 'Office & Admin Supplies',
  'Beban Administrasi dan RTK': 'Office & Admin Supplies',
  'Beban Profesional': 'Professional Fees',
  'Beban Konsumsi': 'Meals & Entertainment',
  'Beban Utilitas': 'Utilities Expense',
  'Beban penyusutan aset tetap': 'Depreciation Expense',
  'Beban Penyusutan Aset Tetap': 'Depreciation Expense',
  'Beban pemeliharaan aset tetap': 'Repairs & Maintenance',
  'Beban Pemeliharaan Aset Tetap': 'Repairs & Maintenance',
  'Beban pajak': 'Tax Expense',
  'Beban Pajak': 'Tax Expense',
  'Beban Umum dan Administrasi Lain': 'Other General & Admin Expenses',
  'Pendapatan Bunga Bank': 'Bank Interest Income',
  'Beban Bunga Bank': 'Bank Interest Expense',
  'Beban Administrasi Bank': 'Bank Charges',
};

export function detectLanguage(rows = []) {
  let enScore = 0; let idScore = 0;
  for (const r of rows.slice(0, 300)) {
    const t = String(r.nama_akun || r.keterangan || '').toLowerCase();
    if (/\b(cash|bank|receivable|payable|inventory|revenue|sales|cost of goods|cogs|salary|salaries|wages|rent|depreciation|accumulated|retained earnings|equity|prepaid|accrued|expense|expenses|utilities)\b/.test(t)) enScore++;
    if (/\b(kas|piutang|persediaan|penjualan|pokok penjualan|beban|biaya|hutang|utang|modal|laba ditahan|penyusutan|akumulasi|dibayar dimuka|gaji|sewa)\b/.test(t)) idScore++;
  }
  return enScore > idScore ? 'en' : 'id';
}

export function trLabel(label, lang = 'id') {
  if (lang !== 'en') return label;
  return EN_LABELS[label] || label;
}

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

const BS_SECTIONS = new Set(['ASSET', 'ASSET_FIXED', 'LIABILITY', 'EQUITY', 'EQUITY_CURRENT']);
const CATEGORY_SECTION_MAP = Object.fromEntries(WP_TEMPLATE_LINES.map((l) => [l.desc, l.section]));

export function getCategoryFs(penggolongan) {
  const sec = CATEGORY_SECTION_MAP[penggolongan];
  if (!sec) return null;
  return BS_SECTIONS.has(sec) ? 'BS' : 'PL';
}

export function inferPenggolongan(kode, nama, allowedFs = null) {
  const k = String(kode || '').trim();
  const n = String(nama || '').toLowerCase().replace(/\s+/g, ' ').trim();

  let candidate = '';
  // 1. Priority-ordered, context-aware bilingual (ID + EN) classifier
  if (n) {
    // --- A. EQUITY FIRST (must run BEFORE inventory so "Capital Stock" / "Common Stock" never hits Persediaan!) ---
    if (/(laba\s*ditahan|retained\s*earnings?|saldo\s*laba|accumulated\s*(profit|deficit|loss))/.test(n)) {
      candidate = 'Laba Ditahan';
    } else if (/(tahun\s*berjalan|laba\s*(rugi\s*)?berjalan|current\s*(year\s*)?earnings?|net\s*income\s*current)/.test(n)) {
      candidate = 'Laba Berjalan';
    } else if (/(capital\s*stock|common\s*stock|preferred\s*stock|treasury\s*stock|share\s*capital|paid[\s-]*in\s*capital|modal\s*(saham|disetor|dasar|kerja|pemilik)?|agio\s*saham|disagio|prive|drawing|dividen|ekuitas|owner'?s?\s*equity|\bequity\b|\bsaham\b)/.test(n) && !/(investasi|investment|beban|biaya|expense|hutang|utang|payable)/.test(n)) {
      candidate = 'Modal Saham';
    }
    // --- B. CONTRA-ASSETS (must run BEFORE Fixed Assets & Depreciation Expense) ---
    else if (/(akumulasi|accumulated|ak\.?\s*penyusutan|accum\.?\s*depr)/.test(n) && /(penyusutan|depresiasi|depreciation|amortisasi|amortization|kendaraan|mesin|bangunan|peralatan|inventaris|aset|aktiva|asset)/.test(n)) {
      candidate = 'Akumulasi Penyusutan Aset Tetap';
    }
    // --- C. SPECIFIC CASH & BANK (ID + EN + Indonesian/Global Bank Names) ---
    else if (
      /(^|\b)(kas|cash|petty\s*cash|cash\s*on\s*hand|cash\s*in\s*bank|bank|giro|deposito|tabungan|rekening\s*(koran|silang|bank|giro)?|e[\s-]*wallet|qris|ovo|gopay|dana|shopeepay|bca|mandiri|bri|bni|bsi|cimb|niaga|ocbc|danamon|permata|btn|panin|maybank|mega|uob|hsbc|citibank|citi|blu|jago|seabank|bjb|bank\s*jatim|bank\s*jateng)(\b|$)/.test(n)
      && !/(hutang|utang|payable|loan|pinjaman|kredit\s*(modal|investasi|bank)|credit\s*facility|bunga|interest|admin|charge|fee|beban|biaya|expense|pendapatan|income)/.test(n)
    ) {
      candidate = 'Kas dan setara kas';
    }
    // --- D. PREPAID TAXES & PREPAID EXPENSES ---
    else if (/(pajak\s*dibayar|prepaid\s*tax|lebih\s*bayar\s*(pph|ppn|pajak)|ppn\s*masukan|vat\s*in|uang\s*muka\s*pajak|pph\s*(pasal\s*)?(22|23|25)\s*(dibayar|prepaid)?)/.test(n) && !/(hutang|utang|payable|beban|biaya|expense)/.test(n)) {
      candidate = 'Pajak dibayar di muka';
    } else if (/(dibayar\s*di\s*muka|prepaid|uang\s*muka\s*(sewa|asuransi|biaya|pembelian|vendor|supplier)|advance\s*payment|down\s*payment)/.test(n) && !/(penjualan|sales|customer|pelanggan)/.test(n)) {
      candidate = 'Biaya Dibayar Di muka';
    }
    // --- E. RECEIVABLES ---
    else if (/(piutang|receivable|accounts?\s*receivable|trade\s*receivable|\bar\b|tagihan)/.test(n)) {
      candidate = 'Piutang usaha';
    }
    // --- F. INVENTORY (never match bare "stock" when paired with capital/common/preferred/share/treasury) ---
    else if (/(persediaan|inventory|inventories|merchandise|raw\s*material|finished\s*goods|work\s*in\s*process|\bwip\b|bahan\s*baku|barang\s*(dagang|jadi|dalam\s*proses)|stok\s*(barang|gudang|dagang))/.test(n)) {
      candidate = 'Persediaan';
    }
    // --- G. LIABILITIES (Specific) ---
    else if (/(hutang\s*pajak|utang\s*pajak|tax(es)?\s*payable|ppn\s*keluaran|vat\s*out|pph\s*(terutang|payable)|[hu]tang\s*(pph|ppn|pajak))/.test(n)) {
      candidate = 'Hutang Pajak';
    } else if (/(hutang\s*bank|utang\s*bank|bank\s*loan|loan\s*payable|pinjaman\s*bank|kredit\s*(modal\s*kerja|investasi|bank)|notes?\s*payable|leasing\s*payable|utang\s*leasing|hutang\s*leasing)/.test(n)) {
      candidate = 'Hutang Bank';
    } else if (/(masih\s*harus\s*dibayar|ymhd|accrued\s*(expense|liability|liabilities|payable|cost)?|beban\s*akrual)/.test(n)) {
      candidate = 'Biaya yang masih harus dibayar';
    } else if (/(uang\s*muka\s*penjualan|pendapatan\s*diterima\s*di\s*muka|unearned\s*revenue|deferred\s*revenue|customer\s*deposit)/.test(n)) {
      candidate = 'Uang Muka Penjualan';
    } else if (/(hutang\s*lain|utang\s*lain|other\s*payable|hutang\s*(pemegang\s*saham|direksi|afiliasi|pihak\s*berelasi)|utang\s*(pemegang\s*saham|direksi|afiliasi|pihak\s*berelasi))/.test(n)) {
      candidate = 'Hutang lain';
    } else if (/(hutang|utang|accounts?\s*payable|trade\s*payable|payable|\bap\b)/.test(n)) {
      candidate = 'Hutang Usaha';
    }
    // --- H. SPECIFIC FIXED ASSETS (only clear fixed-asset terms) ---
    else if (/(aset\s*tetap|aktiva\s*tetap|fixed\s*asset|property.*equipment|\bppe\b|inventaris|kendaraan|vehicle|mobil|motor|truk|mesin|machinery|bangunan|gedung|building|tanah|land|peralatan|equipment|komputer|laptop|furniture|fixture|renovasi)/.test(n) && !/(beban|biaya|expense|pemeliharaan|perbaikan|maintenance|repair|sewa|rent|penyusutan|depreciation|penjualan|jual)/.test(n)) {
      candidate = 'Aset Tetap';
    }
    // --- I. P&L: REVENUE & COGS ---
    else if (/(pokok\s*penjualan|\bhpp\b|cost\s*of\s*goods|cogs|cost\s*of\s*sales|harga\s*pokok|biaya\s*produksi|pembelian\s*(barang|bahan)|direct\s*cost)/.test(n)) {
      candidate = 'Beban Pokok Penjualan';
    } else if (/(penjualan|sales|revenue|omzet|pendapatan\s*(usaha|jasa|operasional)|operating\s*revenue|service\s*income)/.test(n) && !/(bunga|interest|uang\s*muka|beban|biaya|expense)/.test(n)) {
      candidate = 'Penjualan';
    }
    // --- J. P&L: SPECIFIC OPERATING EXPENSES ---
    else if (/(penyusutan|depresiasi|depreciation)/.test(n) && /(beban|biaya|expense|depr|aset|aktiva|kendaraan|mesin|bangunan|peralatan)/.test(n)) {
      candidate = 'Beban penyusutan aset tetap';
    } else if (/(amortisasi|amortization)/.test(n)) {
      candidate = 'Beban amortisasi';
    } else if (/(beban\s*upah|biaya\s*upah|\bupah\b|wages)/.test(n)) {
      candidate = 'Beban Upah';
    } else if (/(gaji|thr|salary|salaries|payroll|tunjangan|bonus|bpjs|lembur|pesangon|employee\s*benefit)/.test(n)) {
      candidate = 'Beban Gaji';
    } else if (/(sewa|rent|rental|lease)/.test(n) && !/(dibayar\s*di\s*muka|prepaid|pendapatan|income)/.test(n)) {
      candidate = 'Beban Sewa';
    } else if (/(bongkar\s*muat|freight|delivery|ekspedisi|pengiriman|shipping|ongkos\s*kirim|angkut|kargo)/.test(n)) {
      candidate = 'Beban Bongkar Muat';
    } else if (/(pemeliharaan|perbaikan|maintenance|repair|servis|service\s*kendaraan)/.test(n)) {
      candidate = 'Beban pemeliharaan aset tetap';
    } else if (/(listrik|air|pdam|internet|telepon|telpon|utilitas|utilities|electricity|water|telecom|wifi|pulsa)/.test(n)) {
      candidate = 'Beban Utilitas';
    } else if (/(profesional|konsultan|audit|legal|notaris|jasa\s*(hukum|akuntansi|pajak|konsultan)|professional\s*fee|consulting)/.test(n)) {
      candidate = 'Beban Profesional';
    } else if (/(konsumsi|makan|minum|meals|pantry|catering)/.test(n)) {
      candidate = 'Beban Konsumsi';
    } else if (/(entertain|jamuan|representasi)/.test(n)) {
      candidate = 'Beban entertain';
    } else if (/(perjalanan\s*dinas|travel|tiket|hotel|akomodasi)/.test(n)) {
      candidate = 'Beban perjalanan dinas';
    } else if (/(transport|bensin|bbm|tol|parkir|fuel|parking)/.test(n)) {
      candidate = 'Beban transportasi';
    } else if (/(pos\b|materai|paket|kurir|postage|stamp|courier)/.test(n)) {
      candidate = 'Beban paket, pos dan materai';
    } else if (/(kebersihan|keamanan|security|cleaning|satpam|iuran\s*lingkungan)/.test(n)) {
      candidate = 'Beban kebersihan dan keamanan';
    } else if (/(perijinan|perizinan|izin|lisensi|license|permit)/.test(n)) {
      candidate = 'Beban perijinan';
    } else if (/(sumbangan|donasi|donation|charity|csr)/.test(n)) {
      candidate = 'Beban sumbangan';
    } else if (/(perlengkapan\s*kantor|\batk\b|office\s*supplies|stationery|alat\s*tulis)/.test(n)) {
      candidate = 'Beban perlengkapan kantor';
    } else if (/(administrasi\s*dan|rumah\s*tangga|\brtk\b|office\s*expense|general\s*admin)/.test(n)) {
      candidate = 'Beban Administrasi dan rumah tangga kantor';
    }
    // --- K. P&L: OTHER INCOME / EXPENSE ---
    else if (/(bunga\s*bank|jasa\s*giro|interest\s*income|pendapatan\s*bunga|bunga\s*deposito)/.test(n) && !/(beban|biaya|expense)/.test(n)) {
      candidate = 'Pendapatan Bunga Bank';
    } else if (/(bunga|interest)/.test(n) && /(beban|biaya|expense|pinjaman|loan|bank|kredit)/.test(n)) {
      candidate = 'Beban Bunga Bank';
    } else if (/(admin.*bank|biaya\s*bank|bank\s*charge|bank\s*fee|provisi\s*bank|biaya\s*transfer|biaya\s*materai\s*bank)/.test(n)) {
      candidate = 'Beban Administrasi Bank';
    } else if (/(beban\s*pajak|biaya\s*pajak|tax\s*expense|pbb|pajak\s*kendaraan|stnk|sanksi\s*pajak)/.test(n)) {
      candidate = 'Beban pajak';
    } else if (/(beban|biaya|expense|asuransi|insurance|promosi|iklan|marketing|advertising)/.test(n)) {
      candidate = 'Beban Umum dan Administrasi Lain';
    } else if (/(pendapatan\s*lain|penghasilan\s*lain|other\s*income|selisih\s*kurs|forex)/.test(n)) {
      candidate = 'Pendapatan Bunga Bank';
    }
  }

  // Ensure FS consistency if allowedFs is provided
  if (candidate && allowedFs) {
    const catFs = getCategoryFs(candidate);
    if (catFs && catFs !== allowedFs) candidate = '';
  }
  if (candidate) return candidate;
  if (!k) return '';

  // 2. High-precision multi-digit CoA prefix fallback ONLY (no blind 1-digit dumping into Aset Tetap!)
  if (allowedFs !== 'PL') {
    if (/^(11\.01|1-11|101|111)/.test(k)) return 'Kas dan setara kas';
    if (/^(11\.02|1-12|121|122)/.test(k)) return 'Piutang usaha';
    if (/^(11\.05|1-14|141)/.test(k)) return 'Persediaan';
    if (/^(11\.06|11\.07|151)/.test(k)) return 'Biaya Dibayar Di muka';
    if (/^(11\.08|161|162)/.test(k)) return 'Pajak dibayar di muka';
    if (/^(12\.02|12\.9|181|182)/.test(k)) return 'Akumulasi Penyusutan Aset Tetap';
    if (/^(12\.01|171|172)/.test(k)) return 'Aset Tetap';
    if (/^(21\.01|201|202)/.test(k)) return 'Hutang Usaha';
    if (/^(21\.02|203)/.test(k)) return 'Hutang Bank';
    if (/^(21\.03|21\.06|221|222|223|224|225)/.test(k)) return 'Hutang Pajak';
    if (/^(21\.04|21\.05|211)/.test(k)) return 'Biaya yang masih harus dibayar';
    if (/^(31\.01|301)/.test(k)) return 'Modal Saham';
    if (/^(31\.02|311)/.test(k)) return 'Laba Ditahan';
    if (/^(31\.03|312)/.test(k)) return 'Laba Berjalan';
  }
  return '';
}

const JOURNAL_TYPE_RE = /^(manual\s*jurnal|jurnal\s*(umum|penyesuaian|pembalik|khusus|kas|bank)|general\s*journal|journal\s*entry|faktur\s*(penjualan|pembelian)|sales\s*invoice|purchase\s*invoice|bill|payment|receipt|pembayaran|penerimaan|transfer|bank\s*transfer|pindah\s*buku|opening\s*balance|saldo\s*(awal|akhir)|total|subtotal|jumlah|grand\s*total|jv|gj|ap|ar)$/i;

function isJournalTypeOrNonAccount(val) {
  const s = String(val ?? '').trim();
  if (!s) return true;
  if (JOURNAL_TYPE_RE.test(s)) return true;
  if (/^(total|subtotal|jumlah|saldo\s*(awal|akhir)|opening\s*balance|ending\s*balance)\b/i.test(s)) return true;
  return false;
}

function isRepeatedTableHeaderRow(row) {
  const cells = (row || []).map((c) => String(c ?? '').trim().toLowerCase()).filter(Boolean);
  if (cells.length < 3) return false;
  const joined = cells.join(' ');
  return (joined.includes('tanggal') || joined.includes('tgl') || joined.includes('date')) &&
    (joined.includes('debet') || joined.includes('debit')) &&
    (joined.includes('kredit') || joined.includes('credit'));
}

function parseGroupedAccountHeader(row, dateColIdx = -1) {
  if (!row || !row.length) return null;
  if (dateColIdx >= 0 && parseExcelDate(row[dateColIdx])) return null;
  if (isRepeatedTableHeaderRow(row)) return null;

  const nonEmpty = [];
  for (let c = 0; c < row.length; c++) {
    const v = row[c];
    if (v === null || v === undefined || String(v).trim() === '') continue;
    nonEmpty.push({ c, v, s: String(v).trim() });
  }
  if (!nonEmpty.length || nonEmpty.length > 5) return null;

  // Jangan anggap baris transaksi (yang punya tanggal atau angka nominal besar di kolom kanan) sebagai header akun
  if (nonEmpty.some((x) => parseExcelDate(x.v))) return null;
  const joinedAll = nonEmpty.map((x) => x.s).join(' ');
  if (/^(total|subtotal|jumlah|saldo\s*(awal|akhir)|opening|ending|grand\s*total|keterangan|tanggal|date)\b/i.test(joinedAll)) return null;
  if (nonEmpty.some((x) => typeof x.v === 'number' && Math.abs(x.v) >= 100 && !/^\d{3,10}$/.test(String(x.v)))) return null;

  // Pola 1: 1 sel berisi "1101 - Kas Operasional", "11.01.01 : Bank Mandiri", "(1101) Kas", "Akun: 1101 - Kas", "1101 Kas"
  for (const item of nonEmpty) {
    const m = item.s.match(/^(?:(?:akun|account|kode\s*akun|nama\s*akun|acc(?:ount)?\s*(?:no|code)?)\s*[:\-]?\s*)?\(?([0-9][0-9.\-/]{1,18})\)?\s*[:\-–—|.\s]+\s*([A-Za-z][A-Za-z0-9\s&.,()/_\-]{1,80})$/);
    if (m) {
      const kode = m[1].trim();
      const nama = m[2].trim();
      if (!isJournalTypeOrNonAccount(nama) && !/^\d{2}[\/\-]\d{2}[\/\-]\d{2,4}/.test(item.s)) {
        return { kode_akun: kode, nama_akun: nama };
      }
    }
  }

  // Pola 2: 2 sel bersebelahan, mis. ["1101", "Kas Operasional"] atau ["Akun:", "1101", "Kas Operasional"]
  for (let i = 0; i < nonEmpty.length - 1; i++) {
    const cur = nonEmpty[i];
    const nxt = nonEmpty[i + 1];
    if (/^[0-9][0-9.\-/]{1,18}$/.test(cur.s) && !parseExcelDate(cur.v) &&
        typeof nxt.v === 'string' && /[A-Za-z]{2,}/.test(nxt.s) && !isJournalTypeOrNonAccount(nxt.s)) {
      return { kode_akun: cur.s, nama_akun: nxt.s };
    }
  }

  return null;
}

function inferColumnsFromContent(rows) {
  const sampleRows = rows.slice(0, Math.min(60, rows.length));
  if (!sampleRows.length) return { hdrIdx: -1, colMap: {}, isGrouped: false };
  const isGrouped = sampleRows.some((r) => parseGroupedAccountHeader(r) !== null);
  const maxCols = Math.max(...sampleRows.map((r) => (r || []).length), 0);
  const stats = Array.from({ length: maxCols }, (_, c) => ({
    c, dates: 0, codes: 0, nums: 0, texts: 0, journalTypes: 0, acctHints: 0,
    totalLen: 0, avgLen: 0, unique: new Set(),
  }));
  let firstDataRow = -1;
  sampleRows.forEach((row, rIdx) => {
    let rowDates = 0; let rowNums = 0;
    for (let c = 0; c < maxCols; c++) {
      const v = (row || [])[c];
      if (v === null || v === undefined || v === '') continue;
      const st = stats[c];
      if (parseExcelDate(v)) { st.dates++; rowDates++; }
      else if (typeof v === 'number' || (/^[\d.,()\-\sRpIDR]+$/i.test(String(v).trim()) && /\d/.test(String(v)))) {
        const num = toFloat(v);
        if (Number.isFinite(num)) { st.nums++; rowNums++; }
      } else {
        const s = String(v).trim();
        if (/^[0-9][0-9.\-/]{2,16}$/.test(s)) {
          st.codes++;
        } else if (s.length > 1) {
          st.texts++;
          st.totalLen += s.length;
          st.unique.add(s.toLowerCase());
          if (isJournalTypeOrNonAccount(s)) st.journalTypes++;
          if (/\b(kas|cash|bank|piutang|receivable|utang|hutang|payable|persediaan|inventory|modal|equity|penjualan|sales|revenue|beban|biaya|expense|pendapatan|aset|aktiva|akumulasi|penyusutan|pajak|tax)\b/i.test(s)) {
            st.acctHints++;
          }
        }
      }
    }
    if (firstDataRow < 0 && rowDates > 0 && rowNums > 0) firstDataRow = rIdx;
  });
  stats.forEach((s) => { s.avgLen = s.texts ? s.totalLen / s.texts : 0; });

  const dateCol = [...stats].sort((a, b) => b.dates - a.dates)[0];
  if (!dateCol || dateCol.dates < 2) return { hdrIdx: -1, colMap: {}, isGrouped };

  const numCols = stats.filter((s) => s.c !== dateCol.c && s.nums >= 2).sort((a, b) => b.nums - a.nums);
  if (!numCols.length) return { hdrIdx: -1, colMap: {}, isGrouped };

  const codeCol = stats
    .filter((s) => s.c !== dateCol.c && !numCols.includes(s) && s.codes >= 2 && s.journalTypes === 0)
    .sort((a, b) => b.codes - a.codes)[0];

  const validTextCols = stats.filter(
    (s) => s.c !== dateCol.c && s !== codeCol && !numCols.includes(s) && s.texts >= 2 && (s.journalTypes / s.texts) < 0.35
  );

  // Nama akun: punya kata kunci akun atau repetitif (unique <= 70% dari texts), bukan kolom keterangan panjang
  const acctNameCol = [...validTextCols]
    .filter((s) => s.acctHints > 0 || (s.texts >= 4 && s.unique.size / s.texts <= 0.7 && s.avgLen <= 40))
    .sort((a, b) => (b.acctHints * 10 - b.avgLen) - (a.acctHints * 10 - a.avgLen))[0];

  const ketCol = [...validTextCols]
    .filter((s) => s !== acctNameCol)
    .sort((a, b) => b.avgLen - a.avgLen)[0] || validTextCols.sort((a, b) => b.avgLen - a.avgLen)[0];

  const colMap = { tanggal: dateCol.c };
  if (codeCol) colMap.kode_akun = codeCol.c;
  if (acctNameCol) colMap.nama_akun = acctNameCol.c;
  if (ketCol) colMap.keterangan = ketCol.c;
  if (numCols.length >= 2) {
    const two = numCols.slice(0, 2).sort((a, b) => a.c - b.c);
    colMap.debet = two[0].c;
    colMap.kredit = two[1].c;
  } else {
    colMap.amount = numCols[0].c;
  }

  const hdrIdx = firstDataRow > 0 ? firstDataRow - 1 : -1;
  const hasAcctOrGroup = colMap.kode_akun !== undefined || colMap.nama_akun !== undefined || isGrouped;
  return (colMap.tanggal !== undefined && (colMap.debet !== undefined || colMap.amount !== undefined) && hasAcctOrGroup)
    ? { hdrIdx, colMap, inferred: true, isGrouped }
    : { hdrIdx: -1, colMap: {}, isGrouped };
}

function findHeaderRow(rows) {
  const isGrouped = rows.slice(0, 60).some((r) => parseGroupedAccountHeader(r) !== null);
  const exactAliases = {
    tanggal: ['tanggal', 'tgl', 'date', 'posting date', 'trans date', 'transaction date', 'tgl transaksi'],
    kode_akun: ['kode akun', 'kode', 'account code', 'no akun', 'no. akun', 'acct code', 'account no', 'account number', 'kode perkiraan', 'no perkiraan', 'coa', 'gl code'],
    nama_akun: ['nama akun', 'account name', 'nama perkiraan', 'account description'],
    fs: ['fs', 'fs (bs/pl)'],
    ref: ['ref', 'no. bukti', 'no bukti', 'referensi', 'voucher', 'doc no', 'reference', 'no. transaksi', 'no transaksi'],
    sumber: ['sumber', 'source', 'sheet', 'journal', 'tipe', 'tipe transaksi', 'jenis transaksi', 'journal type', 'type'],
    keterangan: ['keterangan', 'uraian', 'description', 'desc', 'memo', 'detail', 'particulars', 'narration', 'transaksi'],
    debet: ['debet', 'debit', 'dr', 'mutasi debet', 'mutasi debit', 'pemasukan'],
    kredit: ['kredit', 'credit', 'cr', 'mutasi kredit', 'pengeluaran'],
    amount: ['amount', 'jumlah', 'nilai', 'mutasi', 'net'],
  };
  const partialAliases = {
    tanggal: ['tanggal', 'tgl', 'date'],
    kode_akun: ['kode akun', 'no akun', 'no. akun', 'acc code', 'account code', 'account no', 'kode perkiraan', 'coa'],
    nama_akun: ['nama akun', 'account name', 'nama perkiraan'],
    keterangan: ['keterangan', 'uraian', 'description', 'particulars', 'narration', 'memo'],
    debet: ['debet', 'debit'],
    kredit: ['kredit', 'credit'],
  };

  for (let idx = 0; idx < Math.min(25, rows.length); idx++) {
    const row = rows[idx] || [];
    const colMap = {};
    row.forEach((cell, cIdx) => {
      if (cell === null || cell === undefined) return;
      const txt = String(cell).trim().toLowerCase().replace(/\s+/g, ' ');
      for (const [field, names] of Object.entries(exactAliases)) {
        if (names.includes(txt) && colMap[field] === undefined) colMap[field] = cIdx;
      }
    });
    row.forEach((cell, cIdx) => {
      if (cell === null || cell === undefined) return;
      const txt = String(cell).trim().toLowerCase().replace(/\s+/g, ' ');
      for (const [field, pats] of Object.entries(partialAliases)) {
        if (colMap[field] === undefined && pats.some((p) => txt.includes(p))) colMap[field] = cIdx;
      }
    });

    const hasDate = colMap.tanggal !== undefined;
    const hasDrCr = (colMap.debet !== undefined && colMap.kredit !== undefined) || colMap.amount !== undefined;
    const hasAcct = colMap.kode_akun !== undefined || colMap.nama_akun !== undefined;
    if (hasDate && hasDrCr && (hasAcct || isGrouped)) {
      return { hdrIdx: idx, colMap, inferred: false, isGrouped };
    }
  }
  return inferColumnsFromContent(rows);
}

function extractCoaFromWorkbook(wb) {
  const coa = [];
  const seen = new Set();
  for (const name of wb.SheetNames) {
    if (!/wp|coa|akun|tb|datacenter|account/i.test(name)) continue;
    const rows = sheetToRows(wb.Sheets[name]);
    let kodeCol = -1; let namaCol = -1; let hdrIdx = -1;
    for (let r = 0; r < Math.min(15, rows.length); r++) {
      (rows[r] || []).forEach((cell, c) => {
        if (cell === null || cell === undefined) return;
        const t = String(cell).trim().toLowerCase().replace(/\s+/g, ' ');
        if (['kode akun', 'kode', 'no akun', 'no. akun', 'account code', 'account no'].includes(t) && kodeCol < 0) kodeCol = c;
        else if (['nama akun', 'account name', 'nama perkiraan'].includes(t) && namaCol < 0) namaCol = c;
      });
      if (kodeCol >= 0 && namaCol >= 0) { hdrIdx = r; break; }
    }
    if (hdrIdx < 0) continue;
    for (let r = hdrIdx + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const kode = String(row[kodeCol] ?? '').trim();
      const nama = String(row[namaCol] ?? '').trim();
      if (kode && nama && /^\d/.test(kode) && !isJournalTypeOrNonAccount(nama) && !seen.has(kode)) {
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
    const isCashBank = /^(11\.01|101|111|1-1)/.test(item.kode_akun) || nClean.includes('kas') || nClean.includes('bank') || nClean.includes('cash');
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
  // Pass 1: read top 60 rows per sheet so grouped GL blocks are reliably detected
  const previewWb = readXlsxFast(bytes, { sheetRows: 60 });
  await yieldUi();

  const headerInfo = {};
  const targetSheets = [];
  for (const name of previewWb.SheetNames) {
    const sample = sheetToRows(previewWb.Sheets[name], 60);
    const { hdrIdx, colMap, inferred, isGrouped } = findHeaderRow(sample);
    const rawHeaders = (hdrIdx >= 0 && sample[hdrIdx]) ? sample[hdrIdx] : (sample[0] || []);
    const colOptions = Array.from({ length: Math.max(rawHeaders.length, 12) }, (_, idx) => ({
      idx,
      label: `Kolom ${String.fromCharCode(65 + (idx % 26))}${rawHeaders[idx] ? ` (${String(rawHeaders[idx]).trim().slice(0, 22)})` : ''}`,
    }));
    const isCandidate = colMap.tanggal !== undefined && (colMap.debet !== undefined || colMap.amount !== undefined);
    headerInfo[name] = { hdrIdx, colMap, inferred, isGrouped, isCandidate, colOptions };
    if (isCandidate || /wp|coa|akun|tb|datacenter|account/i.test(name)) {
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
    let maxRow = 0; let foundGrouped = Boolean(info.isGrouped);

    if (info.isCandidate && fullWb.Sheets[name]) {
      const rows = sheetToRows(fullWb.Sheets[name]);
      maxRow = rows.length;
      const { hdrIdx, colMap } = info;
      let currentAcct = null;
      for (let r = Math.max(0, hdrIdx + 1); r < rows.length; r++) {
        const row = rows[r] || [];
        if (isRepeatedTableHeaderRow(row)) continue;
        const grp = parseGroupedAccountHeader(row, colMap.tanggal);
        if (grp) { currentAcct = grp; foundGrouped = true; continue; }

        const ket = colMap.keterangan !== undefined ? String(row[colMap.keterangan] ?? '').trim() : '';
        if (/^(saldo awal|opening balance|saldo akhir|ending balance|total|subtotal|jumlah)\b/i.test(ket)) {
          if (/saldo awal|opening balance/i.test(ket)) hasSaldoAwal = true;
          continue;
        }
        const dt = parseExcelDate(row[colMap.tanggal]);
        const rowKode = colMap.kode_akun !== undefined ? String(row[colMap.kode_akun] ?? '').trim() : '';
        const rawNama = colMap.nama_akun !== undefined ? String(row[colMap.nama_akun] ?? '').trim() : '';
        const rowNama = isJournalTypeOrNonAccount(rawNama) ? '' : rawNama;
        const kode = rowKode || currentAcct?.kode_akun || '';
        const nama = rowNama || currentAcct?.nama_akun || '';
        if (dt && (kode || nama)) {
          rowEstimate++;
          if (colMap.amount !== undefined && colMap.debet === undefined) {
            const amt = toFloat(row[colMap.amount]);
            if (amt >= 0) srcDebet += amt; else srcKredit += Math.abs(amt);
          } else {
            srcDebet += toFloat(row[colMap.debet]);
            srcKredit += toFloat(row[colMap.kredit]);
          }
        }
      }
      await yieldUi();
    }
    const up = name.trim().toUpperCase();
    const isMemo = /MEMO|JU|JURNAL|AJE|GL|GENERAL|BUKU BESAR/.test(up);
    const isBalanced = rowEstimate > 0 && Math.abs(srcDebet - srcKredit) < 0.01;
    const mode = (isMemo || isBalanced || foundGrouped) ? 'double_entry' : 'auto_mirror';
    const [counterKode, counterNama] = (info.isCandidate && mode === 'auto_mirror') ? suggestCounterAccount(name, coaAccounts) : ['', ''];

    sheets.push({
      name,
      max_row: maxRow,
      is_candidate: info.isCandidate,
      suggested: info.isCandidate,
      is_grouped: foundGrouped,
      mode,
      counter_kode: counterKode,
      counter_nama: counterNama,
      row_estimate: rowEstimate,
      has_saldo_awal: hasSaldoAwal,
      hdr_idx: info.hdrIdx,
      col_map: info.colMap,
      col_options: info.colOptions,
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
    const detected = findHeaderRow(rows.slice(0, 60));
    const hdrIdx = (cfg.hdr_idx !== undefined && cfg.hdr_idx !== null) ? Number(cfg.hdr_idx) : detected.hdrIdx;
    const colMap = (cfg.col_map && cfg.col_map.tanggal !== undefined) ? cfg.col_map : detected.colMap;
    if (colMap.tanggal === undefined) continue;

    let srcCount = 0; let mirCount = 0; let sDebet = 0; let sKredit = 0;
    let currentAcct = null;
    for (let r = Math.max(0, hdrIdx + 1); r < rows.length; r++) {
      const row = rows[r] || [];
      if (isRepeatedTableHeaderRow(row)) continue;
      const grp = parseGroupedAccountHeader(row, colMap.tanggal);
      if (grp) { currentAcct = grp; continue; }

      const ket = colMap.keterangan !== undefined ? String(row[colMap.keterangan] ?? '').trim() : '';
      if (/^(saldo awal|opening balance|saldo akhir|ending balance|total|subtotal|jumlah)\b/i.test(ket)) continue;

      const dt = parseExcelDate(row[colMap.tanggal]);
      let kode = colMap.kode_akun !== undefined ? String(row[colMap.kode_akun] ?? '').trim() : '';
      let nama = colMap.nama_akun !== undefined ? String(row[colMap.nama_akun] ?? '').trim() : '';
      if (isJournalTypeOrNonAccount(nama)) nama = '';
      if (isJournalTypeOrNonAccount(kode)) kode = '';
      if (!kode && currentAcct) kode = currentAcct.kode_akun;
      if (!nama && currentAcct) nama = currentAcct.nama_akun;
      if (!kode && nama) kode = nama.slice(0, 24);
      if (!dt || !kode) continue;

      const ref = colMap.ref !== undefined ? String(row[colMap.ref] ?? '').trim() : '';
      const sumberVal = (colMap.sumber !== undefined && row[colMap.sumber]) ? String(row[colMap.sumber]).trim() : cfg.name;
      let debet = 0; let kredit = 0;
      if (colMap.amount !== undefined && colMap.debet === undefined) {
        const amt = toFloat(row[colMap.amount]);
        if (amt >= 0) debet = amt; else kredit = Math.abs(amt);
      } else {
        debet = colMap.debet !== undefined ? toFloat(row[colMap.debet]) : 0;
        kredit = colMap.kredit !== undefined ? toFloat(row[colMap.kredit]) : 0;
      }

      extracted.push({
        tanggal: dt, kode_akun: kode, nama_akun: nama, fs: inferFsType(kode, nama),
        ref, sumber: sumberVal || cfg.name, keterangan: ket, debet, kredit, nde_c: 0, nde_a: 0, ket_fiskal: '',
      });
      srcCount++; sDebet += debet; sKredit += kredit;

      if (cfg.mode === 'auto_mirror') {
        const cKode = String(cfg.counter_kode || '11.01.00').trim();
        const cNama = String(cfg.counter_nama || cfg.name).trim();
        extracted.push({
          tanggal: dt, kode_akun: cKode, nama_akun: cNama, fs: inferFsType(cKode, cNama),
          ref, sumber: sumberVal || cfg.name, keterangan: ket, debet: kredit, kredit: debet, nde_c: 0, nde_a: 0, ket_fiskal: '',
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

  // Hitung konsistensi BS/PL & section per digit awal nomor akun (berdasarkan override + nama akun, bukan hardcode nomor)
  const prefixCounts = {};
  const prefixSecCounts = {};
  for (const kode of Object.keys(agg)) {
    const d = kode[0];
    if (!/\d/.test(d)) continue;
    prefixCounts[d] = prefixCounts[d] || { BS: 0, PL: 0 };
    prefixSecCounts[d] = prefixSecCounts[d] || {};
    const ov = overrides[kode] || {};
    const pr = priorTb[kode] || {};
    const nama = String(ov.nama_akun || pr.nama_akun || agg[kode].nama_akun || '').trim();
    const explicitMap = String(ov.penggolongan || pr.penggolongan || '').trim();
    const nameGuess = inferPenggolongan('', nama); // tebak murni dari nama akun lebih dulu
    const refMap = explicitMap || nameGuess;
    const catFs = refMap ? getCategoryFs(refMap) : null;
    const catSec = refMap ? CATEGORY_SECTION_MAP[refMap] : null;
    const weight = explicitMap ? 5 : (nameGuess ? 2 : 1);
    const baseFs = catFs || ov.fs || pr.fs || inferFsType(kode, nama);
    if (baseFs === 'BS') prefixCounts[d].BS += weight;
    else if (baseFs === 'PL') prefixCounts[d].PL += weight;
    if (catSec) prefixSecCounts[d][catSec] = (prefixSecCounts[d][catSec] || 0) + weight;
  }
  const prefixFs = {};
  for (const [d, cnt] of Object.entries(prefixCounts)) {
    prefixFs[d] = cnt.PL > cnt.BS ? 'PL' : (cnt.BS > cnt.PL ? 'BS' : (/[456789]/.test(d) ? 'PL' : 'BS'));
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
    const d = kode[0];
    const allowedFs = prefixFs[d] || null;
    let penggolongan = '';
    let mappingConfidence = 'unmapped';
    if (ov.penggolongan && String(ov.penggolongan).trim()) {
      penggolongan = String(ov.penggolongan).trim();
      mappingConfidence = 'override';
    } else if (pr.penggolongan && String(pr.penggolongan).trim()) {
      penggolongan = String(pr.penggolongan).trim();
      mappingConfidence = 'ref';
    } else {
      const byName = inferPenggolongan('', nama, allowedFs);
      const byCode = byName || inferPenggolongan(kode, nama, allowedFs);
      if (byCode) {
        penggolongan = byCode;
        mappingConfidence = byName ? 'high' : 'low';
      }
    }
    let fs = String(ov.fs || pr.fs || getCategoryFs(penggolongan) || allowedFs || base.fs || inferFsType(kode, nama)).trim();
    if (fs !== 'BS' && fs !== 'PL') fs = inferFsType(kode, nama);
    const saldoAwal = Math.round(toFloat(ov.saldo_awal !== undefined ? ov.saldo_awal : (pr.saldo_awal || 0)) * 100) / 100;
    const aje = Math.round(toFloat(ov.aje || 0) * 100) / 100;
    const saldoBefore = Math.round((saldoAwal + base.debit - base.kredit) * 100) / 100;
    const saldoAfter = Math.round((saldoBefore + aje) * 100) / 100;

    if (!penggolongan && (saldoAwal !== 0 || base.debit !== 0 || base.kredit !== 0 || saldoAfter !== 0)) {
      unmapped.push(`${kode} - ${nama}`);
    }
    tbRows.push({
      kode_akun: kode, nama_akun: nama, fs, saldo_awal: saldoAwal, debit: base.debit, kredit: base.kredit,
      saldo_before_aje: saldoBefore, aje, saldo_after_aje: saldoAfter, note: ov.note || '',
      penggolongan, mapping_confidence: mappingConfidence, nde_c: base.nde_c, nde_a: base.nde_a, has_name_conflict: variants.length > 1,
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

function inferCustomCategorySpec(name, tbRows) {
  const n = String(name || '').toLowerCase();
  const sample = tbRows.find((r) => r.penggolongan === name) || {};
  const fs = sample.fs || inferFsType(sample.kode_akun || '', name);
  const k = String(sample.kode_akun || '');
  if (fs === 'BS') {
    if (/(hutang|utang|payable|liab|kewajiban|ymhd|accrued)/.test(n) || k.startsWith('2')) return { section: 'LIABILITY', sign: -1 };
    if (/(modal|equity|ekuitas|capital|saham|ditahan|retained)/.test(n) || k.startsWith('3')) return { section: 'EQUITY', sign: -1 };
    if (/(tetap|fixed|akumulasi|accumulated)/.test(n) || k.startsWith('12') || k.startsWith('17') || k.startsWith('18')) return { section: 'ASSET_FIXED', sign: 1 };
    return { section: 'ASSET', sign: 1 };
  }
  if (/(penjualan|sales|revenue|pendapatan usaha|omzet)/.test(n) || k.startsWith('4')) return { section: 'REVENUE', sign: -1 };
  if (/(pokok|hpp|cogs|cost of goods|cost of sales)/.test(n) || k.startsWith('5')) return { section: 'COGS', sign: 1 };
  if (/(bunga|lain|other|diluar usaha|outside)/.test(n) || k.startsWith('8')) return { section: 'OTHER', sign: -1 };
  return { section: 'OPEX', sign: 1 };
}

export function computeWorkingPaperClient(tbRows, glRows, pph22 = 0, pph23 = 0, pph25 = 0, priorMode = 'A', priorWpYears = [], priorWpRows = [], langPref = 'auto', wpSptOverrides = {}) {
  const lang = (langPref === 'en' || langPref === 'id') ? langPref : detectLanguage(glRows.length ? glRows : tbRows);
  const histMap = {};
  for (const r of priorWpRows) histMap[String(r.description || '').trim().toLowerCase()] = r;

  const byBefore = {}; const byAfter = {};
  for (const r of tbRows) {
    if (!r.penggolongan) continue;
    byBefore[r.penggolongan] = (byBefore[r.penggolongan] || 0) + toFloat(r.saldo_before_aje);
    byAfter[r.penggolongan] = (byAfter[r.penggolongan] || 0) + toFloat(r.saldo_after_aje);
  }

  const knownDescs = new Set(WP_TEMPLATE_LINES.map((s) => s.desc));
  const customSpecs = [];
  for (const key of Object.keys(byAfter)) {
    if (!knownDescs.has(key)) {
      const { section, sign } = inferCustomCategorySpec(key, tbRows);
      customSpecs.push({ desc: key, section, sign, spt: key, is_custom: true });
    }
  }
  const allSpecs = [...WP_TEMPLATE_LINES, ...customSpecs];

  const totals = { ASSET: { b: 0, a: 0 }, ASSET_FIXED: { b: 0, a: 0 }, LIABILITY: { b: 0, a: 0 }, EQUITY: { b: 0, a: 0 }, REVENUE: { b: 0, a: 0 }, COGS: { b: 0, a: 0 }, OPEX: { b: 0, a: 0 }, OTHER: { b: 0, a: 0 } };
  const lines = allSpecs.map((spec) => {
    const bVal = Math.round(spec.sign * (byBefore[spec.desc] || 0) * 100) / 100;
    const aVal = Math.round(spec.sign * (byAfter[spec.desc] || 0) * 100) / 100;
    const hRow = histMap[spec.desc.toLowerCase()] || {};
    if (totals[spec.section]) {
      totals[spec.section].b += bVal;
      totals[spec.section].a += aVal;
    }
    return {
      description: spec.desc,
      display_description: trLabel(spec.desc, lang),
      section: spec.section,
      sign: spec.sign,
      is_custom: Boolean(spec.is_custom),
      hist_values: hRow.hist_values || priorWpYears.map(() => 0),
      before_aje: bVal,
      after_aje: aVal,
      penggolongan_spt: String(wpSptOverrides[spec.desc] || hRow.penggolongan_spt || spec.spt).trim(),
      display_spt: trLabel(String(wpSptOverrides[spec.desc] || hRow.penggolongan_spt || spec.spt).trim(), lang),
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
    lang,
    prior_mode: priorMode,
    hist_years: priorWpYears,
    lines,
    custom_lines: customSpecs,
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
      pph_22: pph22, pph_23: pph23, pph_25: pph25,
      pph_kurang_lebih: Math.round((pphA - pph22 - pph23 - pph25) * 100) / 100,
    },
  };
}

export function computeFinancialStatementsClient(wpResult) {
  const lang = wpResult.lang || 'id';
  const bySpt = {};
  for (const l of wpResult.lines) bySpt[l.penggolongan_spt] = (bySpt[l.penggolongan_spt] || 0) + toFloat(l.after_aje);

  const stdSet = new Set(SPT_CAPTION_OPTIONS);
  const uniqCustom = (sec) => [...new Set((wpResult.lines || []).filter((l) => l.section === sec && l.penggolongan_spt && !stdSet.has(l.penggolongan_spt)).map((l) => l.penggolongan_spt))];
  const customAssetCur = uniqCustom('ASSET');
  const customAssetFix = uniqCustom('ASSET_FIXED');
  const customLiab = uniqCustom('LIABILITY');
  const customEq = uniqCustom('EQUITY');
  const customOpex = uniqCustom('OPEX');
  const customOther = uniqCustom('OTHER');
  const customRev = uniqCustom('REVENUE');
  const customCogs = uniqCustom('COGS');

  const aktivaLancar = [...BS_LEFT_CURRENT, ...customAssetCur].map((c) => ({ key: c, label: trLabel(c, lang), amount: bySpt[c] || 0 }));
  const aktivaTetap = [...BS_LEFT_FIXED, ...customAssetFix].map((c) => ({ key: c, label: trLabel(c, lang), amount: bySpt[c] || 0 }));
  const kewajiban = [...BS_RIGHT_LIAB, ...customLiab].map((c) => ({ key: c, label: trLabel(c, lang), amount: bySpt[c] || 0 }));
  const ekuitas = [...BS_RIGHT_EQUITY, ...customEq].map((c) => ({ key: c, label: trLabel(c, lang), amount: bySpt[c] || 0 }));

  const totLancar = aktivaLancar.reduce((s, x) => s + x.amount, 0);
  const totTetap = aktivaTetap.reduce((s, x) => s + x.amount, 0);
  const totAktiva = totLancar + totTetap;
  const totKew = kewajiban.reduce((s, x) => s + x.amount, 0);
  const totEq = ekuitas.reduce((s, x) => s + x.amount, 0);
  const totPasiva = totKew + totEq;

  const bwDepr = wpResult.fiscal_lines.filter((f) => f.type === 'Beda Waktu').reduce((s, f) => s + f.after_aje, 0);
  const btOther = wpResult.fiscal_lines.filter((f) => f.label !== 'Final' && f.type === 'Beda Tetap').reduce((s, f) => s + f.after_aje, 0);
  const finalBunga = wpResult.fiscal_lines.filter((f) => f.label === 'Final').reduce((s, f) => s + f.after_aje, 0);

  const penj = (bySpt.Penjualan || 0) + customRev.reduce((s, c) => s + (bySpt[c] || 0), 0);
  const hpp = (bySpt['Harga Pokok Penjualan'] || 0) + customCogs.reduce((s, c) => s + (bySpt[c] || 0), 0);
  const opexRows = [...PL_OPEX_CAPTIONS, ...customOpex].map((cap) => {
    const kom = bySpt[cap] || 0;
    const bt = cap === 'Beban Umum dan Administrasi Lain' ? -btOther : 0;
    const bw = cap === 'Beban Penyusutan Aset Tetap' ? -bwDepr : 0;
    return { key: cap, label: trLabel(cap, lang), komersial: kom, beda_tetap: bt, beda_waktu: bw, fiskal: kom - bt - bw };
  });
  const otherRows = [...PL_OTHER_CAPTIONS, ...customOther].map((cap) => {
    const kom = bySpt[cap] || 0;
    const bt = cap === 'Pendapatan Bunga Bank' ? finalBunga : 0;
    return { key: cap, label: trLabel(cap, lang), komersial: kom, beda_tetap: bt, beda_waktu: 0, fiskal: kom + bt };
  });
  const totOpexK = opexRows.reduce((s, r) => s + r.komersial, 0);
  const totOpexF = opexRows.reduce((s, r) => s + r.fiskal, 0);
  const totOtherK = otherRows.reduce((s, r) => s + r.komersial, 0);
  const totOtherF = otherRows.reduce((s, r) => s + r.fiskal, 0);
  const ebtK = (penj - hpp) - totOpexK + totOtherK;
  const ebtF = (penj - hpp) - totOpexF + totOtherF;
  const tieDiff = Math.round((ebtF - wpResult.summary.neto_fiskal_after) * 100) / 100;

  return {
    lang,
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

function inferFiscalGroupFromRow(golVal, yearsVal, rateVal, mappingStr = '', ketStr = '') {
  const g = String(golVal ?? '').trim().toLowerCase();
  const txt = `${mappingStr} ${ketStr}`.toLowerCase();
  if (/non[\s-]*permanen|tidak\s*permanen|semi\s*permanen/.test(g) || /non[\s-]*permanen|tidak\s*permanen/.test(txt)) return 'Bangunan Non-Permanen';
  if (/bangunan|gedung|building|permanen/.test(g) || /bangunan|gedung|building/.test(txt)) return 'Bangunan Permanen';
  if (/gol(ongan)?\s*4|\b4\b/.test(g)) return 'Golongan 4';
  if (/gol(ongan)?\s*3|\b3\b/.test(g)) return 'Golongan 3';
  if (/gol(ongan)?\s*2|\b2\b/.test(g)) return 'Golongan 2';
  if (/gol(ongan)?\s*1|\b1\b/.test(g)) return 'Golongan 1';

  const yrs = toFloat(yearsVal);
  if (yrs > 0) {
    if (yrs <= 4) return 'Golongan 1';
    if (yrs <= 8) return 'Golongan 2';
    if (yrs <= 16) return 'Golongan 3';
    return /bangunan|gedung|building/.test(txt) ? 'Bangunan Permanen' : 'Golongan 4';
  }
  const rt = toFloat(rateVal);
  const normRate = rt > 1 ? rt / 100 : rt;
  if (normRate > 0) {
    if (Math.abs(normRate - 0.25) < 0.02) return 'Golongan 1';
    if (Math.abs(normRate - 0.125) < 0.02) return 'Golongan 2';
    if (Math.abs(normRate - 0.0625) < 0.015) return 'Golongan 3';
    if (Math.abs(normRate - 0.05) < 0.01) return /bangunan|gedung|building/.test(txt) ? 'Bangunan Permanen' : 'Golongan 4';
    if (Math.abs(normRate - 0.10) < 0.01) return 'Bangunan Non-Permanen';
  }
  if (/kendaraan|mobil|motor|truk|vehicle|mesin|machinery|furniture/.test(txt)) return 'Golongan 2';
  return 'Golongan 1';
}

function analyzeFaSheet(rows, sheetName = '') {
  const maxScan = Math.min(rows.length, 25);
  const maxCols = Math.max(...rows.slice(0, Math.min(rows.length, 60)).map((r) => (r || []).length), 0);

  const aliases = {
    mapping: ['mapping', 'kelompok', 'kategori', 'category', 'jenis aset', 'group', 'code', 'kode'],
    keterangan: ['keterangan', 'nama aset', 'nama aktiva', 'description', 'asset name', 'uraian', 'item', 'nama barang', 'asset'],
    tanggal: ['waktu perolehan', 'tgl perolehan', 'tanggal perolehan', 'acq. date', 'acq date', 'acquisition date', 'purchase date', 'tgl beli', 'tanggal', 'date'],
    cost: ['harga perolehan', 'nilai perolehan', 'acquisition cost', 'harga beli', 'nilai aset', 'original cost', 'cost'],
    golongan: ['golongan', 'gol', 'kelompok fiskal', 'tax group'],
    masa: ['masa manfaat', 'useful life', 'umur ekonomis', 'umur', 'life', 'year'],
    tarif: ['tarif', 'rate', '%'],
    bulan: ['bulan perolehan', 'bln perolehan', 'bulan', 'month'],
    tahun: ['tahun perolehan', 'thn perolehan', 'acq year'],
    beda: ['beda tetap', 'koreksi fiskal', 'permanent diff'],
  };

  let bestHdrIdx = -1;
  let bestScore = -1;
  let bestColMap = {};

  for (let i = 0; i < maxScan; i++) {
    const r0 = rows[i] || [];
    const r1 = rows[i + 1] || [];
    const combined = Array.from({ length: maxCols }, (_, c) =>
      `${String(r0[c] ?? '').trim()} ${String(r1[c] ?? '').trim()}`.trim().toLowerCase().replace(/\s+/g, ' ')
    );
    const single = Array.from({ length: maxCols }, (_, c) =>
      String(r0[c] ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
    );

    const colMap = {};
    let score = 0;
    for (const [key, pats] of Object.entries(aliases)) {
      let found = -1;
      for (const p of pats) {
        const idx = combined.findIndex((h, c) => h && h.includes(p) && !Object.values(colMap).includes(c));
        if (idx >= 0) {
          if (key === 'tahun' && /berakhir|end/.test(combined[idx])) continue;
          if (key === 'cost' && /buku|nbv|akumulasi|penyusutan|depreciation/.test(combined[idx])) continue;
          if (key === 'masa' && /berakhir|perolehan|end/.test(combined[idx])) continue;
          found = idx;
          break;
        }
      }
      if (found < 0) {
        for (const p of pats) {
          const idx = single.findIndex((h, c) => h && h.includes(p) && !Object.values(colMap).includes(c));
          if (idx >= 0) {
            if (key === 'tahun' && /berakhir|end/.test(single[idx])) continue;
            if (key === 'cost' && /buku|nbv|akumulasi|penyusutan|depreciation/.test(single[idx])) continue;
            if (key === 'masa' && /berakhir|perolehan|end/.test(single[idx])) continue;
            found = idx;
            break;
          }
        }
      }
      if (found >= 0) {
        colMap[key] = found;
        score += (key === 'keterangan' || key === 'cost' || key === 'tanggal') ? 3 : 1;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestHdrIdx = i;
      bestColMap = colMap;
    }
  }

  let dataStart = bestHdrIdx >= 0 ? bestHdrIdx + 1 : 0;
  if (bestHdrIdx >= 0 && rows[bestHdrIdx + 1]) {
    const nxtJoined = (rows[bestHdrIdx + 1] || []).map((c) => String(c || '').toLowerCase()).join(' ');
    if (/(perolehan|manfaat|golongan|tarif|metode|penyusutan|rate|cost|date)/.test(nxtJoined)) {
      dataStart = bestHdrIdx + 2;
    }
  }

  const sampleData = rows.slice(dataStart, Math.min(rows.length, dataStart + 80));
  if (bestColMap.tanggal === undefined || bestColMap.cost === undefined || bestColMap.keterangan === undefined) {
    const colStats = Array.from({ length: maxCols }, (_, c) => ({
      c, dates: 0, bigNums: 0, maxNum: 0, texts: 0, avgLen: 0, totalLen: 0,
    }));
    for (const row of sampleData) {
      if (!row) continue;
      const joined = row.map((v) => String(v || '').toUpperCase()).join(' ');
      if (/\b(TOTAL|JUMLAH|SUBTOTAL)\b/.test(joined)) continue;
      for (let c = 0; c < maxCols; c++) {
        const v = row[c];
        if (v === null || v === undefined || String(v).trim() === '') continue;
        const st = colStats[c];
        if (parseExcelDate(v)) st.dates++;
        else if (typeof v === 'number' || /^[\d.,\-\s()]+$/.test(String(v).trim())) {
          const num = toFloat(v);
          if (num >= 100000) {
            st.bigNums++;
            if (num > st.maxNum) st.maxNum = num;
          }
        } else {
          const s = String(v).trim();
          if (s.length >= 2 && !/^(no|rp|idr|straight|garis)/i.test(s)) {
            st.texts++;
            st.totalLen += s.length;
          }
        }
      }
    }
    colStats.forEach((st) => { st.avgLen = st.texts ? st.totalLen / st.texts : 0; });

    if (bestColMap.tanggal === undefined) {
      const dCol = [...colStats].filter((s) => s.dates >= 1).sort((a, b) => b.dates - a.dates)[0];
      if (dCol) bestColMap.tanggal = dCol.c;
    }
    if (bestColMap.cost === undefined) {
      const cCol = [...colStats]
        .filter((s) => s.bigNums >= 1 && s.c !== bestColMap.tanggal)
        .sort((a, b) => (b.bigNums - a.bigNums) || (a.c - b.c))[0];
      if (cCol) bestColMap.cost = cCol.c;
    }
    if (bestColMap.keterangan === undefined) {
      const tCol = [...colStats]
        .filter((s) => s.texts >= 1 && s.c !== bestColMap.tanggal && s.c !== bestColMap.cost && s.c !== bestColMap.mapping)
        .sort((a, b) => (b.texts * Math.min(b.avgLen, 25)) - (a.texts * Math.min(a.avgLen, 25)))[0];
      if (tCol) bestColMap.keterangan = tCol.c;
    }
  }

  const assets = [];
  let currentCategory = '';
  for (let r = dataStart; r < rows.length; r++) {
    const row = rows[r] || [];
    const nonEmpty = row.filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
    if (!nonEmpty.length) continue;
    const rowJoinedUpper = nonEmpty.map((v) => String(v).trim().toUpperCase()).join(' ');
    if (/\b(TOTAL|JUMLAH|SUBTOTAL|GRAND TOTAL)\b/.test(rowJoinedUpper)) continue;

    const mapCell = bestColMap.mapping !== undefined ? String(row[bestColMap.mapping] ?? '').trim() : '';
    const ketCell = bestColMap.keterangan !== undefined ? String(row[bestColMap.keterangan] ?? '').trim() : '';
    const cost = bestColMap.cost !== undefined ? toFloat(row[bestColMap.cost]) : 0;
    let tgl = bestColMap.tanggal !== undefined ? parseExcelDate(row[bestColMap.tanggal]) : null;
    if (!tgl && bestColMap.tahun !== undefined) {
      const thn = Math.floor(toFloat(row[bestColMap.tahun]));
      const bln = bestColMap.bulan !== undefined ? Math.max(1, Math.min(12, Math.floor(toFloat(row[bestColMap.bulan]) || 1))) : 1;
      if (thn >= 1980 && thn <= 2100) tgl = `${thn}-${String(bln).padStart(2, '0')}-01`;
    }

    if (cost === 0 && !tgl && (mapCell || ketCell)) {
      const catCandidate = mapCell || ketCell;
      if (catCandidate.length >= 3 && !/^\d+$/.test(catCandidate)) {
        currentCategory = catCandidate;
      }
      continue;
    }

    if (cost <= 0) continue;

    const finalMapping = mapCell || currentCategory || 'Aset Tetap';
    const finalKet = ketCell || mapCell || currentCategory || 'Aset Tetap';
    const gol = inferFiscalGroupFromRow(
      bestColMap.golongan !== undefined ? row[bestColMap.golongan] : '',
      bestColMap.masa !== undefined ? row[bestColMap.masa] : '',
      bestColMap.tarif !== undefined ? row[bestColMap.tarif] : '',
      finalMapping,
      finalKet
    );
    const beda = bestColMap.beda !== undefined ? toFloat(row[bestColMap.beda]) : 0;

    assets.push({
      mapping: finalMapping,
      keterangan: finalKet,
      waktu_perolehan: tgl || '2025-01-01',
      harga_perolehan: Math.round(cost * 100) / 100,
      golongan: gol,
      beda_tetap: Math.round(beda * 100) / 100,
    });
  }

  const nameBonus = /^(fa|at|aset\s*tetap|aktiva\s*tetap|fixed\s*asset|daftar\s*aset|penyusutan)$/i.test(sheetName.trim()) ? 20
    : /(aset|aktiva|asset|depr|penyusutan|\bfa\b|\bat\b)/i.test(sheetName) ? 8 : 0;
  return {
    sheetName,
    hdrIdx: bestHdrIdx,
    colMap: bestColMap,
    assets,
    score: nameBonus + bestScore + Math.min(assets.length * 2, 20),
  };
}

export async function inspectFaWorkbookClient(arrayBuffer) {
  const wb = readXlsxFast(arrayBuffer);
  const results = wb.SheetNames.map((name) => {
    const rows = sheetToRows(wb.Sheets[name]);
    return analyzeFaSheet(rows, name);
  }).sort((a, b) => b.score - a.score);
  return {
    sheets: results,
    best: results.find((r) => r.assets.length > 0) || results[0] || null,
  };
}

export async function parseFaWorkbookClient(arrayBuffer, preferredSheet = null) {
  const inspected = await inspectFaWorkbookClient(arrayBuffer);
  if (preferredSheet) {
    const found = inspected.sheets.find((s) => s.sheetName === preferredSheet);
    if (found) return found.assets;
  }
  return inspected.best ? inspected.best.assets : [];
}

export async function inspectTbWorkbookClient(arrayBuffer) {
  const wb = readXlsxFast(arrayBuffer, { sheetRows: 25 });
  await yieldUi();
  const sheets = wb.SheetNames.map((name) => {
    const rows = sheetToRows(wb.Sheets[name], 25);
    let hdrIdx = -1;
    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const joined = (rows[i] || []).map((c) => String(c || '').toUpperCase()).join(' ');
      if (joined.includes('KODE') || joined.includes('AKUN') || joined.includes('ACCOUNT') || joined.includes('SALDO') || joined.includes('BALANCE')) {
        hdrIdx = i;
        break;
      }
    }
    const hdrRow = hdrIdx >= 0 ? (rows[hdrIdx] || []) : (rows[0] || []);
    const hdrUpper = hdrRow.map((c) => String(c || '').trim().toUpperCase());
    const findCol = (pats) => hdrUpper.findIndex((h) => pats.some((p) => h.includes(p)));
    const colOptions = Array.from({ length: Math.max(hdrRow.length, 14) }, (_, idx) => ({
      idx,
      label: `Kolom ${String.fromCharCode(65 + (idx % 26))}${hdrRow[idx] ? ` (${String(hdrRow[idx]).trim().slice(0, 24)})` : ''}`,
    }));
    const cAwal = findCol(['SALDO AWAL', 'OPENING', 'AWAL']);
    const cAkhir = findCol(['SALDO AKHIR', 'AFTER AJE', 'ENDING', 'BALANCE', 'AKHIR']);
    return {
      name,
      hdr_idx: hdrIdx,
      col_options: colOptions,
      col_map: {
        kode_akun: Math.max(0, findCol(['KODE AKUN', 'NO AKUN', 'NO. AKUN', 'ACCOUNT CODE', 'ACCOUNT NO', 'KODE'])),
        nama_akun: findCol(['NAMA AKUN', 'ACCOUNT NAME', 'NAMA PERKIRAAN', 'DESCRIPTION']),
        fs: findCol(['FS', 'BS/PL', 'TYPE']),
        saldo_awal: cAwal >= 0 ? cAwal : cAkhir,
        saldo_akhir: cAkhir >= 0 ? cAkhir : cAwal,
        aje: findCol(['AJE', 'ADJUSTMENT']),
        penggolongan: findCol(['PENGGOLONGAN', 'MAPPING', 'GROUP', 'CATEGORY']),
      },
    };
  });
  return { sheets };
}

export async function parseTbSheetClient(arrayBuffer, cfg) {
  const wb = readXlsxFast(arrayBuffer, { sheets: [cfg.sheetName] });
  const ws = wb.Sheets[cfg.sheetName];
  if (!ws) return {};
  const rows = sheetToRows(ws);
  const hdrIdx = cfg.hdrIdx >= 0 ? Number(cfg.hdrIdx) : -1;
  const cm = cfg.colMap || {};
  const overrides = {};
  for (let r = hdrIdx + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const code = cm.kode_akun >= 0 ? String(row[cm.kode_akun] ?? '').trim() : '';
    if (!code || /^(total|jumlah)/i.test(code)) continue;
    const nama = cm.nama_akun >= 0 && row[cm.nama_akun] ? String(row[cm.nama_akun]).trim() : undefined;
    let fs = cm.fs >= 0 && row[cm.fs] ? String(row[cm.fs]).trim().toUpperCase() : '';
    if (fs !== 'BS' && fs !== 'PL') fs = inferFsType(code, nama || '');
    const saldoCol = cfg.importMode === 'prior_akhir' ? cm.saldo_akhir : cm.saldo_awal;
    let saldoVal = saldoCol >= 0 ? toFloat(row[saldoCol]) : 0;
    if (cfg.importMode === 'prior_akhir' && fs === 'PL') saldoVal = 0;
    overrides[code] = {
      nama_akun: nama,
      fs,
      saldo_awal: saldoVal,
      aje: cm.aje >= 0 ? toFloat(row[cm.aje]) : 0,
      penggolongan: cm.penggolongan >= 0 && row[cm.penggolongan] ? String(row[cm.penggolongan]).trim() : '',
    };
  }
  return overrides;
}

export async function parseTbWorkbookClient(arrayBuffer) {
  const inspected = await inspectTbWorkbookClient(arrayBuffer);
  const sheet = inspected.sheets.find((s) => s.name.toLowerCase() === 'tb') || inspected.sheets[0];
  if (!sheet) return {};
  return parseTbSheetClient(arrayBuffer, {
    sheetName: sheet.name, hdrIdx: sheet.hdr_idx, colMap: sheet.col_map, importMode: 'current_awal',
  });
}

