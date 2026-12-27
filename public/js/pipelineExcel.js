// 7-Sheet Formula-Linked ExcelJS Exporter for SPT 1771 Pipeline (Status, GL, TB, WP, FA, BS, PL)
import {
  ACCT_FMT, BORDER_DATA, BORDER_TOTAL, DATE_FMT, FILL_OK, FILL_SECTION, FILL_TOTAL,
  FONT_DATA, FONT_SECTION, FONT_TITLE, FONT_TOTAL, PCT_FMT,
  autoFitColumns, colLetter, downloadWorkbook, styleHeaderRow,
} from './excelStyles.js';
import {
  BS_LEFT_CURRENT, BS_LEFT_FIXED, BS_RIGHT_EQUITY, BS_RIGHT_LIAB,
  FISCAL_CORRECTION_LINES, PL_OPEX_CAPTIONS, PL_OTHER_CAPTIONS, WP_TEMPLATE_LINES, trLabel,
} from './pipelineEngine.js';

export async function exportPipelineExcelClient({
  companyName, fiscalYear, glRows, faAssets, tbRows, wpResult, pph22 = 0, pph23 = 0, pph25 = 0,
}) {
  const wb = new window.ExcelJS.Workbook();
  const wsStatus = wb.addWorksheet('Status');
  const wsGl = wb.addWorksheet('GL');
  const wsTb = wb.addWorksheet('TB');
  const wsWp = wb.addWorksheet('WP');
  const wsFa = wb.addWorksheet('FA');
  const wsBs = wb.addWorksheet('BS');
  const wsPl = wb.addWorksheet('PL');

  const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const company = (companyName || 'PERUSAHAAN').trim();

  // 2. GL
  wsGl.getCell('A1').value = company; wsGl.getCell('A1').font = FONT_TITLE;
  wsGl.getCell('A2').value = 'General Ledger'; wsGl.getCell('A2').font = FONT_TITLE;
  wsGl.getCell('A3').value = `Tahun Pajak ${fiscalYear}`; wsGl.getCell('A3').font = FONT_TOTAL;

  const glHeaders = ['Tanggal', 'Kode Akun', 'Nama Akun', 'FS', 'Ref', 'Sumber', 'Keterangan', 'Debet', 'Kredit', 'Saldo', 'Bulan', 'NDE (C)', 'NDE (A)', 'Keterangan Fiskal'];
  glHeaders.forEach((h, i) => { wsGl.getCell(6, i + 1).value = h; });
  styleHeaderRow(wsGl, 6, glHeaders.length);
  wsGl.views = [{ state: 'frozen', ySplit: 6 }];

  const glStart = 7;
  glRows.forEach((r, idx) => {
    const rn = glStart + idx;
    wsGl.getCell(rn, 1).value = r.tanggal || '';
    if (r.tanggal) wsGl.getCell(rn, 1).numFmt = DATE_FMT;
    wsGl.getCell(rn, 2).value = String(r.kode_akun || '');
    wsGl.getCell(rn, 3).value = String(r.nama_akun || '');
    wsGl.getCell(rn, 4).value = String(r.fs || 'BS');
    wsGl.getCell(rn, 5).value = String(r.ref || '');
    wsGl.getCell(rn, 6).value = String(r.sumber || '');
    wsGl.getCell(rn, 7).value = String(r.keterangan || '');
    wsGl.getCell(rn, 8).value = Number(r.debet || 0);
    wsGl.getCell(rn, 9).value = Number(r.kredit || 0);
    wsGl.getCell(rn, 10).value = { formula: `H${rn}-I${rn}` };
    wsGl.getCell(rn, 11).value = { formula: `IF(A${rn}="","",MONTH(A${rn}))` };
    wsGl.getCell(rn, 12).value = Number(r.nde_c || 0);
    wsGl.getCell(rn, 13).value = Number(r.nde_a || 0);
    wsGl.getCell(rn, 14).value = String(r.ket_fiskal || '');
    for (let c = 1; c <= 14; c++) {
      const cell = wsGl.getCell(rn, c);
      cell.font = FONT_DATA; cell.border = BORDER_DATA;
      if ([8, 9, 10, 12, 13].includes(c)) cell.numFmt = ACCT_FMT;
    }
  });
  const glEnd = Math.max(glStart, glStart + glRows.length - 1);
  wsGl.getCell(5, 7).value = 'TOTAL'; wsGl.getCell(5, 7).font = FONT_TOTAL;
  [[8, 'H'], [9, 'I'], [10, 'J'], [12, 'L'], [13, 'M']].forEach(([ci, cl]) => {
    const c = wsGl.getCell(5, ci);
    c.value = glRows.length ? { formula: `SUM(${cl}${glStart}:${cl}${glEnd})` } : 0;
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_TOTAL;
  });
  autoFitColumns(wsGl);

  // 3. TB
  wsTb.getCell('A1').value = { formula: 'GL!A1' }; wsTb.getCell('A1').font = FONT_TITLE;
  wsTb.getCell('A2').value = 'TRIAL BALANCE'; wsTb.getCell('A2').font = FONT_TITLE;
  wsTb.getCell('A3').value = { formula: 'GL!A3' }; wsTb.getCell('A3').font = FONT_TOTAL;

  const tbHeaders = ['Kode Akun', 'Nama Akun', 'FS', 'Saldo Awal', 'Debit', 'Kredit', 'Saldo Akhir Before AJE', 'AJE', 'Saldo Akhir After AJE', 'Note', 'Penggolongan', 'NDE (C)', 'NDE (A)'];
  tbHeaders.forEach((h, i) => { wsTb.getCell(6, i + 1).value = h; });
  styleHeaderRow(wsTb, 6, tbHeaders.length);
  wsTb.views = [{ state: 'frozen', ySplit: 6 }];

  const tbStart = 7;
  tbRows.forEach((r, idx) => {
    const rn = tbStart + idx;
    wsTb.getCell(rn, 1).value = String(r.kode_akun || '');
    wsTb.getCell(rn, 2).value = String(r.nama_akun || '');
    wsTb.getCell(rn, 3).value = String(r.fs || 'BS');
    wsTb.getCell(rn, 4).value = Number(r.saldo_awal || 0);
    wsTb.getCell(rn, 5).value = { formula: `SUMIFS(GL!$H:$H, GL!$B:$B, TB!$A${rn})` };
    wsTb.getCell(rn, 6).value = { formula: `SUMIFS(GL!$I:$I, GL!$B:$B, TB!$A${rn})` };
    wsTb.getCell(rn, 7).value = { formula: `D${rn}+E${rn}-F${rn}` };
    wsTb.getCell(rn, 8).value = Number(r.aje || 0);
    wsTb.getCell(rn, 9).value = { formula: `G${rn}+H${rn}` };
    wsTb.getCell(rn, 10).value = String(r.note || '');
    wsTb.getCell(rn, 11).value = String(r.penggolongan || '');
    wsTb.getCell(rn, 12).value = { formula: `SUMIFS(GL!$L:$L, GL!$B:$B, TB!$A${rn})` };
    wsTb.getCell(rn, 13).value = { formula: `SUMIFS(GL!$M:$M, GL!$B:$B, TB!$A${rn})` };
    for (let c = 1; c <= 13; c++) {
      const cell = wsTb.getCell(rn, c);
      cell.font = FONT_DATA; cell.border = BORDER_DATA;
      if ([4, 5, 6, 7, 8, 9, 12, 13].includes(c)) cell.numFmt = ACCT_FMT;
    }
  });
  const tbEnd = Math.max(tbStart, tbStart + tbRows.length - 1);
  const tbTotRow = tbRows.length ? tbEnd + 1 : tbStart + 1;
  wsTb.getCell(tbTotRow, 2).value = 'TOTAL'; wsTb.getCell(tbTotRow, 2).font = FONT_TOTAL;
  [[4, 'D'], [5, 'E'], [6, 'F'], [7, 'G'], [8, 'H'], [9, 'I'], [12, 'L'], [13, 'M']].forEach(([ci, cl]) => {
    const c = wsTb.getCell(tbTotRow, ci);
    c.value = tbRows.length ? { formula: `SUM(${cl}${tbStart}:${cl}${tbEnd})` } : 0;
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.border = BORDER_TOTAL; c.fill = FILL_TOTAL;
  });
  autoFitColumns(wsTb);

  // 5. FA
  wsFa.getCell('A1').value = { formula: 'GL!A1' }; wsFa.getCell('A1').font = FONT_TITLE;
  wsFa.getCell('A2').value = 'DAFTAR PENYUSUTAN ASET TETAP FISKAL (UU PPh PASAL 11 / PMK 72/2023)'; wsFa.getCell('A2').font = FONT_TITLE;
  wsFa.getCell('A3').value = fiscalYear; wsFa.getCell('A3').font = FONT_TOTAL;

  const faHeaders = ['No', 'Mapping', 'Keterangan', 'Waktu Perolehan', 'Harga Perolehan', 'Golongan', 'Tarif', 'Metode Penyusutan', 'Masa Manfaat', 'Bulan Perolehan', 'Tahun Perolehan', 'Tahun Berakhir', 'Nilai Buku Awal', 'Penyusutan Tahun Berjalan', 'Beda Tetap', 'Akumulasi Penyusutan', 'Nilai Buku (NBV)'];
  faHeaders.forEach((h, i) => { wsFa.getCell(6, i + 1).value = h; });
  styleHeaderRow(wsFa, 6, faHeaders.length);
  wsFa.views = [{ state: 'frozen', ySplit: 6 }];

  const faStart = 7;
  faAssets.forEach((a, idx) => {
    const r = faStart + idx;
    wsFa.getCell(r, 1).value = idx + 1;
    wsFa.getCell(r, 2).value = String(a.mapping || 'Aset Tetap');
    wsFa.getCell(r, 3).value = String(a.keterangan || '');
    wsFa.getCell(r, 4).value = String(a.waktu_perolehan || `${fiscalYear}-01-01`);
    wsFa.getCell(r, 4).numFmt = DATE_FMT;
    wsFa.getCell(r, 5).value = Number(a.harga_perolehan || 0);
    wsFa.getCell(r, 6).value = String(a.golongan || 'Golongan 1');
    wsFa.getCell(r, 7).value = Number(a.tarif || 0.25);
    wsFa.getCell(r, 8).value = String(a.metode || 'Garis Lurus');
    wsFa.getCell(r, 9).value = Number(a.masa_manfaat || 4);
    wsFa.getCell(r, 10).value = Number(a.bulan_perolehan || 1);
    wsFa.getCell(r, 11).value = Number(a.tahun_perolehan || fiscalYear);
    wsFa.getCell(r, 12).value = { formula: `K${r}+I${r}` };
    wsFa.getCell(r, 13).value = Number(a.nilai_buku_awal || 0);
    wsFa.getCell(r, 14).value = { formula: `IF($A$3>L${r},0,IF($A$3=K${r},(G${r}*E${r})/12*(13-J${r}),MIN(M${r},G${r}*E${r})))` };
    wsFa.getCell(r, 15).value = Number(a.beda_tetap || 0);
    wsFa.getCell(r, 16).value = { formula: `(E${r}-M${r})+N${r}` };
    wsFa.getCell(r, 17).value = { formula: `MAX(0,E${r}-P${r})` };
    for (let c = 1; c <= 17; c++) {
      const cell = wsFa.getCell(r, c);
      cell.font = FONT_DATA; cell.border = BORDER_DATA;
      if ([5, 13, 14, 15, 16, 17].includes(c)) cell.numFmt = ACCT_FMT;
      else if (c === 7) cell.numFmt = PCT_FMT;
    }
  });
  const faEnd = Math.max(faStart, faStart + faAssets.length - 1);
  const faTotRow = faAssets.length ? faEnd + 1 : faStart + 1;
  wsFa.getCell(faTotRow, 3).value = 'TOTAL'; wsFa.getCell(faTotRow, 3).font = FONT_TOTAL;
  [[5, 'E'], [13, 'M'], [14, 'N'], [15, 'O'], [16, 'P'], [17, 'Q']].forEach(([ci, cl]) => {
    const c = wsFa.getCell(faTotRow, ci);
    c.value = faAssets.length ? { formula: `SUM(${cl}${faStart}:${cl}${faEnd})` } : 0;
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.border = BORDER_TOTAL; c.fill = FILL_TOTAL;
  });
  autoFitColumns(wsFa);

  // 4. WP (Dynamic columns for Modes A/B/C + % vertical analysis)
  wsWp.getCell('A1').value = { formula: 'GL!A1' }; wsWp.getCell('A1').font = FONT_TITLE;
  wsWp.getCell('A2').value = 'WORKING PAPER'; wsWp.getCell('A2').font = FONT_TITLE;
  wsWp.getCell('A3').value = { formula: 'GL!A3' }; wsWp.getCell('A3').font = FONT_TOTAL;

  const histYears = wpResult.hist_years || [];
  const wpLinesMap = {};
  (wpResult.lines || []).forEach((l) => { wpLinesMap[l.description] = l; });

  const wpHeaders = ['Description'];
  const valColIndices = [];
  for (const hy of histYears) {
    valColIndices.push(wpHeaders.length + 1);
    wpHeaders.push(String(hy), '%');
  }
  const beforeColIdx = wpHeaders.length + 1;
  valColIndices.push(beforeColIdx);
  wpHeaders.push(`${fiscalYear} (C)`, '%');
  const afterColIdx = wpHeaders.length + 1;
  valColIndices.push(afterColIdx);
  wpHeaders.push(`${fiscalYear} (A)`, '%');
  const noteColIdx = wpHeaders.length + 1;
  const sptColIdx = wpHeaders.length + 2;
  wpHeaders.push('Note', 'Penggolongan SPT');

  const beforeColLet = colLetter(beforeColIdx);
  const afterColLet = colLetter(afterColIdx);
  const sptColLet = colLetter(sptColIdx);
  const totWpCols = wpHeaders.length;

  wpHeaders.forEach((h, i) => { wsWp.getCell(6, i + 1).value = h; });
  styleHeaderRow(wsWp, 6, totWpCols);
  wsWp.views = [{ state: 'frozen', xSplit: 1, ySplit: 6 }];

  let rIdx = 8;
  const rowLookup = {};
  function writePctCells(rn, denomRef, skipHist = false) {
    valColIndices.forEach((vc, idxC) => {
      if (skipHist && idxC < histYears.length) return;
      const vl = colLetter(vc);
      const cell = wsWp.getCell(rn, vc + 1);
      cell.value = { formula: `IFERROR(${vl}${rn}/${vl}$${denomRef},0)` };
      cell.numFmt = PCT_FMT;
    });
  }

  function writeWpLine(desc, sign, spt, denomRef) {
    const rn = rIdx;
    const info = wpLinesMap[desc] || {};
    const hVals = info.hist_values || [];
    wsWp.getCell(rn, 1).value = desc;
    histYears.forEach((_, hI) => {
      const vc = valColIndices[hI];
      wsWp.getCell(rn, vc).value = Number(hVals[hI] || 0);
      wsWp.getCell(rn, vc).numFmt = ACCT_FMT;
    });
    const pfx = sign > 0 ? '' : '-';
    wsWp.getCell(rn, beforeColIdx).value = { formula: `${pfx}SUMIFS(TB!G:G, TB!K:K, WP!A${rn})` };
    wsWp.getCell(rn, beforeColIdx).numFmt = ACCT_FMT;
    wsWp.getCell(rn, afterColIdx).value = { formula: `${pfx}SUMIFS(TB!I:I, TB!K:K, WP!A${rn})` };
    wsWp.getCell(rn, afterColIdx).numFmt = ACCT_FMT;
    writePctCells(rn, denomRef);
    wsWp.getCell(rn, sptColIdx).value = trLabel(info.penggolongan_spt || spt, lang);
    for (let c = 1; c <= totWpCols; c++) {
      wsWp.getCell(rn, c).font = FONT_DATA;
      wsWp.getCell(rn, c).border = BORDER_DATA;
    }
    rowLookup[desc] = rn;
    rIdx++;
    return rn;
  }

  const lang = wpResult?.lang || 'id';
  const allWpLines = [...WP_TEMPLATE_LINES, ...(wpResult?.custom_lines || [])];

  // Assets
  const assetLines = allWpLines.filter((l) => l.section === 'ASSET' || l.section === 'ASSET_FIXED');
  const assetStart = rIdx;
  const assetTotRow = assetStart + assetLines.length;
  assetLines.forEach((l) => writeWpLine(l.desc, l.sign, l.spt, String(assetTotRow)));
  const assetEnd = rIdx - 1;
  wsWp.getCell(assetTotRow, 1).value = lang === 'en' ? 'TOTAL ASSETS' : 'TOTAL ASET'; wsWp.getCell(assetTotRow, 1).font = FONT_TOTAL;
  valColIndices.forEach((vc) => {
    const cl = colLetter(vc);
    const c = wsWp.getCell(assetTotRow, vc);
    c.value = { formula: `SUM(${cl}${assetStart}:${cl}${assetEnd})` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_TOTAL; c.border = BORDER_TOTAL;
  });
  writePctCells(assetTotRow, String(assetTotRow));
  rIdx = assetTotRow + 2;

  // Liab & Equity
  const liabLines = allWpLines.filter((l) => ['LIABILITY', 'EQUITY', 'EQUITY_CURRENT'].includes(l.section));
  const liabStart = rIdx;
  const liabTotRow = liabStart + liabLines.length;
  liabLines.forEach((l) => {
    if (l.section === 'EQUITY_CURRENT') {
      const rn = rIdx;
      const info = wpLinesMap[l.desc] || {};
      wsWp.getCell(rn, 1).value = l.desc;
      histYears.forEach((_, hI) => {
        wsWp.getCell(rn, valColIndices[hI]).value = Number((info.hist_values || [])[hI] || 0);
        wsWp.getCell(rn, valColIndices[hI]).numFmt = ACCT_FMT;
      });
      writePctCells(rn, String(liabTotRow));
      wsWp.getCell(rn, sptColIdx).value = trLabel(info.penggolongan_spt || l.spt, lang);
      for (let c = 1; c <= totWpCols; c++) { wsWp.getCell(rn, c).font = FONT_DATA; wsWp.getCell(rn, c).border = BORDER_DATA; }
      rowLookup[l.desc] = rn;
      rIdx++;
    } else {
      writeWpLine(l.desc, l.sign, l.spt, String(liabTotRow));
    }
  });
  const liabEnd = rIdx - 1;
  wsWp.getCell(liabTotRow, 1).value = lang === 'en' ? 'TOTAL LIABILITIES AND EQUITY' : 'TOTAL LIABILITAS DAN EKUITAS'; wsWp.getCell(liabTotRow, 1).font = FONT_TOTAL;
  valColIndices.forEach((vc) => {
    const cl = colLetter(vc);
    const c = wsWp.getCell(liabTotRow, vc);
    c.value = { formula: `SUM(${cl}${liabStart}:${cl}${liabEnd})` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_TOTAL; c.border = BORDER_TOTAL;
  });
  writePctCells(liabTotRow, String(liabTotRow));
  rIdx = liabTotRow + 1;
  const wpBsDiffRow = rIdx;
  wsWp.getCell(wpBsDiffRow, 1).value = lang === 'en' ? 'Balance Sheet Diff (Assets - Liab & Equity)' : 'Selisih Neraca (Aset - Liabilitas & Ekuitas)'; wsWp.getCell(wpBsDiffRow, 1).font = FONT_TOTAL;
  valColIndices.forEach((vc) => {
    const cl = colLetter(vc);
    wsWp.getCell(wpBsDiffRow, vc).value = { formula: `${cl}${assetTotRow}-${cl}${liabTotRow}` };
    wsWp.getCell(wpBsDiffRow, vc).numFmt = ACCT_FMT;
  });
  rIdx += 2;

  // Revenue & COGS
  const revRow = rIdx;
  allWpLines.filter((l) => l.section === 'REVENUE').forEach((l) => writeWpLine(l.desc, l.sign, l.spt, String(revRow)));
  const cogsStart = rIdx;
  allWpLines.filter((l) => l.section === 'COGS').forEach((l) => writeWpLine(l.desc, l.sign, l.spt, String(revRow)));
  const cogsEnd = rIdx - 1;
  const grossRow = rIdx;
  wsWp.getCell(grossRow, 1).value = lang === 'en' ? 'GROSS PROFIT' : 'LABA KOTOR'; wsWp.getCell(grossRow, 1).font = FONT_TOTAL;
  valColIndices.forEach((vc) => {
    const cl = colLetter(vc);
    const c = wsWp.getCell(grossRow, vc);
    c.value = { formula: `${cl}${revRow}-SUM(${cl}${cogsStart}:${cl}${cogsEnd})` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_TOTAL;
  });
  writePctCells(grossRow, String(revRow));
  rIdx += 2;

  // OPEX
  wsWp.getCell(rIdx++, 1).value = lang === 'en' ? 'OPERATING EXPENSES' : 'BEBAN USAHA';
  const opexStart = rIdx;
  allWpLines.filter((l) => l.section === 'OPEX').forEach((l) => writeWpLine(l.desc, l.sign, l.spt, String(revRow)));
  const opexEnd = rIdx - 1;
  const opexTotRow = rIdx++;
  wsWp.getCell(opexTotRow, 1).value = lang === 'en' ? 'TOTAL OPERATING EXPENSES' : 'TOTAL BEBAN UMUM DAN ADMINISTRASI'; wsWp.getCell(opexTotRow, 1).font = FONT_TOTAL;
  valColIndices.forEach((vc) => {
    const cl = colLetter(vc);
    const c = wsWp.getCell(opexTotRow, vc);
    c.value = { formula: `SUM(${cl}${opexStart}:${cl}${opexEnd})` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_TOTAL;
  });
  writePctCells(opexTotRow, String(revRow));

  const opProfitRow = rIdx;
  wsWp.getCell(opProfitRow, 1).value = lang === 'en' ? 'Operating Profit / (Loss)' : 'Laba / (Rugi) dari operasi'; wsWp.getCell(opProfitRow, 1).font = FONT_TOTAL;
  valColIndices.forEach((vc) => {
    const cl = colLetter(vc);
    wsWp.getCell(opProfitRow, vc).value = { formula: `${cl}${grossRow}-${cl}${opexTotRow}` };
    wsWp.getCell(opProfitRow, vc).numFmt = ACCT_FMT; wsWp.getCell(opProfitRow, vc).font = FONT_TOTAL;
  });
  writePctCells(opProfitRow, String(revRow));
  rIdx += 2;

  // Other & EBT
  const otherStart = rIdx;
  allWpLines.filter((l) => l.section === 'OTHER').forEach((l) => writeWpLine(l.desc, l.sign, l.spt, String(revRow)));
  const otherEnd = rIdx - 1;
  const otherTotRow = rIdx++;
  wsWp.getCell(otherTotRow, 1).value = lang === 'en' ? 'Total Other Income / (Expenses)' : 'Total Penghasilan / (Beban) Lain-Lain'; wsWp.getCell(otherTotRow, 1).font = FONT_TOTAL;
  valColIndices.forEach((vc) => {
    const cl = colLetter(vc);
    const c = wsWp.getCell(otherTotRow, vc);
    c.value = { formula: `SUM(${cl}${otherStart}:${cl}${otherEnd})` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_TOTAL;
  });
  writePctCells(otherTotRow, String(revRow));

  const ebtRow = rIdx;
  wsWp.getCell(ebtRow, 1).value = 'Laba sebelum Pajak Penghasilan'; wsWp.getCell(ebtRow, 1).font = FONT_TOTAL;
  valColIndices.forEach((vc) => {
    const cl = colLetter(vc);
    const c = wsWp.getCell(ebtRow, vc);
    c.value = { formula: `${cl}${opProfitRow}+${cl}${otherTotRow}` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_SECTION;
  });
  writePctCells(ebtRow, String(revRow));
  rIdx += 2;

  // Fiscal Reconciliation
  wsWp.getCell(rIdx++, 1).value = 'KOREKSI FISKAL';
  const korStart = rIdx;
  const bungaRow = rowLookup['Pendapatan Bunga Bank'];
  FISCAL_CORRECTION_LINES.forEach((fc) => {
    wsWp.getCell(rIdx, 1).value = fc.label;
    if (fc.label === 'Final') {
      wsWp.getCell(rIdx, beforeColIdx).value = { formula: `IF(SUMIFS(GL!L:L,GL!$N:$N,WP!$A${rIdx})<>0,SUMIFS(GL!L:L,GL!$N:$N,WP!$A${rIdx}),-${beforeColLet}${bungaRow})` };
      wsWp.getCell(rIdx, afterColIdx).value = { formula: `IF(SUMIFS(GL!M:M,GL!$N:$N,WP!$A${rIdx})<>0,SUMIFS(GL!M:M,GL!$N:$N,WP!$A${rIdx}),-${afterColLet}${bungaRow})` };
    } else {
      wsWp.getCell(rIdx, beforeColIdx).value = { formula: `SUMIFS(GL!L:L,GL!$N:$N,WP!$A${rIdx})` };
      wsWp.getCell(rIdx, afterColIdx).value = { formula: `SUMIFS(GL!M:M,GL!$N:$N,WP!$A${rIdx})` };
    }
    wsWp.getCell(rIdx, beforeColIdx).numFmt = ACCT_FMT;
    wsWp.getCell(rIdx, afterColIdx).numFmt = ACCT_FMT;
    writePctCells(rIdx, String(revRow), true);
    wsWp.getCell(rIdx, noteColIdx).value = fc.type;
    for (let c = 1; c <= totWpCols; c++) { wsWp.getCell(rIdx, c).font = FONT_DATA; wsWp.getCell(rIdx, c).border = BORDER_DATA; }
    rowLookup[`KOR_${fc.label}`] = rIdx;
    rIdx++;
  });
  const korEnd = rIdx - 1;
  const korTotRow = rIdx++;
  wsWp.getCell(korTotRow, 1).value = 'Koreksi Fiskal'; wsWp.getCell(korTotRow, 1).font = FONT_TOTAL;
  [[beforeColIdx, beforeColLet], [afterColIdx, afterColLet]].forEach(([vc, cl]) => {
    const c = wsWp.getCell(korTotRow, vc);
    c.value = { formula: `SUM(${cl}${korStart}:${cl}${korEnd})` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_TOTAL;
  });
  writePctCells(korTotRow, String(revRow), true);

  const netoFiskalRow = rIdx++;
  wsWp.getCell(netoFiskalRow, 1).value = 'Penghasilan Neto Fiskal'; wsWp.getCell(netoFiskalRow, 1).font = FONT_TOTAL;
  [[beforeColIdx, beforeColLet], [afterColIdx, afterColLet]].forEach(([vc, cl]) => {
    const c = wsWp.getCell(netoFiskalRow, vc);
    c.value = { formula: `${cl}${ebtRow}+${cl}${korTotRow}` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT;
  });
  writePctCells(netoFiskalRow, String(revRow), true);

  const pkpRow = rIdx++;
  wsWp.getCell(pkpRow, 1).value = 'Pendapatan Kena Pajak (PKP)'; wsWp.getCell(pkpRow, 1).font = FONT_TOTAL;
  [[beforeColIdx, beforeColLet], [afterColIdx, afterColLet]].forEach(([vc, cl]) => {
    const c = wsWp.getCell(pkpRow, vc);
    c.value = { formula: `IF((${cl}${ebtRow}+${cl}${korTotRow})<=0,0,ROUNDDOWN((${cl}${ebtRow}+${cl}${korTotRow}),-3))` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT;
  });
  writePctCells(pkpRow, String(revRow), true);

  const pphRow = rIdx++;
  wsWp.getCell(pphRow, 1).value = 'PPh Terutang (Pasal 31E & 22%)'; wsWp.getCell(pphRow, 1).font = FONT_TOTAL;
  [[beforeColIdx, beforeColLet], [afterColIdx, afterColLet]].forEach(([vc, cl]) => {
    const c = wsWp.getCell(pphRow, vc);
    c.value = {
      formula: `IF(${cl}${pkpRow}<=0,0,IF((${cl}${revRow}+${cl}${bungaRow})<4800000000,${cl}${pkpRow}*11%,IF((${cl}${revRow}+${cl}${bungaRow})>50000000000,${cl}${pkpRow}*22%,((4800000000/(${cl}${revRow}+${cl}${bungaRow})*${cl}${pkpRow}*11%)+(${cl}${pkpRow}-(4800000000/(${cl}${revRow}+${cl}${bungaRow}))*${cl}${pkpRow})*22%))))`,
    };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_SECTION;
  });
  writePctCells(pphRow, String(revRow), true);
  rIdx++;
  const pph22Row = rIdx++;
  wsWp.getCell(pph22Row, 1).value = '- PPh Pasal 22';
  wsWp.getCell(pph22Row, beforeColIdx).value = Number(pph22); wsWp.getCell(pph22Row, beforeColIdx).numFmt = ACCT_FMT;
  wsWp.getCell(pph22Row, afterColIdx).value = Number(pph22); wsWp.getCell(pph22Row, afterColIdx).numFmt = ACCT_FMT;
  const pph23Row = rIdx++;
  wsWp.getCell(pph23Row, 1).value = '- PPh Pasal 23';
  wsWp.getCell(pph23Row, beforeColIdx).value = Number(pph23); wsWp.getCell(pph23Row, beforeColIdx).numFmt = ACCT_FMT;
  wsWp.getCell(pph23Row, afterColIdx).value = Number(pph23); wsWp.getCell(pph23Row, afterColIdx).numFmt = ACCT_FMT;
  const pph25Row = rIdx++;
  wsWp.getCell(pph25Row, 1).value = '- PPh Pasal 25';
  wsWp.getCell(pph25Row, beforeColIdx).value = Number(pph25); wsWp.getCell(pph25Row, beforeColIdx).numFmt = ACCT_FMT;
  wsWp.getCell(pph25Row, afterColIdx).value = Number(pph25); wsWp.getCell(pph25Row, afterColIdx).numFmt = ACCT_FMT;

  const lbRow = rowLookup['Laba Berjalan'];
  wsWp.getCell(lbRow, beforeColIdx).value = { formula: `${beforeColLet}${ebtRow}` }; wsWp.getCell(lbRow, beforeColIdx).numFmt = ACCT_FMT;
  wsWp.getCell(lbRow, afterColIdx).value = { formula: `${afterColLet}${ebtRow}` }; wsWp.getCell(lbRow, afterColIdx).numFmt = ACCT_FMT;
  autoFitColumns(wsWp);

  // 6. BS
  const customLines = wpResult?.custom_lines || [];
  const bsLeftCurCaps = [...BS_LEFT_CURRENT, ...customLines.filter((l) => l.section === 'ASSET').map((l) => l.spt)];
  const bsLeftFixCaps = [...BS_LEFT_FIXED, ...customLines.filter((l) => l.section === 'ASSET_FIXED').map((l) => l.spt)];
  const bsRightLiabCaps = [...BS_RIGHT_LIAB, ...customLines.filter((l) => l.section === 'LIABILITY').map((l) => l.spt)];
  const bsRightEqCaps = [...BS_RIGHT_EQUITY, ...customLines.filter((l) => l.section === 'EQUITY').map((l) => l.spt)];

  wsBs.getCell('A1').value = { formula: 'GL!A1' }; wsBs.getCell('A1').font = FONT_TITLE;
  wsBs.getCell('A2').value = lang === 'en' ? 'STATEMENT OF FINANCIAL POSITION (BALANCE SHEET)' : 'LAPORAN POSISI KEUANGAN'; wsBs.getCell('A2').font = FONT_TITLE;
  wsBs.getCell('A3').value = lang === 'en' ? `As of December 31, ${fiscalYear}` : `Per 31 Desember ${fiscalYear}`; wsBs.getCell('A3').font = FONT_TOTAL;
  wsBs.getCell(6, 1).value = lang === 'en' ? 'ASSETS' : 'AKTIVA'; wsBs.getCell(6, 4).value = lang === 'en' ? 'LIABILITIES AND EQUITY' : 'KEWAJIBAN DAN EKUITAS';
  styleHeaderRow(wsBs, 6, 6);
  wsBs.views = [{ state: 'frozen', ySplit: 6 }];

  wsBs.getCell(8, 1).value = lang === 'en' ? 'CURRENT ASSETS :' : 'AKTIVA LANCAR :'; wsBs.getCell(8, 1).font = FONT_TOTAL;
  wsBs.getCell(8, 4).value = lang === 'en' ? 'LIABILITIES :' : 'KEWAJIBAN :'; wsBs.getCell(8, 4).font = FONT_TOTAL;

  let lRow = 9;
  bsLeftCurCaps.forEach((cap) => {
    wsBs.getCell(lRow, 2).value = trLabel(cap, lang);
    wsBs.getCell(lRow, 3).value = { formula: `SUMIFS(WP!$${afterColLet}:$${afterColLet},WP!$${sptColLet}:$${sptColLet},BS!B${lRow})` };
    wsBs.getCell(lRow, 3).numFmt = ACCT_FMT;
    lRow++;
  });
  const bsLancarTot = Math.max(lRow, 9 + bsRightLiabCaps.length);
  wsBs.getCell(bsLancarTot, 2).value = lang === 'en' ? 'Total Current Assets' : 'Jumlah Aktiva Lancar'; wsBs.getCell(bsLancarTot, 2).font = FONT_TOTAL;
  wsBs.getCell(bsLancarTot, 3).value = { formula: `SUM(C9:C${lRow - 1})` };
  wsBs.getCell(bsLancarTot, 3).font = FONT_TOTAL; wsBs.getCell(bsLancarTot, 3).numFmt = ACCT_FMT; wsBs.getCell(bsLancarTot, 3).border = BORDER_TOTAL;

  let rRow = 9;
  bsRightLiabCaps.forEach((cap) => {
    wsBs.getCell(rRow, 5).value = trLabel(cap, lang);
    wsBs.getCell(rRow, 6).value = { formula: `SUMIFS(WP!$${afterColLet}:$${afterColLet},WP!$${sptColLet}:$${sptColLet},BS!E${rRow})` };
    wsBs.getCell(rRow, 6).numFmt = ACCT_FMT;
    rRow++;
  });
  const bsLiabTot = bsLancarTot;
  wsBs.getCell(bsLiabTot, 5).value = lang === 'en' ? 'Total Liabilities' : 'Jumlah Kewajiban'; wsBs.getCell(bsLiabTot, 5).font = FONT_TOTAL;
  wsBs.getCell(bsLiabTot, 6).value = { formula: `SUM(F9:F${rRow - 1})` };
  wsBs.getCell(bsLiabTot, 6).font = FONT_TOTAL; wsBs.getCell(bsLiabTot, 6).numFmt = ACCT_FMT; wsBs.getCell(bsLiabTot, 6).border = BORDER_TOTAL;

  const sec2 = bsLancarTot + 2;
  wsBs.getCell(sec2, 1).value = lang === 'en' ? 'FIXED ASSETS :' : 'AKTIVA TETAP :'; wsBs.getCell(sec2, 1).font = FONT_TOTAL;
  wsBs.getCell(sec2, 4).value = lang === 'en' ? 'EQUITY :' : 'EKUITAS :'; wsBs.getCell(sec2, 4).font = FONT_TOTAL;
  let l2Row = sec2 + 1; const l2Start = l2Row;
  bsLeftFixCaps.forEach((cap) => {
    wsBs.getCell(l2Row, 2).value = trLabel(cap, lang);
    wsBs.getCell(l2Row, 3).value = { formula: `SUMIFS(WP!$${afterColLet}:$${afterColLet},WP!$${sptColLet}:$${sptColLet},BS!B${l2Row})` };
    wsBs.getCell(l2Row, 3).numFmt = ACCT_FMT;
    l2Row++;
  });
  let r2Row = sec2 + 1; const r2Start = r2Row;
  bsRightEqCaps.forEach((cap) => {
    wsBs.getCell(r2Row, 5).value = trLabel(cap, lang);
    wsBs.getCell(r2Row, 6).value = { formula: `SUMIFS(WP!$${afterColLet}:$${afterColLet},WP!$${sptColLet}:$${sptColLet},BS!E${r2Row})` };
    wsBs.getCell(r2Row, 6).numFmt = ACCT_FMT;
    r2Row++;
  });
  const sec2Tot = Math.max(l2Row, r2Row) + 1;
  wsBs.getCell(sec2Tot, 2).value = lang === 'en' ? 'Total Fixed Assets' : 'Jumlah Aktiva Tetap'; wsBs.getCell(sec2Tot, 2).font = FONT_TOTAL;
  wsBs.getCell(sec2Tot, 3).value = { formula: `SUM(C${l2Start}:C${l2Row - 1})` };
  wsBs.getCell(sec2Tot, 3).font = FONT_TOTAL; wsBs.getCell(sec2Tot, 3).numFmt = ACCT_FMT; wsBs.getCell(sec2Tot, 3).border = BORDER_TOTAL;

  wsBs.getCell(sec2Tot, 5).value = lang === 'en' ? 'Total Equity' : 'Jumlah Ekuitas'; wsBs.getCell(sec2Tot, 5).font = FONT_TOTAL;
  wsBs.getCell(sec2Tot, 6).value = { formula: `SUM(F${r2Start}:F${r2Row - 1})` };
  wsBs.getCell(sec2Tot, 6).font = FONT_TOTAL; wsBs.getCell(sec2Tot, 6).numFmt = ACCT_FMT; wsBs.getCell(sec2Tot, 6).border = BORDER_TOTAL;

  const bsGrand = sec2Tot + 2;
  wsBs.getCell(bsGrand, 1).value = lang === 'en' ? 'TOTAL ASSETS' : 'JUMLAH AKTIVA'; wsBs.getCell(bsGrand, 1).font = FONT_TOTAL;
  wsBs.getCell(bsGrand, 3).value = { formula: `C${bsLancarTot}+C${sec2Tot}` };
  wsBs.getCell(bsGrand, 3).font = FONT_TOTAL; wsBs.getCell(bsGrand, 3).numFmt = ACCT_FMT; wsBs.getCell(bsGrand, 3).fill = FILL_TOTAL; wsBs.getCell(bsGrand, 3).border = BORDER_TOTAL;
  wsBs.getCell(bsGrand, 4).value = lang === 'en' ? 'TOTAL LIABILITIES AND EQUITY' : 'JUMLAH KEWAJIBAN DAN EKUITAS'; wsBs.getCell(bsGrand, 4).font = FONT_TOTAL;
  wsBs.getCell(bsGrand, 6).value = { formula: `F${bsLiabTot}+F${sec2Tot}` };
  wsBs.getCell(bsGrand, 6).font = FONT_TOTAL; wsBs.getCell(bsGrand, 6).numFmt = ACCT_FMT; wsBs.getCell(bsGrand, 6).fill = FILL_TOTAL; wsBs.getCell(bsGrand, 6).border = BORDER_TOTAL;
  const bsCheck = bsGrand + 2;
  wsBs.getCell(bsCheck, 1).value = lang === 'en' ? 'Balance Check (Assets - Liab & Equity)' : 'Selisih Neraca (Aktiva - Pasiva)'; wsBs.getCell(bsCheck, 1).font = FONT_TOTAL;
  wsBs.getCell(bsCheck, 3).value = { formula: `C${bsGrand}-F${bsGrand}` }; wsBs.getCell(bsCheck, 3).numFmt = ACCT_FMT;
  autoFitColumns(wsBs);

  // 7. PL
  const plOpexCaps = [...PL_OPEX_CAPTIONS, ...customLines.filter((l) => l.section === 'OPEX').map((l) => l.spt)];
  const plOtherCaps = [...PL_OTHER_CAPTIONS, ...customLines.filter((l) => l.section === 'OTHER').map((l) => l.spt)];

  wsPl.getCell('A1').value = { formula: 'BS!A1' }; wsPl.getCell('A1').font = FONT_TITLE;
  wsPl.getCell('A2').value = lang === 'en' ? 'STATEMENT OF PROFIT OR LOSS' : 'LAPORAN LABA RUGI'; wsPl.getCell('A2').font = FONT_TITLE;
  wsPl.getCell('A3').value = lang === 'en' ? `For the year ended December 31, ${fiscalYear}` : `Untuk periode yang berakhir pada 31 Desember ${fiscalYear}`; wsPl.getCell('A3').font = FONT_TOTAL;
  (lang === 'en'
    ? ['DESCRIPTION', 'COMMERCIAL', 'FISCAL CORR. (PERMANENT)', 'FISCAL CORR. (TEMPORARY)', 'FISCAL']
    : ['KETERANGAN', 'KOMERSIAL', 'KOREKSI FISKAL (BEDA TETAP)', 'KOREKSI FISKAL (BEDA WAKTU)', 'FISKAL']
  ).forEach((h, i) => { wsPl.getCell(6, i + 1).value = h; });
  styleHeaderRow(wsPl, 6, 5);
  wsPl.views = [{ state: 'frozen', ySplit: 6 }];

  wsPl.getCell(9, 1).value = trLabel('Penjualan', lang); wsPl.getCell(9, 1).font = FONT_TOTAL;
  wsPl.getCell(9, 2).value = { formula: `SUMIFS(WP!$${afterColLet}:$${afterColLet},WP!$${sptColLet}:$${sptColLet},PL!A9)` }; wsPl.getCell(9, 2).numFmt = ACCT_FMT;
  wsPl.getCell(9, 3).value = 0; wsPl.getCell(9, 3).numFmt = ACCT_FMT;
  wsPl.getCell(9, 4).value = 0; wsPl.getCell(9, 4).numFmt = ACCT_FMT;
  wsPl.getCell(9, 5).value = { formula: 'B9+C9+D9' }; wsPl.getCell(9, 5).numFmt = ACCT_FMT;

  wsPl.getCell(11, 1).value = trLabel('Harga Pokok Penjualan', lang); wsPl.getCell(11, 1).font = FONT_TOTAL;
  wsPl.getCell(11, 2).value = { formula: `SUMIFS(WP!$${afterColLet}:$${afterColLet},WP!$${sptColLet}:$${sptColLet},PL!A11)` }; wsPl.getCell(11, 2).numFmt = ACCT_FMT;
  wsPl.getCell(11, 3).value = 0; wsPl.getCell(11, 3).numFmt = ACCT_FMT;
  wsPl.getCell(11, 4).value = 0; wsPl.getCell(11, 4).numFmt = ACCT_FMT;
  wsPl.getCell(11, 5).value = { formula: 'B11-C11-D11' }; wsPl.getCell(11, 5).numFmt = ACCT_FMT;

  wsPl.getCell(13, 1).value = lang === 'en' ? 'GROSS PROFIT' : 'LABA KOTOR'; wsPl.getCell(13, 2).value = { formula: 'B9-B11' }; wsPl.getCell(13, 5).value = { formula: 'E9-E11' };
  [1, 2, 5].forEach((c) => { wsPl.getCell(13, c).font = FONT_TOTAL; wsPl.getCell(13, c).fill = FILL_TOTAL; if (c > 1) wsPl.getCell(13, c).numFmt = ACCT_FMT; });

  wsPl.getCell(15, 1).value = lang === 'en' ? 'OPERATING EXPENSES' : 'BEBAN OPERASIONAL'; wsPl.getCell(15, 1).font = FONT_SECTION;
  let plR = 16; const opexPlStart = plR;
  plOpexCaps.forEach((cap) => {
    wsPl.getCell(plR, 1).value = trLabel(cap, lang);
    wsPl.getCell(plR, 2).value = { formula: `SUMIFS(WP!$${afterColLet}:$${afterColLet},WP!$${sptColLet}:$${sptColLet},PL!A${plR})` };
    if (cap === 'Beban Penyusutan Aset Tetap') {
      wsPl.getCell(plR, 3).value = 0;
      wsPl.getCell(plR, 4).value = { formula: `-WP!${afterColLet}${rowLookup.KOR_Penyusutan}` };
    } else if (cap === 'Beban Umum dan Administrasi Lain') {
      const expr = FISCAL_CORRECTION_LINES.filter((f) => f.type === 'Beda Tetap' && f.label !== 'Final').map((f) => `WP!${afterColLet}${rowLookup[`KOR_${f.label}`]}`).join('+');
      wsPl.getCell(plR, 3).value = expr ? { formula: `-(${expr})` } : 0;
      wsPl.getCell(plR, 4).value = 0;
    } else {
      wsPl.getCell(plR, 3).value = 0; wsPl.getCell(plR, 4).value = 0;
    }
    wsPl.getCell(plR, 5).value = { formula: `B${plR}-C${plR}-D${plR}` };
    for (let c = 2; c <= 5; c++) wsPl.getCell(plR, c).numFmt = ACCT_FMT;
    plR++;
  });
  const opexPlEnd = plR - 1;
  const plOpexTot = plR;
  wsPl.getCell(plOpexTot, 1).value = lang === 'en' ? 'TOTAL OPERATING EXPENSES' : 'JUMLAH BEBAN OPERASIONAL'; wsPl.getCell(plOpexTot, 1).font = FONT_TOTAL;
  [[2, 'B'], [3, 'C'], [4, 'D'], [5, 'E']].forEach(([ci, cl]) => {
    const c = wsPl.getCell(plOpexTot, ci);
    c.value = { formula: `SUM(${cl}${opexPlStart}:${cl}${opexPlEnd})` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_TOTAL;
  });
  plR += 2;
  const plOpProfit = plR;
  wsPl.getCell(plOpProfit, 1).value = lang === 'en' ? 'OPERATING PROFIT / (LOSS)' : 'LABA (RUGI) OPERASI'; wsPl.getCell(plOpProfit, 1).font = FONT_TOTAL;
  wsPl.getCell(plOpProfit, 2).value = { formula: `B13-B${plOpexTot}` }; wsPl.getCell(plOpProfit, 2).numFmt = ACCT_FMT;
  wsPl.getCell(plOpProfit, 5).value = { formula: `E13-E${plOpexTot}` }; wsPl.getCell(plOpProfit, 5).numFmt = ACCT_FMT;
  plR += 2;
  wsPl.getCell(plR++, 1).value = lang === 'en' ? 'OTHER INCOME / (EXPENSES) :' : 'PENDAPATAN (BEBAN) DILUAR USAHA :';
  const otherPlStart = plR;
  plOtherCaps.forEach((cap) => {
    wsPl.getCell(plR, 1).value = trLabel(cap, lang);
    wsPl.getCell(plR, 2).value = { formula: `SUMIFS(WP!$${afterColLet}:$${afterColLet},WP!$${sptColLet}:$${sptColLet},PL!A${plR})` };
    wsPl.getCell(plR, 3).value = cap === 'Pendapatan Bunga Bank' ? { formula: `WP!${afterColLet}${rowLookup.KOR_Final}` } : 0;
    wsPl.getCell(plR, 4).value = 0;
    wsPl.getCell(plR, 5).value = { formula: `B${plR}+C${plR}+D${plR}` };
    for (let c = 2; c <= 5; c++) wsPl.getCell(plR, c).numFmt = ACCT_FMT;
    plR++;
  });
  const otherPlEnd = plR - 1;
  const plOtherTot = plR;
  wsPl.getCell(plOtherTot, 1).value = lang === 'en' ? 'TOTAL OTHER INCOME / (EXPENSES)' : 'JUMLAH PENDAPATAN (BEBAN) DILUAR USAHA'; wsPl.getCell(plOtherTot, 1).font = FONT_TOTAL;
  [[2, 'B'], [3, 'C'], [4, 'D'], [5, 'E']].forEach(([ci, cl]) => {
    const c = wsPl.getCell(plOtherTot, ci);
    c.value = { formula: `SUM(${cl}${otherPlStart}:${cl}${otherPlEnd})` };
    c.font = FONT_TOTAL; c.numFmt = ACCT_FMT; c.fill = FILL_TOTAL;
  });
  plR += 2;
  const plEbt = plR;
  wsPl.getCell(plEbt, 1).value = lang === 'en' ? 'NET PROFIT / (LOSS) BEFORE INCOME TAX' : 'LABA (RUGI) BERSIH SEBELUM PAJAK PENGHASILAN';
  wsPl.getCell(plEbt, 2).value = { formula: `B${plOpProfit}+B${plOtherTot}` };
  wsPl.getCell(plEbt, 5).value = { formula: `E${plOpProfit}+E${plOtherTot}` };
  [1, 2, 5].forEach((c) => { wsPl.getCell(plEbt, c).font = FONT_TOTAL; wsPl.getCell(plEbt, c).fill = FILL_SECTION; if (c > 1) wsPl.getCell(plEbt, c).numFmt = ACCT_FMT; });
  plR += 2;
  wsPl.getCell(plR, 1).value = lang === 'en' ? 'Income Tax Payable' : 'PPh Terutang'; wsPl.getCell(plR, 5).value = { formula: `WP!${afterColLet}${pphRow}` }; wsPl.getCell(plR++, 5).numFmt = ACCT_FMT;
  wsPl.getCell(plR, 1).value = lang === 'en' ? 'Tax Credit - Art. 22' : 'Kredit Pajak - PPh Pasal 22'; wsPl.getCell(plR, 5).value = { formula: `-WP!${afterColLet}${pph22Row}` }; wsPl.getCell(plR++, 5).numFmt = ACCT_FMT;
  wsPl.getCell(plR, 1).value = lang === 'en' ? 'Tax Credit - Art. 23' : 'Kredit Pajak - PPh Pasal 23'; wsPl.getCell(plR, 5).value = { formula: `-WP!${afterColLet}${pph23Row}` }; wsPl.getCell(plR++, 5).numFmt = ACCT_FMT;
  wsPl.getCell(plR, 1).value = lang === 'en' ? 'Tax Credit - Art. 25' : 'Kredit Pajak - PPh Pasal 25'; wsPl.getCell(plR, 5).value = { formula: `-WP!${afterColLet}${pph25Row}` }; wsPl.getCell(plR++, 5).numFmt = ACCT_FMT;
  wsPl.getCell(plR, 1).value = lang === 'en' ? 'Income Tax Underpayment / (Overpayment)' : 'PPh Kurang Bayar / (Lebih Bayar)'; wsPl.getCell(plR, 5).value = { formula: `SUM(E${plR - 4}:E${plR - 1})` }; wsPl.getCell(plR, 5).numFmt = ACCT_FMT;
  plR += 2;
  const plTie = plR;
  wsPl.getCell(plTie, 1).value = 'Tie-Out Check (PL Fiskal - WP Neto Fiskal)'; wsPl.getCell(plTie, 1).font = FONT_TOTAL;
  wsPl.getCell(plTie, 5).value = { formula: `E${plEbt}-WP!${afterColLet}${netoFiskalRow}` }; wsPl.getCell(plTie, 5).numFmt = ACCT_FMT;
  autoFitColumns(wsPl);

  // 1. STATUS
  wsStatus.getCell('A1').value = company; wsStatus.getCell('A1').font = FONT_TITLE;
  wsStatus.getCell('A2').value = `SPT 1771 Pipeline Status & Reconciliation Checks (Tahun Pajak ${fiscalYear})`; wsStatus.getCell('A2').font = FONT_TITLE;
  wsStatus.getCell('A3').value = `Generated: ${nowStr}`;
  ['Process / Check', 'Status', 'Timestamp', 'Row Count', 'Variance / Value'].forEach((h, i) => { wsStatus.getCell(5, i + 1).value = h; });
  styleHeaderRow(wsStatus, 5, 5);
  wsStatus.views = [{ state: 'frozen', ySplit: 5 }];

  const checks = [
    ['1. GL Balance Check (Debet - Kredit)', { formula: 'GL!J5' }, glRows.length],
    ['2. FA Depreciation Sync (FA vs GL Auto-FA)', faAssets.length ? { formula: `FA!N${faTotRow}-SUMIFS(GL!H:H,GL!F:F,"Auto-FA")` } : 0, faAssets.length],
    ['3. TB Opening Balance Check (Sum Saldo Awal)', { formula: `TB!D${tbTotRow}` }, tbRows.length],
    ['4. TB Mutation Check (Debit - Kredit)', { formula: `TB!E${tbTotRow}-TB!F${tbTotRow}` }, tbRows.length],
    ['5. TB Ending Balance Check (After AJE)', { formula: `TB!I${tbTotRow}` }, tbRows.length],
    ['6. WP Balance Sheet Check (Aset - Pasiva)', { formula: `WP!${afterColLet}${wpBsDiffRow}` }, WP_TEMPLATE_LINES.length],
    ['7. BS Aktiva vs Pasiva Check', { formula: `BS!C${bsCheck}` }, BS_LEFT_CURRENT.length + BS_LEFT_FIXED.length],
    ['8. PL Commercial vs Fiscal Tie-Out', { formula: `PL!E${plTie}` }, PL_OPEX_CAPTIONS.length + PL_OTHER_CAPTIONS.length],
  ];
  checks.forEach(([lbl, val, cnt], idx) => {
    const r = 6 + idx;
    wsStatus.getCell(r, 1).value = lbl; wsStatus.getCell(r, 1).font = FONT_TOTAL;
    const st = wsStatus.getCell(r, 2);
    st.value = { formula: `IF(ABS(E${r})<1,"OK","WARNING")` };
    st.font = FONT_TOTAL; st.alignment = { horizontal: 'center' }; st.fill = FILL_OK;
    wsStatus.getCell(r, 3).value = nowStr;
    wsStatus.getCell(r, 4).value = cnt; wsStatus.getCell(r, 4).numFmt = '#,##0';
    wsStatus.getCell(r, 5).value = val; wsStatus.getCell(r, 5).numFmt = ACCT_FMT;
    for (let c = 1; c <= 5; c++) wsStatus.getCell(r, c).border = BORDER_DATA;
  });
  autoFitColumns(wsStatus);

  const safeName = company.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'SPT_1771';
  await downloadWorkbook(wb, `WP_SPT_1771_${fiscalYear}_${safeName}.xlsx`);
}
