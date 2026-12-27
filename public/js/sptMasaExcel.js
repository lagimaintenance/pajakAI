// Client-side 3-Sheet Formula-Linked ExcelJS Exporter for Rekap SPT Masa (PPN, PPh Unifikasi, PPh 21)
import {
  ACCT_FMT, BORDER_DATA, BORDER_HEADER, BORDER_TOTAL, FILL_HEADER, FILL_SECTION, FILL_TOTAL,
  FONT_DATA, FONT_HEADER, FONT_SECTION, FONT_TITLE, FONT_TOTAL,
  autoFitColumns, colLetter, downloadWorkbook,
} from './excelStyles.js';

const MONTHS = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];

function styleRangeHdr(ws, r1, r2, c1, c2) {
  for (let r = r1; r <= r2; r++) {
    ws.getRow(r).height = 24;
    for (let c = c1; c <= c2; c++) {
      const cell = ws.getCell(r, c);
      cell.font = FONT_HEADER; cell.fill = FILL_HEADER; cell.border = BORDER_HEADER;
      cell.alignment = { horizontal: 'center', vertical: 'center', wrapText: true };
    }
  }
}

function sumEveryN(rn, startCol, count, step) {
  const refs = [];
  for (let i = 0; i < count; i++) refs.push(`${colLetter(startCol + i * step)}${rn}`);
  return { formula: `SUM(${refs.join(',')})` };
}

function buildCoretaxPpn(ws, namaWp, tahun, months) {
  ws.getCell('A1').value = 'REKAP PPN'; ws.getCell('A1').font = FONT_TITLE;
  ws.getCell('A2').value = namaWp; ws.getCell('A2').font = FONT_TITLE;
  ws.getCell('A3').value = `TAHUN PAJAK ${tahun}`; ws.getCell('A3').font = FONT_TOTAL;

  ws.getCell(5, 1).value = 'Kode'; ws.getCell(5, 2).value = 'Uraian';
  ws.mergeCells('A5:A6'); ws.mergeCells('B5:B6');
  for (let m = 1; m <= 12; m++) {
    const cd = 3 + (m - 1) * 2;
    const st = months[m]?.meta?.status_code || 'P0';
    ws.getCell(5, cd).value = `${MONTHS[m - 1]} ${tahun} - ${st}`;
    ws.mergeCells(5, cd, 5, cd + 1);
    ws.getCell(6, cd).value = 'DPP'; ws.getCell(6, cd + 1).value = 'PPN';
  }
  ws.getCell(5, 27).value = 'TOTAL'; ws.mergeCells('AA5:AB5');
  ws.getCell(6, 27).value = 'DPP'; ws.getCell(6, 28).value = 'PPN';
  styleRangeHdr(ws, 5, 6, 1, 28);
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 6 }];

  const spec = [
    ['SEC', 'I. PENYERAHAN BARANG DAN JASA'],
    ['I.A.1', 'Ekspor BKP/BKP Tidak Berwujud/JKP'],
    ['I.A.2', 'Dipungut sendiri DPP Nilai Lain/Besaran Tertentu (Kode 04 & 05)'],
    ['I.A.3', 'Turis sesuai Pasal 16E UU PPN (Kode 06)'],
    ['I.A.4', 'Dipungut sendiri lainnya (Kode 01, 09, 10)'],
    ['I.A.5', 'Dipungut sendiri digunggung'],
    ['I.A.6', 'Pemungut PPN (Kode 02 & 03)'],
    ['I.A.7', 'Fasilitas Tidak Dipungut (Kode 07)'],
    ['I.A.8', 'Fasilitas Dibebaskan (Kode 08)'],
    ['I.A.9', 'Fasilitas Digunggung'],
    ['SUM_IA', 'Jumlah I.A (I.A.1 s.d I.A.9)'],
    ['I.B', 'Penyerahan yang tidak terutang PPN'],
    ['SUM_IC', 'Jumlah seluruh penyerahan (I.A + I.B)'],
    ['SEC', 'II. PEROLEHAN BARANG DAN JASA'],
    ['II.A', 'Impor / Luar Daerah Pabean (PM dapat dikreditkan)'],
    ['II.B', 'Dalam negeri DPP Nilai Lain (Kode 04 & 05)'],
    ['II.C', 'Dalam negeri lainnya (Kode 01, 09, 10)'],
    ['II.D', 'Sebagai Pemungut PPN (Kode 02 & 03)'],
    ['II.E', 'Kompensasi kelebihan Pajak Masukan'],
    ['II.F', 'Penghitungan kembali Pajak Masukan'],
    ['SUM_IIG', 'Jumlah PM dapat diperhitungkan (II.A s.d II.F)'],
    ['II.H', 'PM tidak dikreditkan / mendapat fasilitas'],
    ['II.I', 'Digunggung & tidak terutang PPN'],
    ['SUM_IIJ', 'Jumlah perolehan (II.A s.d II.D + II.H + II.I)'],
    ['SEC', 'III. PENGHITUNGAN PPN KURANG BAYAR / LEBIH BAYAR'],
    ['III.A', 'Pajak Keluaran dipungut sendiri (I.A.2 s.d I.A.5)'],
    ['III.B', 'PPN disetor dimuka dalam Masa Pajak yang sama'],
    ['III.C', 'PM dapat diperhitungkan (II.G)'],
    ['III.D', 'Kelebihan pemungutan PPN oleh Pemungut PPN'],
    ['III.E', 'PPN Kurang atau (Lebih) Bayar (III.A - III.B - III.C - III.D)'],
    ['III.F', 'PPN KB/(LB) pada SPT yang dibetulkan sebelumnya'],
    ['III.G', 'PPN KB/(LB) karena pembetulan (III.E - III.F)'],
    ['III.H_1', 'Diminta untuk: 1. Dikompensasikan'],
    ['III.H_2', 'Diminta untuk: 2. Pengembalian pendahuluan'],
    ['III.H_3', 'Diminta untuk: 3. Pemeriksaan'],
    ['SEC', 'SANITY CHECK (PPN 11%)'],
    ['SC_SPT', 'PPN SPT (I.A.2 + I.A.4 PPN)'],
    ['SC_11', 'PPN 11% ((I.A.2 + I.A.4 DPP) * 11%)'],
    ['SC_DIFF', 'Selisih (PPN SPT - PPN 11%)'],
  ];
  const rmap = {}; let tr = 7;
  spec.forEach(([c]) => { if (c !== 'SEC') rmap[c] = tr; tr++; });

  let r = 7;
  for (const [code, label] of spec) {
    if (code === 'SEC') {
      ws.getCell(r, 1).value = label; ws.getCell(r, 1).font = FONT_SECTION;
      for (let c = 1; c <= 28; c++) { ws.getCell(r, c).fill = FILL_SECTION; ws.getCell(r, c).border = BORDER_DATA; }
      r++; continue;
    }
    const isTot = code.startsWith('SUM_') || ['III.A', 'III.C', 'III.E', 'III.G', 'SC_DIFF'].includes(code);
    ws.getCell(r, 1).value = code.startsWith('SUM_') || code.startsWith('SC_') ? '' : code;
    ws.getCell(r, 2).value = label;
    for (let m = 1; m <= 12; m++) {
      const cd = 3 + (m - 1) * 2; const cp = cd + 1;
      const dl = colLetter(cd); const pl = colLetter(cp);
      const d = months[m]?.data || {};
      if (['I.A.1', 'I.A.2', 'I.A.3', 'I.A.4', 'I.A.5', 'I.A.6', 'I.A.7', 'I.A.8', 'I.A.9', 'I.B', 'II.A', 'II.B', 'II.C', 'II.D', 'II.E', 'II.F', 'II.H', 'II.I'].includes(code)) {
        ws.getCell(r, cd).value = Number((d[code] || {}).dpp || 0);
        ws.getCell(r, cp).value = Number((d[code] || {}).ppn || 0);
      } else if (code === 'SUM_IA') {
        ws.getCell(r, cd).value = { formula: `SUM(${dl}${rmap['I.A.1']}:${dl}${rmap['I.A.9']})` };
        ws.getCell(r, cp).value = { formula: `SUM(${pl}${rmap['I.A.1']}:${pl}${rmap['I.A.9']})` };
      } else if (code === 'SUM_IC') {
        ws.getCell(r, cd).value = { formula: `${dl}${rmap.SUM_IA}+${dl}${rmap['I.B']}` };
        ws.getCell(r, cp).value = { formula: `${pl}${rmap.SUM_IA}+${pl}${rmap['I.B']}` };
      } else if (code === 'SUM_IIG') {
        ws.getCell(r, cd).value = { formula: `SUM(${dl}${rmap['II.A']}:${dl}${rmap['II.D']})` };
        ws.getCell(r, cp).value = { formula: `SUM(${pl}${rmap['II.A']}:${pl}${rmap['II.F']})` };
      } else if (code === 'SUM_IIJ') {
        ws.getCell(r, cd).value = { formula: `SUM(${dl}${rmap['II.A']}:${dl}${rmap['II.D']})+SUM(${dl}${rmap['II.H']}:${dl}${rmap['II.I']})` };
        ws.getCell(r, cp).value = { formula: `SUM(${pl}${rmap['II.A']}:${pl}${rmap['II.D']})+SUM(${pl}${rmap['II.H']}:${pl}${rmap['II.I']})` };
      } else if (code === 'III.A') ws.getCell(r, cp).value = { formula: `SUM(${pl}${rmap['I.A.2']}:${pl}${rmap['I.A.5']})` };
      else if (['III.B', 'III.D', 'III.F'].includes(code)) ws.getCell(r, cp).value = Number(d[code] || 0);
      else if (code === 'III.C') ws.getCell(r, cp).value = { formula: `${pl}${rmap.SUM_IIG}` };
      else if (code === 'III.E') ws.getCell(r, cp).value = { formula: `${pl}${rmap['III.A']}-${pl}${rmap['III.B']}-${pl}${rmap['III.C']}-${pl}${rmap['III.D']}` };
      else if (code === 'III.G') ws.getCell(r, cp).value = { formula: `${pl}${rmap['III.E']}-${pl}${rmap['III.F']}` };
      else if (code.startsWith('III.H_')) ws.getCell(r, cp).value = String(d[code] || '');
      else if (code === 'SC_SPT') ws.getCell(r, cp).value = { formula: `${pl}${rmap['I.A.2']}+${pl}${rmap['I.A.4']}` };
      else if (code === 'SC_11') ws.getCell(r, cp).value = { formula: `(${dl}${rmap['I.A.2']}+${dl}${rmap['I.A.4']})*11%` };
      else if (code === 'SC_DIFF') ws.getCell(r, cp).value = { formula: `${pl}${rmap.SC_SPT}-${pl}${rmap.SC_11}` };
    }
    if (!code.startsWith('III.H_')) {
      ws.getCell(r, 27).value = sumEveryN(r, 3, 12, 2);
      ws.getCell(r, 28).value = sumEveryN(r, 4, 12, 2);
    }
    for (let c = 1; c <= 28; c++) {
      const cell = ws.getCell(r, c);
      cell.font = isTot ? FONT_TOTAL : FONT_DATA;
      cell.border = isTot ? BORDER_TOTAL : BORDER_DATA;
      if (isTot) cell.fill = FILL_TOTAL;
      if (c >= 3 && !code.startsWith('III.H_')) cell.numFmt = ACCT_FMT;
    }
    r++;
  }
  autoFitColumns(ws);
}

function buildCoretaxUnifikasi(ws, namaWp, tahun, months) {
  ws.getCell('A1').value = 'REKAP PPh UNIFIKASI (CORETAX)'; ws.getCell('A1').font = FONT_TITLE;
  ws.getCell('A2').value = namaWp; ws.getCell('A2').font = FONT_TITLE;
  ws.getCell('A3').value = `TAHUN PAJAK ${tahun}`; ws.getCell('A3').font = FONT_TOTAL;

  ws.getCell(5, 1).value = 'No'; ws.getCell(5, 2).value = 'Detil / Pasal';
  ws.mergeCells('A5:A6'); ws.mergeCells('B5:B6');
  const subs = ['PPh Setor Sendiri', 'Pemotongan / Pemungutan PPh', 'PPh DTP', 'Jumlah PPh Harus Disetor', 'PPh Disetor SPT Dibetulkan', 'Kurang/(Lebih) Setor Pembetulan'];
  for (let m = 1; m <= 13; m++) {
    const sc = 3 + (m - 1) * 6;
    const title = m <= 12 ? `${MONTHS[m - 1]} ${tahun}${months[m] ? ' - ' + months[m].meta.status_code : ''}` : 'TOTAL';
    ws.getCell(5, sc).value = title; ws.mergeCells(5, sc, 5, sc + 5);
    subs.forEach((s, i) => { ws.getCell(6, sc + i).value = s; });
  }
  const totCols = 2 + 13 * 6;
  styleRangeHdr(ws, 5, 6, 1, totCols);
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 6 }];

  const pasal = [['1', 'PPh Pasal 4 ayat (2)'], ['2', 'PPh Pasal 15'], ['3', 'PPh Pasal 22'], ['4', 'PPh Pasal 23'], ['5', 'PPh Pasal 26']];
  let r = 7; const startR = r;
  pasal.forEach(([k, lbl]) => {
    ws.getCell(r, 1).value = Number(k); ws.getCell(r, 2).value = lbl;
    for (let m = 1; m <= 12; m++) {
      const sc = 3 + (m - 1) * 6;
      const vals = months[m]?.data?.rows?.[k] || [0, 0, 0, 0, 0, 0];
      const c1 = colLetter(sc); const c2 = colLetter(sc + 1); const c3 = colLetter(sc + 2); const c4 = colLetter(sc + 3); const c5 = colLetter(sc + 4);
      ws.getCell(r, sc).value = Number(vals[0] || 0);
      ws.getCell(r, sc + 1).value = Number(vals[1] || 0);
      ws.getCell(r, sc + 2).value = Number(vals[2] || 0);
      ws.getCell(r, sc + 3).value = { formula: `${c1}${r}+${c2}${r}-${c3}${r}` };
      ws.getCell(r, sc + 4).value = Number(vals[4] || 0);
      ws.getCell(r, sc + 5).value = { formula: `${c4}${r}-${c5}${r}` };
    }
    const totSc = 3 + 12 * 6;
    for (let i = 0; i < 6; i++) ws.getCell(r, totSc + i).value = sumEveryN(r, 3 + i, 12, 6);
    for (let c = 1; c <= totCols; c++) {
      ws.getCell(r, c).font = FONT_DATA; ws.getCell(r, c).border = BORDER_DATA;
      if (c >= 3) ws.getCell(r, c).numFmt = ACCT_FMT;
    }
    r++;
  });
  const totR = r;
  ws.getCell(totR, 1).value = 6; ws.getCell(totR, 2).value = 'Total Pajak Penghasilan';
  for (let c = 3; c <= totCols; c++) {
    const cl = colLetter(c);
    ws.getCell(totR, c).value = { formula: `SUM(${cl}${startR}:${cl}${totR - 1})` };
  }
  for (let c = 1; c <= totCols; c++) {
    ws.getCell(totR, c).font = FONT_TOTAL; ws.getCell(totR, c).fill = FILL_TOTAL; ws.getCell(totR, c).border = BORDER_TOTAL;
    if (c >= 3) ws.getCell(totR, c).numFmt = ACCT_FMT;
  }
  autoFitColumns(ws);
}

function buildCoretaxPph21(ws, namaWp, tahun, months) {
  ws.getCell('A1').value = 'REKAP PPh PASAL 21 & 26 (CORETAX)'; ws.getCell('A1').font = FONT_TITLE;
  ws.getCell('A2').value = namaWp; ws.getCell('A2').font = FONT_TITLE;
  ws.getCell('A3').value = `TAHUN PAJAK ${tahun}`; ws.getCell('A3').font = FONT_TOTAL;

  ws.getCell(5, 1).value = 'No'; ws.getCell(5, 2).value = 'Uraian'; ws.getCell(5, 3).value = 'KAP-KJS';
  for (let m = 1; m <= 12; m++) ws.getCell(5, 3 + m).value = `${MONTHS[m - 1]} ${tahun}${months[m] ? ' (' + months[m].meta.status_code + ')' : ''}`;
  ws.getCell(5, 16).value = 'TOTAL';
  styleRangeHdr(ws, 5, 5, 1, 16);
  ws.views = [{ state: 'frozen', xSplit: 3, ySplit: 5 }];

  const spec = [
    ['SEC', 'B. PAJAK PENGHASILAN PASAL 21', ''],
    ['B_1', '1. PPh Pasal 21 yang Dipotong', '411121-100'],
    ['B_2', '2. Kelebihan Penyetoran dari Masa Pajak Sebelumnya', ''],
    ['B_3', '3. Pembayaran dengan SP2D', ''],
    ['B_4', '4. Kurang / (Lebih) Disetor (1 - 2 - 3)', ''],
    ['B_5', '5. Kurang / (Lebih) Disetor pada SPT yang Dibetulkan', ''],
    ['B_6', '6. Kurang / (Lebih) Disetor Karena Pembetulan (4 - 5)', ''],
    ['B_DTP', '1. PPh Pasal 21 Ditanggung Pemerintah', '411121-100'],
    ['SEC', 'C. PAJAK PENGHASILAN PASAL 26', ''],
    ['C_1', '1. PPh Pasal 26 yang Dipotong', '411127-100'],
    ['C_2', '2. Kelebihan Penyetoran dari Masa Pajak Sebelumnya', ''],
    ['C_3', '3. Pembayaran dengan SP2D', ''],
    ['C_4', '4. Kurang / (Lebih) Disetor (1 - 2 - 3)', ''],
    ['C_5', '5. Kurang / (Lebih) Disetor pada SPT yang Dibetulkan', ''],
    ['C_6', '6. Kurang / (Lebih) Disetor Karena Pembetulan (4 - 5)', ''],
    ['C_DTP', '1. PPh Pasal 26 Ditanggung Pemerintah', '411127-100'],
  ];
  let r = 6; const rmap = {};
  spec.forEach(([k, lbl, kjs]) => {
    if (k === 'SEC') {
      ws.getCell(r, 2).value = lbl; ws.getCell(r, 2).font = FONT_SECTION;
      for (let c = 1; c <= 16; c++) { ws.getCell(r, c).fill = FILL_SECTION; ws.getCell(r, c).border = BORDER_DATA; }
      r++; return;
    }
    rmap[k] = r;
    const isTot = ['B_4', 'B_6', 'C_4', 'C_6'].includes(k);
    ws.getCell(r, 1).value = lbl.split('.')[0]; ws.getCell(r, 2).value = lbl; ws.getCell(r, 3).value = kjs;
    for (let m = 1; m <= 12; m++) {
      const col = 3 + m; const cl = colLetter(col); const d = months[m]?.data || {}; const sec = k[0];
      if (k === 'B_4' || k === 'C_4') ws.getCell(r, col).value = { formula: `${cl}${rmap[`${sec}_1`]}-${cl}${rmap[`${sec}_2`]}-${cl}${rmap[`${sec}_3`]}` };
      else if (k === 'B_6' || k === 'C_6') ws.getCell(r, col).value = { formula: `${cl}${rmap[`${sec}_4`]}-${cl}${rmap[`${sec}_5`]}` };
      else ws.getCell(r, col).value = Number(d[k] || 0);
    }
    ws.getCell(r, 16).value = { formula: `SUM(D${r}:O${r})` };
    for (let c = 1; c <= 16; c++) {
      ws.getCell(r, c).font = isTot ? FONT_TOTAL : FONT_DATA;
      ws.getCell(r, c).border = isTot ? BORDER_TOTAL : BORDER_DATA;
      if (isTot) ws.getCell(r, c).fill = FILL_TOTAL;
      if (c >= 4) ws.getCell(r, c).numFmt = ACCT_FMT;
    }
    r++;
  });
  autoFitColumns(ws);
}

function buildLegacyPpn(ws, namaWp, tahun, months) {
  ws.getCell('A1').value = 'REKAP PPN (FORMULIR 1111 + 1111 AB)'; ws.getCell('A1').font = FONT_TITLE;
  ws.getCell('A2').value = namaWp; ws.getCell('A2').font = FONT_TITLE;
  ws.getCell('A3').value = `TAHUN PAJAK ${tahun}`; ws.getCell('A3').font = FONT_TOTAL;

  ws.getCell(5, 1).value = 'Kode'; ws.getCell(5, 2).value = 'Uraian';
  ws.mergeCells('A5:A6'); ws.mergeCells('B5:B6');
  for (let m = 1; m <= 12; m++) {
    const cd = 3 + (m - 1) * 2;
    const pb = months[m] ? `PB ${months[m].meta.pembetulan}` : 'PB 0';
    ws.getCell(5, cd).value = `${MONTHS[m - 1]} ${tahun} - ${pb}`;
    ws.mergeCells(5, cd, 5, cd + 1);
    ws.getCell(6, cd).value = 'DPP'; ws.getCell(6, cd + 1).value = 'PPN';
  }
  ws.getCell(5, 27).value = 'TOTAL'; ws.mergeCells('AA5:AB5');
  ws.getCell(6, 27).value = 'DPP'; ws.getCell(6, 28).value = 'PPN';
  styleRangeHdr(ws, 5, 6, 1, 28);
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 6 }];

  const spec = [
    ['SEC', 'I. PENYERAHAN BARANG DAN JASA (INDUK 1111)'],
    ['I.A.1', 'Ekspor'], ['I.A.2', 'Penyerahan yang PPN-nya harus dipungut sendiri'],
    ['I.A.3', 'Penyerahan yang PPN-nya dipungut oleh Pemungut PPN'], ['I.A.4', 'Penyerahan yang PPN-nya tidak dipungut'],
    ['I.A.5', 'Penyerahan yang dibebaskan dari pengenaan PPN'], ['SUM_IA', 'Jumlah I.A (I.A.1 s.d I.A.5)'],
    ['I.B', 'Tidak Terutang PPN'], ['SUM_IC', 'Jumlah Seluruh Penyerahan (I.A + I.B)'],
    ['SEC', 'II. PENGHITUNGAN PPN KURANG BAYAR / (LEBIH BAYAR)'],
    ['II.A', 'Pajak Keluaran yang harus dipungut sendiri (I.A.2)'], ['II.B', 'PPN Disetor Dimuka'],
    ['II.C', 'Pajak Masukan yang dapat diperhitungkan (AB III.C)'], ['II.D', 'PPN Kurang atau (Lebih) Bayar (II.A - II.B - II.C)'],
    ['II.E', 'PPN KB/(LB) pada SPT yang dibetulkan'], ['II.F', 'PPN KB/(LB) karena pembetulan (II.D - II.E)'],
    ['SEC', 'SANITY CHECK (PPN 11%)'], ['SC_SPT', 'PPN SPT (I.A.2 PPN)'], ['SC_11', 'PPN 11% (I.A.2 DPP * 11%)'], ['SC_DIFF', 'Selisih (PPN SPT - PPN 11%)'],
    ['SEC', 'LAMPIRAN 1111 AB'],
    ['AB_I_A', 'I.A. Ekspor'], ['AB_I_B1', 'I.B.1. Lokal - Tidak Digunggung'], ['AB_I_B2', 'I.B.2. Lokal - Digunggung'],
    ['AB_II_A', 'II.A. Impor BKP/JKP Luar Daerah Pabean'], ['AB_II_B', 'II.B. Perolehan Dalam Negeri'], ['AB_II_C', 'II.C. Tidak Dapat Dikreditkan'],
    ['AB_II_D', 'II.D. Total Perolehan'], ['AB_III_A', 'III.A. PM dapat dikreditkan (II.A + II.B)'],
    ['AB_III_B1', 'III.B.1. Kompensasi masa sebelumnya'], ['AB_III_B2', 'III.B.2. Kompensasi pembetulan'], ['AB_III_B3', 'III.B.3. Penghitungan kembali PM'],
    ['AB_III_B4', 'III.B.4. Jumlah (B.1 + B.2 + B.3)'], ['AB_III_C', 'III.C. Jumlah PM Diperhitungkan (III.A + III.B.4)'],
  ];
  const rmap = {}; let tr = 7;
  spec.forEach(([c]) => { if (c !== 'SEC') rmap[c] = tr; tr++; });

  let r = 7;
  for (const [code, label] of spec) {
    if (code === 'SEC') {
      ws.getCell(r, 1).value = label; ws.getCell(r, 1).font = FONT_SECTION;
      for (let c = 1; c <= 28; c++) { ws.getCell(r, c).fill = FILL_SECTION; ws.getCell(r, c).border = BORDER_DATA; }
      r++; continue;
    }
    const isTot = ['SUM_IA', 'SUM_IC', 'II.A', 'II.C', 'II.D', 'II.F', 'SC_DIFF', 'AB_II_D', 'AB_III_A', 'AB_III_B4', 'AB_III_C'].includes(code);
    ws.getCell(r, 1).value = code.startsWith('SUM_') || code.startsWith('SC_') ? '' : code;
    ws.getCell(r, 2).value = label;
    for (let m = 1; m <= 12; m++) {
      const cd = 3 + (m - 1) * 2; const cp = cd + 1;
      const dl = colLetter(cd); const pl = colLetter(cp); const d = months[m]?.data || {};
      if (['I.A.1', 'I.A.2', 'I.A.3', 'I.A.4', 'I.A.5', 'I.B', 'AB_I_A', 'AB_I_B1', 'AB_I_B2', 'AB_II_A', 'AB_II_B', 'AB_II_C'].includes(code)) {
        ws.getCell(r, cd).value = Number((d[code] || {}).dpp || 0);
        ws.getCell(r, cp).value = Number((d[code] || {}).ppn || 0);
      } else if (code === 'SUM_IA') { ws.getCell(r, cd).value = { formula: `SUM(${dl}${rmap['I.A.1']}:${dl}${rmap['I.A.5']})` }; ws.getCell(r, cp).value = { formula: `SUM(${pl}${rmap['I.A.1']}:${pl}${rmap['I.A.5']})` }; }
      else if (code === 'SUM_IC') { ws.getCell(r, cd).value = { formula: `${dl}${rmap.SUM_IA}+${dl}${rmap['I.B']}` }; ws.getCell(r, cp).value = { formula: `${pl}${rmap.SUM_IA}+${pl}${rmap['I.B']}` }; }
      else if (code === 'II.A') ws.getCell(r, cp).value = { formula: `${pl}${rmap['I.A.2']}` };
      else if (['II.B', 'II.E', 'AB_III_B1', 'AB_III_B2', 'AB_III_B3'].includes(code)) ws.getCell(r, cp).value = Number(d[code] || 0);
      else if (code === 'II.C') ws.getCell(r, cp).value = { formula: `${pl}${rmap.AB_III_C}` };
      else if (code === 'II.D') ws.getCell(r, cp).value = { formula: `${pl}${rmap['II.A']}-${pl}${rmap['II.B']}-${pl}${rmap['II.C']}` };
      else if (code === 'II.F') ws.getCell(r, cp).value = { formula: `${pl}${rmap['II.D']}-${pl}${rmap['II.E']}` };
      else if (code === 'SC_SPT') ws.getCell(r, cp).value = { formula: `${pl}${rmap['I.A.2']}` };
      else if (code === 'SC_11') ws.getCell(r, cp).value = { formula: `${dl}${rmap['I.A.2']}*11%` };
      else if (code === 'SC_DIFF') ws.getCell(r, cp).value = { formula: `${pl}${rmap.SC_SPT}-${pl}${rmap.SC_11}` };
      else if (code === 'AB_II_D') { ws.getCell(r, cd).value = { formula: `SUM(${dl}${rmap.AB_II_A}:${dl}${rmap.AB_II_C})` }; ws.getCell(r, cp).value = { formula: `SUM(${pl}${rmap.AB_II_A}:${pl}${rmap.AB_II_C})` }; }
      else if (code === 'AB_III_A') ws.getCell(r, cp).value = { formula: `${pl}${rmap.AB_II_A}+${pl}${rmap.AB_II_B}` };
      else if (code === 'AB_III_B4') ws.getCell(r, cp).value = { formula: `SUM(${pl}${rmap.AB_III_B1}:${pl}${rmap.AB_III_B3})` };
      else if (code === 'AB_III_C') ws.getCell(r, cp).value = { formula: `${pl}${rmap.AB_III_A}+${pl}${rmap.AB_III_B4}` };
    }
    ws.getCell(r, 27).value = sumEveryN(r, 3, 12, 2);
    ws.getCell(r, 28).value = sumEveryN(r, 4, 12, 2);
    for (let c = 1; c <= 28; c++) {
      ws.getCell(r, c).font = isTot ? FONT_TOTAL : FONT_DATA;
      ws.getCell(r, c).border = isTot ? BORDER_TOTAL : BORDER_DATA;
      if (isTot) ws.getCell(r, c).fill = FILL_TOTAL;
      if (c >= 3) ws.getCell(r, c).numFmt = ACCT_FMT;
    }
    r++;
  }
  autoFitColumns(ws);
}

function buildLegacyUnifikasi(ws, namaWp, tahun, months) {
  ws.getCell('A1').value = 'REKAP PPh UNIFIKASI (LEGACY)'; ws.getCell('A1').font = FONT_TITLE;
  ws.getCell('A2').value = namaWp; ws.getCell('A2').font = FONT_TITLE;
  ws.getCell('A3').value = `TAHUN PAJAK ${tahun}`; ws.getCell('A3').font = FONT_TOTAL;

  ws.getCell(4, 1).value = 'Uraian'; ws.mergeCells('A4:A5');
  const subs = ['PPh Terutang', 'Jumlah PPh DTP', 'Jumlah PPh Disetor (Rp)'];
  for (let m = 1; m <= 13; m++) {
    const sc = 2 + (m - 1) * 3;
    const title = m <= 12 ? `${MONTHS[m - 1]} ${tahun}${months[m] ? ' (PB ' + months[m].meta.pembetulan + ')' : ''}` : 'TOTAL';
    ws.getCell(4, sc).value = title; ws.mergeCells(4, sc, 4, sc + 2);
    subs.forEach((s, i) => { ws.getCell(5, sc + i).value = s; });
  }
  const totCols = 1 + 13 * 3;
  styleRangeHdr(ws, 4, 5, 1, totCols);
  ws.views = [{ state: 'frozen', xSplit: 1, ySplit: 5 }];

  const spec = [
    ['SEC', 'I. PPH YANG DISETOR SENDIRI'], ['1', '1. PASAL 4 AYAT (2)'], ['2', '2. PASAL 15'], ['3', '3. JUMLAH YANG DISETORKAN SENDIRI'],
    ['SEC', 'II. PPH YANG TELAH DILAKUKAN PEMOTONGAN / PEMUNGUTAN'], ['4', '4. PASAL 22'], ['5', '5. PASAL 26'], ['6', '6. PASAL 23'], ['7', '7. PASAL 4 AYAT (2)'], ['8', '8. PASAL 15'], ['9', '9. JUMLAH YANG DIPOTONG / PUNGUT'],
    ['SEC', 'III. REKAPITULASI'], ['10', '10. JUMLAH TOTAL PPH'], ['11', '11. TOTAL PPH SPT YANG DIBETULKAN'], ['12', '12. KURANG / (LEBIH) DISETOR PEMBETULAN'],
  ];
  let r = 6; const rmap = {};
  spec.forEach(([k, lbl]) => {
    if (k === 'SEC') {
      ws.getCell(r, 1).value = lbl; ws.getCell(r, 1).font = FONT_SECTION;
      for (let c = 1; c <= totCols; c++) { ws.getCell(r, c).fill = FILL_SECTION; ws.getCell(r, c).border = BORDER_DATA; }
      r++; return;
    }
    rmap[k] = r; const isTot = ['3', '9', '10', '12'].includes(k);
    ws.getCell(r, 1).value = lbl;
    for (let m = 1; m <= 12; m++) {
      const sc = 2 + (m - 1) * 3; const rd = months[m]?.data?.rows || {};
      for (let i = 0; i < 3; i++) {
        const col = sc + i; const cl = colLetter(col);
        if (k === '3') ws.getCell(r, col).value = { formula: `SUM(${cl}${rmap['1']}:${cl}${rmap['2']})` };
        else if (k === '9') ws.getCell(r, col).value = { formula: `SUM(${cl}${rmap['4']}:${cl}${rmap['8']})` };
        else if (k === '10') ws.getCell(r, col).value = { formula: `${cl}${rmap['3']}+${cl}${rmap['9']}` };
        else if (k === '12') ws.getCell(r, col).value = { formula: `${cl}${rmap['10']}-${cl}${rmap['11']}` };
        else ws.getCell(r, col).value = Number((rd[k] || [0, 0, 0])[i] || 0);
      }
    }
    for (let i = 0; i < 3; i++) ws.getCell(r, 2 + 12 * 3 + i).value = sumEveryN(r, 2 + i, 12, 3);
    for (let c = 1; c <= totCols; c++) {
      ws.getCell(r, c).font = isTot ? FONT_TOTAL : FONT_DATA; ws.getCell(r, c).border = isTot ? BORDER_TOTAL : BORDER_DATA;
      if (isTot) ws.getCell(r, c).fill = FILL_TOTAL; if (c >= 2) ws.getCell(r, c).numFmt = ACCT_FMT;
    }
    r++;
  });
  autoFitColumns(ws);
}

function buildLegacyPph21(ws, namaWp, tahun, months) {
  ws.getCell('A1').value = namaWp; ws.getCell('A1').font = FONT_TITLE;
  ws.getCell('A2').value = 'REKAP PPh PASAL 21 / 26 (LEGACY)'; ws.getCell('A2').font = FONT_TITLE;
  ws.getCell('A3').value = `TAHUN PAJAK ${tahun}`; ws.getCell('A3').font = FONT_TOTAL;

  ws.getCell(5, 1).value = 'No'; ws.getCell(5, 2).value = 'Penerima Penghasilan';
  ws.mergeCells('A5:A6'); ws.mergeCells('B5:B6');
  const subs = ['Jumlah Penerima Penghasilan', 'Jumlah Penghasilan Bruto', 'Jumlah Pajak Dipotong'];
  for (let m = 1; m <= 13; m++) {
    const sc = 3 + (m - 1) * 3;
    const title = m <= 12 ? `${MONTHS[m - 1]} ${tahun}${months[m] ? ' - PB ' + months[m].meta.pembetulan : ''}` : 'TOTAL';
    ws.getCell(5, sc).value = title; ws.mergeCells(5, sc, 5, sc + 2);
    subs.forEach((s, i) => { ws.getCell(6, sc + i).value = s; });
  }
  const totCols = 2 + 13 * 3;
  styleRangeHdr(ws, 5, 6, 1, totCols);
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 6 }];

  const spec = [
    ['1', 'Pegawai Tetap'], ['2', 'Penerima Pensiun Berkala'], ['3', 'Pegawai Tidak Tetap / Tenaga Kerja Lepas'],
    ['4a', '4a. Distributor MLM'], ['4b', '4b. Petugas Dinas Luar Asuransi'], ['4c', '4c. Penjaja Barang Dagangan'],
    ['4d', '4d. Tenaga Ahli'], ['4e', '4e. Bukan Pegawai Berkesinambungan'], ['4f', '4f. Bukan Pegawai Tidak Berkesinambungan'],
    ['5', 'Anggota Dewan Komisaris / Pengawas'], ['6', 'Mantan Pegawai'], ['7', 'Penarikan Dana Pensiun'],
    ['8', 'Peserta Kegiatan'], ['9', 'Penerima Penghasilan Tidak Final Lainnya'], ['10', 'Wajib Pajak Luar Negeri (Pasal 26)'],
    ['11', 'Jumlah 1 s.d 10'], ['12', 'STP PPh Pasal 21'], ['13', 'Kelebihan Penyetoran PPh Pasal 21'],
    ['14', 'Jumlah 12 s.d 13'], ['15', 'Kurang / (Lebih) Disetor (11 - 14)'], ['16', 'Kurang / (Lebih) Disetor SPT Dibetulkan'],
    ['17', 'Kurang / (Lebih) Disetor Pembetulan (15 - 16)'], ['18', 'Kompensasi ke Masa Pajak Berikutnya'],
  ];
  let r = 7; const rmap = {};
  spec.forEach(([k, lbl]) => {
    rmap[k] = r; const isTot = ['11', '14', '15', '17'].includes(k);
    ws.getCell(r, 1).value = k; ws.getCell(r, 2).value = lbl;
    for (let m = 1; m <= 12; m++) {
      const sc = 3 + (m - 1) * 3; const rd = months[m]?.data?.rows || {};
      for (let i = 0; i < 3; i++) {
        const col = sc + i; const cl = colLetter(col);
        if (k === '11') ws.getCell(r, col).value = { formula: `SUM(${cl}${rmap['1']}:${cl}${rmap['10']})` };
        else if (k === '14') ws.getCell(r, col).value = { formula: `${cl}${rmap['12']}+${cl}${rmap['13']}` };
        else if (k === '15') ws.getCell(r, col).value = { formula: `${cl}${rmap['11']}-${cl}${rmap['14']}` };
        else if (k === '17') ws.getCell(r, col).value = { formula: `${cl}${rmap['15']}-${cl}${rmap['16']}` };
        else ws.getCell(r, col).value = Number((rd[k] || [0, 0, 0])[i] || 0);
      }
    }
    for (let i = 0; i < 3; i++) ws.getCell(r, 3 + 12 * 3 + i).value = sumEveryN(r, 3 + i, 12, 3);
    for (let c = 1; c <= totCols; c++) {
      ws.getCell(r, c).font = isTot ? FONT_TOTAL : FONT_DATA; ws.getCell(r, c).border = isTot ? BORDER_TOTAL : BORDER_DATA;
      if (isTot) ws.getCell(r, c).fill = FILL_TOTAL; if (c >= 3) ws.getCell(r, c).numFmt = ACCT_FMT;
    }
    r++;
  });
  autoFitColumns(ws);
}

export async function exportSptMasaExcelClient({ fmt, namaWp, tahun, records }) {
  const wb = new window.ExcelJS.Workbook();
  const wsPpn = wb.addWorksheet('PPN');
  const wsUnif = wb.addWorksheet('PPh Unifikasi');
  const ws21 = wb.addWorksheet('PPh 21');

  const byType = { PPN: {}, 'PPh Unifikasi': {}, 'PPh 21': {} };
  for (const r of records) {
    if (byType[r.tax_type] && r.meta?.masa >= 1 && r.meta?.masa <= 12) {
      byType[r.tax_type][r.meta.masa] = r;
    }
  }
  const wp = (namaWp || 'WAJIB PAJAK').trim();
  if (fmt === 'legacy') {
    buildLegacyPpn(wsPpn, wp, tahun, byType.PPN);
    buildLegacyUnifikasi(wsUnif, wp, tahun, byType['PPh Unifikasi']);
    buildLegacyPph21(ws21, wp, tahun, byType['PPh 21']);
  } else {
    buildCoretaxPpn(wsPpn, wp, tahun, byType.PPN);
    buildCoretaxUnifikasi(wsUnif, wp, tahun, byType['PPh Unifikasi']);
    buildCoretaxPph21(ws21, wp, tahun, byType['PPh 21']);
  }

  const safeName = wp.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'SPT_Masa';
  await downloadWorkbook(wb, `Rekap_SPT_Masa_${tahun}_${safeName}.xlsx`);
}
