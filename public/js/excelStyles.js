// Shared Calibri 12 ExcelJS styling utility for all client-side .xlsx exports

export const ACCT_FMT = '#,##0;(#,##0);"-"';
export const PCT_FMT = '0.0%';
export const DATE_FMT = 'yyyy-mm-dd';

export const FONT_TITLE = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF000000' } };
export const FONT_HEADER = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF000000' } };
export const FONT_SECTION = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF000000' } };
export const FONT_TOTAL = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF000000' } };
export const FONT_DATA = { name: 'Calibri', size: 12, bold: false, color: { argb: 'FF000000' } };

export const FILL_HEADER = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFBFBFBF' }, // White, Background 1, Darker 25%
};
export const FILL_SECTION = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF2F2F2' },
};
export const FILL_TOTAL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFE8EEF5' },
};
export const FILL_OK = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFDCFCE7' },
};

const THIN = { style: 'thin', color: { argb: 'FFBFBFBF' } };
const DARK = { style: 'thin', color: { argb: 'FF000000' } };
const DOUBLE = { style: 'double', color: { argb: 'FF000000' } };

export const BORDER_DATA = { left: THIN, right: THIN, top: THIN, bottom: THIN };
export const BORDER_HEADER = { left: THIN, right: THIN, top: DARK, bottom: DARK };
export const BORDER_TOTAL = { left: THIN, right: THIN, top: DARK, bottom: DOUBLE };

export function colLetter(n) {
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function styleHeaderRow(ws, rowIdx, colCount, startCol = 1) {
  ws.getRow(rowIdx).height = 24;
  for (let c = startCol; c < startCol + colCount; c++) {
    const cell = ws.getCell(rowIdx, c);
    cell.font = FONT_HEADER;
    cell.fill = FILL_HEADER;
    cell.alignment = { horizontal: 'center', vertical: 'center', wrapText: true };
    cell.border = BORDER_HEADER;
  }
}

export function applyCalibri12Workbook(wb) {
  wb.eachSheet((ws) => {
    ws.eachRow({ includeEmpty: false }, (row) => {
      row.eachCell({ includeEmpty: false }, (cell) => {
        const old = cell.font || {};
        cell.font = {
          name: 'Calibri',
          size: 12,
          bold: Boolean(old.bold),
          italic: Boolean(old.italic),
          color: old.color || { argb: 'FF000000' },
        };
      });
    });
  });
}

export function autoFitColumns(ws, minW = 11, maxW = 48) {
  ws.columns.forEach((col) => {
    let longest = 0;
    col.eachCell({ includeEmpty: false }, (cell) => {
      const v = cell.value;
      if (v === null || v === undefined) return;
      const str = typeof v === 'object' && v.formula ? '1234567890123456' : String(v);
      for (const line of str.split('\n')) {
        if (line.length > longest) longest = line.length;
      }
    });
    col.width = Math.max(minW, Math.min(maxW, Math.floor(longest * 1.15) + 4));
  });
}

export async function downloadWorkbook(wb, filename) {
  applyCalibri12Workbook(wb);
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
