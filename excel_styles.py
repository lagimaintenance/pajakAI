"""Shared Calibri 12 Excel styling utility for all .xlsx exports across PajakAI."""
from __future__ import annotations

from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ACCT_FMT = '#,##0;(#,##0);"-"'
PCT_FMT = '0.0%'
DATE_FMT = 'yyyy-mm-dd'

FONT_TITLE = Font(name='Calibri', size=12, bold=True, color='000000')
FONT_SUBTITLE = Font(name='Calibri', size=12, bold=True, color='000000')
FONT_HEADER = Font(name='Calibri', size=12, bold=True, color='000000')
FONT_SECTION = Font(name='Calibri', size=12, bold=True, color='000000')
FONT_TOTAL = Font(name='Calibri', size=12, bold=True, color='000000')
FONT_DATA = Font(name='Calibri', size=12, bold=False, color='000000')

# White, Background 1, Darker 25%
FILL_HEADER = PatternFill(fill_type='solid', fgColor='FFBFBFBF')
FILL_SECTION = PatternFill(fill_type='solid', fgColor='FFF2F2F2')
FILL_TOTAL = PatternFill(fill_type='solid', fgColor='FFE8EEF5')
FILL_OK = PatternFill(fill_type='solid', fgColor='FFDCFCE7')
FILL_WARN = PatternFill(fill_type='solid', fgColor='FFFEF3C7')

THIN_SIDE = Side(style='thin', color='FFBFBFBF')
DARK_TOP = Side(style='thin', color='FF000000')
DOUBLE_BOTTOM = Side(style='double', color='FF000000')

BORDER_DATA = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)
BORDER_HEADER = Border(left=THIN_SIDE, right=THIN_SIDE, top=DARK_TOP, bottom=DARK_TOP)
BORDER_TOTAL = Border(left=THIN_SIDE, right=THIN_SIDE, top=DARK_TOP, bottom=DOUBLE_BOTTOM)


def style_header_row(ws, row_idx: int, col_count: int, start_col: int = 1) -> None:
    ws.row_dimensions[row_idx].height = 24
    for c in range(start_col, start_col + col_count):
        cell = ws.cell(row_idx, c)
        cell.font = FONT_HEADER
        cell.fill = FILL_HEADER
        cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
        cell.border = BORDER_HEADER


def apply_calibri_12_workbook(wb) -> None:
    """Ensure every cell in every sheet uses Calibri 12 while preserving bold/italics."""
    from openpyxl.cell.cell import MergedCell
    if getattr(wb, '_fonts', None):
        wb._fonts[0] = Font(name='Calibri', size=12, color='000000')
    for ws in wb.worksheets:
        for row in ws.iter_rows():
            for cell in row:
                if isinstance(cell, MergedCell):
                    continue
                old = cell.font
                cell.font = Font(
                    name='Calibri',
                    size=12,
                    bold=bool(old.bold) if old else False,
                    italic=bool(old.italic) if old else False,
                    color=old.color if (old and old.color) else '000000',
                )


def auto_fit_columns(ws, min_w: int = 11, max_w: int = 48) -> None:
    for col in ws.columns:
        col_letter = get_column_letter(col[0].column)
        longest = 0
        for cell in col:
            val = cell.value
            if val is None:
                continue
            s = str(val)
            if s.startswith('='):
                longest = max(longest, 16)
            else:
                for line in s.splitlines():
                    longest = max(longest, len(line))
        # Calibri 12 needs slightly wider padding than Calibri 10
        ws.column_dimensions[col_letter].width = max(min_w, min(max_w, int(longest * 1.15) + 4))
