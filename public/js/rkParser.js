// Client-side Rekening Koran -> GL parser & ExcelJS exporter (BCA, BSI, CIMB, Mandiri, Muamalat, Permata, Generic)
import { extractPdfPages } from './pdfUtils.js';
import {
  ACCT_FMT, BORDER_DATA, BORDER_TOTAL, DATE_FMT, FILL_TOTAL,
  FONT_DATA, FONT_TITLE, FONT_TOTAL, autoFitColumns, downloadWorkbook, styleHeaderRow,
} from './excelStyles.js';

const NUM_RE = /^-?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}-?$/;
const MON_ID = {
  JANUARI: 1, FEBRUARI: 2, MARET: 3, APRIL: 4, MEI: 5, JUNI: 6,
  JULI: 7, AGUSTUS: 8, SEPTEMBER: 9, OKTOBER: 10, NOVEMBER: 11, DESEMBER: 12,
};

function clean(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

export function parseBankAmount(val, nullable = false) {
  if (val === null || val === undefined) return nullable ? null : 0;
  let s = String(val).replace(/[\s\u00a0]/g, '');
  if (!s || s === '-' || s === '—') return nullable ? null : 0;
  const neg = (s.startsWith('(') && s.endsWith(')')) || s.startsWith('-') || s.endsWith('-');
  s = s.replace(/^[(-]+|[)-]+$/g, '');
  let norm = s;
  if (NUM_RE.test(s)) norm = s.replace(/,/g, '');
  else if (/^\d{1,3}(?:\.\d{3})+,\d{2}$/.test(s)) norm = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d+,\d{2}$/.test(s)) norm = s.replace(',', '.');
  else if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) norm = s.replace(/\./g, '');
  else if (/^\d{1,3}(?:,\d{3})+$/.test(s)) norm = s.replace(/,/g, '');
  else if (!/^\d+$/.test(s)) throw new Error(`Nilai uang tidak dapat dikenali: ${val}`);
  const num = Number(norm);
  if (Number.isNaN(num)) throw new Error(`Angka tidak valid: ${val}`);
  return neg ? -num : num;
}

function parseDateStr(str) {
  const s = clean(str);
  let m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  m = s.match(/^(\d{2})\/(\d{2})\/(\d{2})$/);
  if (m) return `20${m[3]}-${m[1]}-${m[2]}`;
  return s;
}

function detectBank(fullText) {
  const up = fullText.toUpperCase();
  if (up.includes('BANK SYARIAH INDONESIA') || up.includes('BSI')) return 'BSI';
  if (up.includes('CIMB NIAGA')) return 'CIMB Niaga';
  if (up.includes('BANK MANDIRI') || up.includes('MANDIRI')) return 'Mandiri';
  if (up.includes('MUAMALAT')) return 'Muamalat';
  if (up.includes('PERMATA')) return 'Permata';
  if (up.includes('BCA') || up.includes('BANK CENTRAL ASIA')) return 'BCA';
  return 'Bank Lain';
}

function parseGenericLines(pages, bankName) {
  const records = [];
  const amtRe = /-?(?:\d{1,3}(?:[.,]\d{3})+|\d+)[.,]\d{2}-?/g;
  for (const pg of pages) {
    for (const line of pg.lines) {
      const dm = line.match(/\b(\d{2}[\/\-]\d{2}[\/\-]\d{2,4}|\d{4}[\/\-]\d{2}[\/\-]\d{2})\b/);
      if (!dm) continue;
      const amts = line.match(amtRe) || [];
      if (amts.length < 2) continue;
      const dt = parseDateStr(dm[1]);
      const vals = amts.map((a) => parseBankAmount(a));
      let debet = 0; let kredit = 0; let saldo = 0;
      if (vals.length >= 3) {
        // Check if CR/DB marker exists
        const up = line.toUpperCase();
        if (/\bCR\b/.test(up) && vals[vals.length - 2] > 0) {
          debet = vals[vals.length - 2];
        } else if (/\bDB\b/.test(up) && vals[vals.length - 2] > 0) {
          kredit = vals[vals.length - 2];
        } else {
          kredit = Math.abs(vals[vals.length - 3]);
          debet = Math.abs(vals[vals.length - 2]);
        }
        saldo = vals[vals.length - 1];
      } else {
        const amt = vals[0];
        saldo = vals[1];
        if (/\b(CR|K)\b/i.test(line)) debet = Math.abs(amt);
        else kredit = Math.abs(amt);
      }
      const desc = clean(line.replace(dm[0], '').replace(amtRe, ''));
      records.push({
        tanggal: dt,
        uraian: desc || 'Transaksi',
        debet: Math.round(debet * 100) / 100,
        kredit: Math.round(kredit * 100) / 100,
        saldo: Math.round(saldo * 100) / 100,
      });
    }
  }
  return records;
}

export async function expandRkUploads(files) {
  const candidates = [];
  for (const file of files) {
    const lower = file.name.toLowerCase();
    const buf = await file.arrayBuffer();
    if (lower.endsWith('.pdf')) {
      candidates.push({ filename: file.name, buffer: buf });
    } else if (lower.endsWith('.zip')) {
      const zip = await window.JSZip.loadAsync(buf);
      for (const [name, entry] of Object.entries(zip.files)) {
        if (!entry.dir && name.toLowerCase().endsWith('.pdf')) {
          const pdfBuf = await entry.async('arraybuffer');
          candidates.push({ filename: name.split('/').pop(), buffer: pdfBuf });
        }
      }
    }
  }
  return candidates;
}

export async function parseBankPdfClient(buffer, filename) {
  const pages = await extractPdfPages(buffer);
  const fullText = pages.map((p) => p.text).join('\n');
  if (!fullText.trim()) {
    throw new Error(`${filename}: PDF tidak memiliki lapisan teks (scan/gambar belum didukung).`);
  }
  const bank = detectBank(fullText);
  const records = parseGenericLines(pages, bank);
  if (!records.length) {
    throw new Error(`${filename}: Tidak ditemukan baris transaksi yang dapat dibaca pada PDF (${bank}).`);
  }

  let rekening = '-';
  const mRek = fullText.match(/(?:Rekening|No\.?\s*Rekening|Account\s*No\.?)\s*[:\-]?\s*(\d[\d\-]{5,20})/i);
  if (mRek) rekening = mRek[1].replace(/-/g, '');

  const firstDate = records[0].tanggal;
  const year = Number(firstDate.slice(0, 4)) || 2025;
  const month = Number(firstDate.slice(5, 7)) || 1;
  const debet = records.reduce((s, r) => s + r.debet, 0);
  const kredit = records.reduce((s, r) => s + r.kredit, 0);
  const firstTx = records[0];
  const saldoAwal = Math.round((firstTx.saldo - firstTx.debet + firstTx.kredit) * 100) / 100;
  const saldoAkhir = records[records.length - 1].saldo;

  return {
    bank,
    file: filename,
    rekening,
    year,
    month,
    saldo_awal: saldoAwal,
    saldo_akhir: saldoAkhir,
    debet: Math.round(debet * 100) / 100,
    kredit: Math.round(kredit * 100) / 100,
    transactions: records,
    warnings: [],
  };
}

export async function exportRkExcelClient(statements, company, code) {
  const wb = new window.ExcelJS.Workbook();
  const ws = wb.addWorksheet('GL');

  ws.getCell('A1').value = (company || 'BUKU BANK').trim();
  ws.getCell('A1').font = FONT_TITLE;
  ws.getCell('A2').value = 'Buku Bank';
  ws.getCell('A2').font = FONT_TITLE;
  const years = [...new Set(statements.map((s) => s.year))].sort();
  ws.getCell('A3').value = years.join(', ');
  ws.getCell('A3').font = FONT_TOTAL;

  const headers = [
    'Tanggal', 'No. Bukti', 'Kode Akun', 'Kode Lawan Akun', 'Nama Akun',
    'Uraian', 'Debet', 'Kredit', 'Saldo', 'Nama Vendor',
  ];
  headers.forEach((h, i) => { ws.getCell(5, i + 1).value = h; });
  styleHeaderRow(ws, 5, headers.length);
  ws.views = [{ state: 'frozen', ySplit: 5 }];

  const bankCode = /^\d{1,14}$/.test(code) && !code.startsWith('0') ? Number(code) : code;
  let r = 7;
  const sorted = [...statements].sort((a, b) =>
    `${a.rekening}-${a.year}-${a.month}`.localeCompare(`${b.rekening}-${b.year}-${b.month}`)
  );

  for (const stmt of sorted) {
    ws.getCell(r, 6).value = `SALDO BANK AWAL - ${stmt.bank} - ${stmt.rekening} - ${String(stmt.month).padStart(2, '0')}/${stmt.year}`;
    ws.getCell(r, 9).value = Number(stmt.saldo_awal || 0);
    for (let c = 1; c <= 10; c++) {
      const cell = ws.getCell(r, c);
      cell.font = FONT_TOTAL;
      cell.fill = FILL_TOTAL;
      cell.border = BORDER_DATA;
      if (c >= 7 && c <= 9) cell.numFmt = ACCT_FMT;
    }
    r++;

    for (const t of stmt.transactions) {
      ws.getCell(r, 1).value = t.tanggal;
      ws.getCell(r, 1).numFmt = DATE_FMT;
      ws.getCell(r, 3).value = bankCode;
      ws.getCell(r, 6).value = t.uraian;
      ws.getCell(r, 7).value = t.debet ? Number(t.debet) : null;
      ws.getCell(r, 8).value = t.kredit ? Number(t.kredit) : null;
      ws.getCell(r, 9).value = Number(t.saldo);
      for (let c = 1; c <= 10; c++) {
        const cell = ws.getCell(r, c);
        cell.font = FONT_DATA;
        cell.border = BORDER_DATA;
        if (c >= 7 && c <= 9) cell.numFmt = ACCT_FMT;
      }
      r++;
    }
  }

  autoFitColumns(ws);
  await downloadWorkbook(wb, 'GL_Rekening_Koran.xlsx');
}
