"""7-Sheet Formula-Linked Excel Exporter for SPT 1771 Pipeline.

Exports ONLY these 7 sheets in exact order:
1. Status
2. GL
3. TB
4. WP
5. FA
6. BS
7. PL
"""
from __future__ import annotations

from datetime import date, datetime
from io import BytesIO
from typing import Any, Dict, List

from openpyxl import Workbook
from openpyxl.styles import Alignment
from openpyxl.utils import get_column_letter

from excel_styles import (
    ACCT_FMT,
    BORDER_DATA as BORDER_CELL,
    BORDER_TOTAL,
    DATE_FMT,
    FILL_HEADER as FILL_HDR,
    FILL_OK,
    FILL_SECTION as FILL_SUBHDR,
    FILL_TOTAL,
    FONT_DATA as FONT_REG,
    FONT_HEADER as FONT_HDR,
    FONT_SUBTITLE as FONT_SUB,
    FONT_TITLE,
    FONT_TOTAL as FONT_BOLD,
    PCT_FMT,
    apply_calibri_12_workbook,
    auto_fit_columns as _auto_fit,
    style_header_row as _style_header_row,
)
from pipeline_engine import (
    BS_LEFT_CURRENT,
    BS_LEFT_FIXED,
    BS_RIGHT_EQUITY,
    BS_RIGHT_LIAB,
    FISCAL_CORRECTION_LINES,
    PL_OPEX_CAPTIONS,
    PL_OTHER_CAPTIONS,
    WP_TEMPLATE_LINES,
    _parse_date,
)


def build_pipeline_workbook(
    company_name: str,
    fiscal_year: int,
    gl_rows: List[Dict[str, Any]],
    fa_assets: List[Dict[str, Any]],
    tb_rows: List[Dict[str, Any]],
    wp_result: Dict[str, Any],
    pph_22: float = 0.0,
    pph_25: float = 0.0,
) -> bytes:
    wb = Workbook()
    # Create the exact 7 sheets in exact order
    ws_status = wb.active
    ws_status.title = 'Status'
    ws_gl = wb.create_sheet('GL')
    ws_tb = wb.create_sheet('TB')
    ws_wp = wb.create_sheet('WP')
    ws_fa = wb.create_sheet('FA')
    ws_bs = wb.create_sheet('BS')
    ws_pl = wb.create_sheet('PL')

    now_str = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    company = (company_name or 'PERUSAHAAN').strip()

    # ==========================================================================
    # 2. GL SHEET
    # ==========================================================================
    ws_gl['A1'] = company
    ws_gl['A1'].font = FONT_TITLE
    ws_gl['A2'] = 'General Ledger'
    ws_gl['A2'].font = FONT_SUB
    ws_gl['A3'] = f'Tahun Pajak {fiscal_year}'
    ws_gl['A3'].font = FONT_BOLD

    gl_headers = [
        'Tanggal', 'Kode Akun', 'Nama Akun', 'FS', 'Ref', 'Sumber',
        'Keterangan', 'Debet', 'Kredit', 'Saldo', 'Bulan',
        'NDE (C)', 'NDE (A)', 'Keterangan Fiskal',
    ]
    for c_idx, h in enumerate(gl_headers, 1):
        ws_gl.cell(6, c_idx, h)
    _style_header_row(ws_gl, 6, len(gl_headers))
    ws_gl.freeze_panes = 'A7'

    gl_start = 7
    if not gl_rows:
        gl_rows = []
    for idx, r in enumerate(gl_rows):
        row_num = gl_start + idx
        dt = _parse_date(r.get('tanggal'))
        c_dt = ws_gl.cell(row_num, 1, dt if dt else '')
        if dt:
            c_dt.number_format = DATE_FMT
        ws_gl.cell(row_num, 2, str(r.get('kode_akun') or ''))
        ws_gl.cell(row_num, 3, str(r.get('nama_akun') or ''))
        ws_gl.cell(row_num, 4, str(r.get('fs') or 'BS'))
        ws_gl.cell(row_num, 5, str(r.get('ref') or ''))
        ws_gl.cell(row_num, 6, str(r.get('sumber') or ''))
        ws_gl.cell(row_num, 7, str(r.get('keterangan') or ''))
        ws_gl.cell(row_num, 8, float(r.get('debet') or 0))
        ws_gl.cell(row_num, 9, float(r.get('kredit') or 0))
        ws_gl.cell(row_num, 10, f'=H{row_num}-I{row_num}')
        ws_gl.cell(row_num, 11, f'=IF(A{row_num}="","",MONTH(A{row_num}))')
        ws_gl.cell(row_num, 12, float(r.get('nde_c') or 0))
        ws_gl.cell(row_num, 13, float(r.get('nde_a') or 0))
        ws_gl.cell(row_num, 14, str(r.get('ket_fiskal') or ''))

        for c in range(1, 15):
            cell = ws_gl.cell(row_num, c)
            cell.font = FONT_REG
            cell.border = BORDER_CELL
            if c in (8, 9, 10, 12, 13):
                cell.number_format = ACCT_FMT

    gl_end = max(gl_start, gl_start + len(gl_rows) - 1)
    # Row 5 summary totals
    ws_gl.cell(5, 7, 'TOTAL').font = FONT_BOLD
    for col_idx, col_let in ((8, 'H'), (9, 'I'), (10, 'J'), (12, 'L'), (13, 'M')):
        c = ws_gl.cell(5, col_idx, f'=SUM({col_let}{gl_start}:{col_let}{gl_end})' if gl_rows else 0)
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_TOTAL
    _auto_fit(ws_gl)

    # ==========================================================================
    # 3. TB SHEET
    # ==========================================================================
    ws_tb['A1'] = '=GL!A1'
    ws_tb['A1'].font = FONT_TITLE
    ws_tb['A2'] = 'TRIAL BALANCE'
    ws_tb['A2'].font = FONT_SUB
    ws_tb['A3'] = '=GL!A3'
    ws_tb['A3'].font = FONT_BOLD

    tb_headers = [
        'Kode Akun', 'Nama Akun', 'FS', 'Saldo Awal', 'Debit', 'Kredit',
        'Saldo Akhir Before AJE', 'AJE', 'Saldo Akhir After AJE',
        'Note', 'Penggolongan', 'NDE (C)', 'NDE (A)',
    ]
    for c_idx, h in enumerate(tb_headers, 1):
        ws_tb.cell(6, c_idx, h)
    _style_header_row(ws_tb, 6, len(tb_headers))
    ws_tb.freeze_panes = 'A7'

    tb_start = 7
    for idx, r in enumerate(tb_rows):
        row_num = tb_start + idx
        ws_tb.cell(row_num, 1, str(r.get('kode_akun') or ''))
        ws_tb.cell(row_num, 2, str(r.get('nama_akun') or ''))
        ws_tb.cell(row_num, 3, str(r.get('fs') or 'BS'))
        ws_tb.cell(row_num, 4, float(r.get('saldo_awal') or 0))
        ws_tb.cell(row_num, 5, f'=SUMIFS(GL!$H:$H, GL!$B:$B, TB!$A{row_num})')
        ws_tb.cell(row_num, 6, f'=SUMIFS(GL!$I:$I, GL!$B:$B, TB!$A{row_num})')
        ws_tb.cell(row_num, 7, f'=D{row_num}+E{row_num}-F{row_num}')
        ws_tb.cell(row_num, 8, float(r.get('aje') or 0))
        ws_tb.cell(row_num, 9, f'=G{row_num}+H{row_num}')
        ws_tb.cell(row_num, 10, str(r.get('note') or ''))
        ws_tb.cell(row_num, 11, str(r.get('penggolongan') or ''))
        ws_tb.cell(row_num, 12, f'=SUMIFS(GL!$L:$L, GL!$B:$B, TB!$A{row_num})')
        ws_tb.cell(row_num, 13, f'=SUMIFS(GL!$M:$M, GL!$B:$B, TB!$A{row_num})')

        for c in range(1, 14):
            cell = ws_tb.cell(row_num, c)
            cell.font = FONT_REG
            cell.border = BORDER_CELL
            if c in (4, 5, 6, 7, 8, 9, 12, 13):
                cell.number_format = ACCT_FMT

    tb_end = max(tb_start, tb_start + len(tb_rows) - 1)
    tb_tot_row = tb_end + 1 if tb_rows else tb_start + 1
    ws_tb.cell(tb_tot_row, 2, 'TOTAL').font = FONT_BOLD
    for col_idx, col_let in ((4, 'D'), (5, 'E'), (6, 'F'), (7, 'G'), (8, 'H'), (9, 'I'), (12, 'L'), (13, 'M')):
        c = ws_tb.cell(tb_tot_row, col_idx, f'=SUM({col_let}{tb_start}:{col_let}{tb_end})' if tb_rows else 0)
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.border = BORDER_TOTAL
        c.fill = FILL_TOTAL
    _auto_fit(ws_tb)

    # ==========================================================================
    # 5. FA SHEET (build before WP/Status so row refs are known)
    # ==========================================================================
    ws_fa['A1'] = '=GL!A1'
    ws_fa['A1'].font = FONT_TITLE
    ws_fa['A2'] = 'DAFTAR PENYUSUTAN ASET TETAP FISKAL (UU PPh PASAL 11 / PMK 72/2023)'
    ws_fa['A2'].font = FONT_SUB
    ws_fa['A3'] = fiscal_year
    ws_fa['A3'].font = FONT_BOLD

    fa_headers = [
        'No', 'Mapping', 'Keterangan', 'Waktu Perolehan', 'Harga Perolehan',
        'Golongan', 'Tarif', 'Metode Penyusutan', 'Masa Manfaat',
        'Bulan Perolehan', 'Tahun Perolehan', 'Tahun Berakhir',
        'Nilai Buku Awal', 'Penyusutan Tahun Berjalan', 'Beda Tetap',
        'Akumulasi Penyusutan', 'Nilai Buku (NBV)',
    ]
    for c_idx, h in enumerate(fa_headers, 1):
        ws_fa.cell(6, c_idx, h)
    _style_header_row(ws_fa, 6, len(fa_headers))
    ws_fa.freeze_panes = 'A7'

    fa_start = 7
    for idx, a in enumerate(fa_assets):
        r = fa_start + idx
        dt = _parse_date(a.get('waktu_perolehan')) or date(fiscal_year, 1, 1)
        ws_fa.cell(r, 1, idx + 1)
        ws_fa.cell(r, 2, str(a.get('mapping') or 'Aset Tetap'))
        ws_fa.cell(r, 3, str(a.get('keterangan') or ''))
        c_dt = ws_fa.cell(r, 4, dt)
        c_dt.number_format = DATE_FMT
        ws_fa.cell(r, 5, float(a.get('harga_perolehan') or 0))
        ws_fa.cell(r, 6, str(a.get('golongan') or 'Golongan 1'))
        ws_fa.cell(r, 7, float(a.get('tarif') or 0.25))
        ws_fa.cell(r, 8, str(a.get('metode') or 'Garis Lurus'))
        ws_fa.cell(r, 9, int(a.get('masa_manfaat') or 4))
        ws_fa.cell(r, 10, int(a.get('bulan_perolehan') or dt.month))
        ws_fa.cell(r, 11, int(a.get('tahun_perolehan') or dt.year))
        ws_fa.cell(r, 12, f'=K{r}+I{r}')
        ws_fa.cell(r, 13, float(a.get('nilai_buku_awal') or 0))
        ws_fa.cell(
            r, 14,
            f'=IF($A$3>L{r},0,IF($A$3=K{r},(G{r}*E{r})/12*(13-J{r}),MIN(M{r},G{r}*E{r})))',
        )
        ws_fa.cell(r, 15, float(a.get('beda_tetap') or 0))
        ws_fa.cell(r, 16, f'=(E{r}-M{r})+N{r}')
        ws_fa.cell(r, 17, f'=MAX(0,E{r}-P{r})')

        for c in range(1, 18):
            cell = ws_fa.cell(r, c)
            cell.font = FONT_REG
            cell.border = BORDER_CELL
            if c in (5, 13, 14, 15, 16, 17):
                cell.number_format = ACCT_FMT
            elif c == 7:
                cell.number_format = PCT_FMT

    fa_end = max(fa_start, fa_start + len(fa_assets) - 1)
    fa_tot_row = fa_end + 1 if fa_assets else fa_start + 1
    ws_fa.cell(fa_tot_row, 3, 'TOTAL').font = FONT_BOLD
    for col_idx, col_let in ((5, 'E'), (13, 'M'), (14, 'N'), (15, 'O'), (16, 'P'), (17, 'Q')):
        c = ws_fa.cell(fa_tot_row, col_idx, f'=SUM({col_let}{fa_start}:{col_let}{fa_end})' if fa_assets else 0)
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.border = BORDER_TOTAL
        c.fill = FILL_TOTAL
    _auto_fit(ws_fa)

    # ==========================================================================
    # 4. WP SHEET
    # ==========================================================================
    ws_wp['A1'] = '=GL!A1'
    ws_wp['A1'].font = FONT_TITLE
    ws_wp['A2'] = 'WORKING PAPER'
    ws_wp['A2'].font = FONT_SUB
    ws_wp['A3'] = '=GL!A3'
    ws_wp['A3'].font = FONT_BOLD

    hist_years: List[str] = list(wp_result.get('hist_years') or [])
    wp_lines_data = {l['description']: l for l in wp_result.get('lines', [])}

    # Build dynamic column layout:
    # Col 1: Description
    # For each historical year in hist_years: (Val col, % col)
    # Then: ({fiscal_year} (C), %) and ({fiscal_year} (A), %)
    # Then: Note, Penggolongan SPT
    wp_headers = ['Description']
    val_col_indices: List[int] = []
    for hy in hist_years:
        val_col_indices.append(len(wp_headers) + 1)
        wp_headers.extend([str(hy), '%'])

    before_col_idx = len(wp_headers) + 1
    val_col_indices.append(before_col_idx)
    wp_headers.extend([f'{fiscal_year} (C)', '%'])

    after_col_idx = len(wp_headers) + 1
    val_col_indices.append(after_col_idx)
    wp_headers.extend([f'{fiscal_year} (A)', '%'])

    note_col_idx = len(wp_headers) + 1
    spt_col_idx = len(wp_headers) + 2
    wp_headers.extend(['Note', 'Penggolongan SPT'])

    before_col_let = get_column_letter(before_col_idx)
    after_col_let = get_column_letter(after_col_idx)
    spt_col_let = get_column_letter(spt_col_idx)
    total_wp_cols = len(wp_headers)

    for c_idx, h in enumerate(wp_headers, 1):
        ws_wp.cell(6, c_idx, h)
    _style_header_row(ws_wp, 6, total_wp_cols)
    ws_wp.freeze_panes = 'B7'

    r_idx = 8
    row_lookup: Dict[str, int] = {}

    def _write_pct_cells(row_num: int, denom_row_ref: str, skip_hist: bool = False) -> None:
        for idx_c, vc in enumerate(val_col_indices):
            if skip_hist and idx_c < len(hist_years):
                continue
            v_let = get_column_letter(vc)
            ws_wp.cell(row_num, vc + 1, f'=IFERROR({v_let}{row_num}/{v_let}${denom_row_ref},0)').number_format = PCT_FMT

    def _write_wp_line(desc: str, sign: int, spt: str, denom_row_ref: str) -> int:
        nonlocal r_idx
        row_num = r_idx
        line_info = wp_lines_data.get(desc, {})
        h_vals = list(line_info.get('hist_values') or ([0.0] * len(hist_years)))
        spt_val = line_info.get('penggolongan_spt') or spt

        ws_wp.cell(row_num, 1, desc).font = FONT_REG
        for h_i, vc in enumerate(val_col_indices[:len(hist_years)]):
            val = float(h_vals[h_i]) if h_i < len(h_vals) else 0.0
            ws_wp.cell(row_num, vc, val).number_format = ACCT_FMT

        prefix = '' if sign > 0 else '-'
        ws_wp.cell(row_num, before_col_idx, f'={prefix}SUMIFS(TB!G:G, TB!K:K, WP!A{row_num})').number_format = ACCT_FMT
        ws_wp.cell(row_num, after_col_idx, f'={prefix}SUMIFS(TB!I:I, TB!K:K, WP!A{row_num})').number_format = ACCT_FMT
        _write_pct_cells(row_num, denom_row_ref)

        ws_wp.cell(row_num, spt_col_idx, spt_val).font = FONT_REG
        for c in range(1, total_wp_cols + 1):
            ws_wp.cell(row_num, c).border = BORDER_CELL
        row_lookup[desc] = row_num
        r_idx += 1
        return row_num

    # Assets
    asset_lines = [l for l in WP_TEMPLATE_LINES if l['section'] in ('ASSET', 'ASSET_FIXED')]
    asset_start = r_idx
    asset_tot_row = asset_start + len(asset_lines)
    for l in asset_lines:
        _write_wp_line(l['desc'], l['sign'], l['spt'], str(asset_tot_row))
    asset_end = r_idx - 1

    ws_wp.cell(asset_tot_row, 1, 'TOTAL ASET').font = FONT_BOLD
    for vc in val_col_indices:
        col_let = get_column_letter(vc)
        c = ws_wp.cell(asset_tot_row, vc, f'=SUM({col_let}{asset_start}:{col_let}{asset_end})')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_TOTAL
        c.border = BORDER_TOTAL
    _write_pct_cells(asset_tot_row, str(asset_tot_row))
    r_idx = asset_tot_row + 2

    # Liabilities & Equity
    liab_eq_lines = [l for l in WP_TEMPLATE_LINES if l['section'] in ('LIABILITY', 'EQUITY', 'EQUITY_CURRENT')]
    liab_start = r_idx
    liab_tot_row = liab_start + len(liab_eq_lines)
    for l in liab_eq_lines:
        if l['section'] == 'EQUITY_CURRENT':
            row_num = r_idx
            line_info = wp_lines_data.get(l['desc'], {})
            h_vals = list(line_info.get('hist_values') or ([0.0] * len(hist_years)))
            ws_wp.cell(row_num, 1, l['desc']).font = FONT_REG
            for h_i, vc in enumerate(val_col_indices[:len(hist_years)]):
                ws_wp.cell(row_num, vc, float(h_vals[h_i]) if h_i < len(h_vals) else 0.0).number_format = ACCT_FMT
            _write_pct_cells(row_num, str(liab_tot_row))
            ws_wp.cell(row_num, spt_col_idx, line_info.get('penggolongan_spt') or l['spt']).font = FONT_REG
            for c in range(1, total_wp_cols + 1):
                ws_wp.cell(row_num, c).border = BORDER_CELL
            row_lookup[l['desc']] = row_num
            r_idx += 1
        else:
            _write_wp_line(l['desc'], l['sign'], l['spt'], str(liab_tot_row))
    liab_end = r_idx - 1

    ws_wp.cell(liab_tot_row, 1, 'TOTAL LIABILITAS DAN EKUITAS').font = FONT_BOLD
    for vc in val_col_indices:
        col_let = get_column_letter(vc)
        c = ws_wp.cell(liab_tot_row, vc, f'=SUM({col_let}{liab_start}:{col_let}{liab_end})')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_TOTAL
        c.border = BORDER_TOTAL
    _write_pct_cells(liab_tot_row, str(liab_tot_row))

    r_idx = liab_tot_row + 1
    wp_bs_diff_row = r_idx
    ws_wp.cell(wp_bs_diff_row, 1, 'Selisih Neraca (Aset - Liabilitas & Ekuitas)').font = FONT_BOLD
    for vc in val_col_indices:
        col_let = get_column_letter(vc)
        ws_wp.cell(wp_bs_diff_row, vc, f'={col_let}{asset_tot_row}-{col_let}{liab_tot_row}').number_format = ACCT_FMT
    r_idx += 2

    # Revenue
    rev_lines = [l for l in WP_TEMPLATE_LINES if l['section'] == 'REVENUE']
    rev_start = r_idx
    for l in rev_lines:
        _write_wp_line(l['desc'], l['sign'], l['spt'], str(rev_start))
    rev_row = rev_start

    # COGS
    cogs_lines = [l for l in WP_TEMPLATE_LINES if l['section'] == 'COGS']
    cogs_start = r_idx
    for l in cogs_lines:
        _write_wp_line(l['desc'], l['sign'], l['spt'], str(rev_row))
    cogs_end = r_idx - 1

    gross_row = r_idx
    ws_wp.cell(gross_row, 1, 'LABA KOTOR').font = FONT_BOLD
    for vc in val_col_indices:
        col_let = get_column_letter(vc)
        c = ws_wp.cell(gross_row, vc, f'={col_let}{rev_row}-SUM({col_let}{cogs_start}:{col_let}{cogs_end})')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_TOTAL
    _write_pct_cells(gross_row, str(rev_row))
    r_idx += 2

    # OPEX
    ws_wp.cell(r_idx, 1, 'BEBAN USAHA').font = FONT_SUB
    r_idx += 1
    opex_lines = [l for l in WP_TEMPLATE_LINES if l['section'] == 'OPEX']
    opex_start = r_idx
    for l in opex_lines:
        _write_wp_line(l['desc'], l['sign'], l['spt'], str(rev_row))
    opex_end = r_idx - 1

    opex_tot_row = r_idx
    ws_wp.cell(opex_tot_row, 1, 'TOTAL BEBAN UMUM DAN ADMINISTRASI').font = FONT_BOLD
    for vc in val_col_indices:
        col_let = get_column_letter(vc)
        c = ws_wp.cell(opex_tot_row, vc, f'=SUM({col_let}{opex_start}:{col_let}{opex_end})')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_TOTAL
    _write_pct_cells(opex_tot_row, str(rev_row))
    r_idx += 1

    op_profit_row = r_idx
    ws_wp.cell(op_profit_row, 1, 'Laba / (Rugi) dari operasi').font = FONT_BOLD
    for vc in val_col_indices:
        col_let = get_column_letter(vc)
        c = ws_wp.cell(op_profit_row, vc, f'={col_let}{gross_row}-{col_let}{opex_tot_row}')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
    _write_pct_cells(op_profit_row, str(rev_row))
    r_idx += 2

    # Other Income / Expenses
    other_lines = [l for l in WP_TEMPLATE_LINES if l['section'] == 'OTHER']
    other_start = r_idx
    for l in other_lines:
        _write_wp_line(l['desc'], l['sign'], l['spt'], str(rev_row))
    other_end = r_idx - 1

    other_tot_row = r_idx
    ws_wp.cell(other_tot_row, 1, 'Total Penghasilan / (Beban) Lain-Lain').font = FONT_BOLD
    for vc in val_col_indices:
        col_let = get_column_letter(vc)
        c = ws_wp.cell(other_tot_row, vc, f'=SUM({col_let}{other_start}:{col_let}{other_end})')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_TOTAL
    _write_pct_cells(other_tot_row, str(rev_row))
    r_idx += 1

    ebt_row = r_idx
    ws_wp.cell(ebt_row, 1, 'Laba sebelum Pajak Penghasilan').font = FONT_BOLD
    for vc in val_col_indices:
        col_let = get_column_letter(vc)
        c = ws_wp.cell(ebt_row, vc, f'={col_let}{op_profit_row}+{col_let}{other_tot_row}')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_SUBHDR
    _write_pct_cells(ebt_row, str(rev_row))
    r_idx += 2

    # Fiscal Reconciliation block
    ws_wp.cell(r_idx, 1, 'KOREKSI FISKAL').font = FONT_SUB
    r_idx += 1
    kor_start = r_idx
    bunga_row = row_lookup['Pendapatan Bunga Bank']
    for fc in FISCAL_CORRECTION_LINES:
        lbl = fc['label']
        ws_wp.cell(r_idx, 1, lbl).font = FONT_REG
        if lbl == 'Final':
            ws_wp.cell(r_idx, before_col_idx, f'=IF(SUMIFS(GL!L:L,GL!$N:$N,WP!$A{r_idx})<>0,SUMIFS(GL!L:L,GL!$N:$N,WP!$A{r_idx}),-{before_col_let}{bunga_row})').number_format = ACCT_FMT
            ws_wp.cell(r_idx, after_col_idx, f'=IF(SUMIFS(GL!M:M,GL!$N:$N,WP!$A{r_idx})<>0,SUMIFS(GL!M:M,GL!$N:$N,WP!$A{r_idx}),-{after_col_let}{bunga_row})').number_format = ACCT_FMT
        else:
            ws_wp.cell(r_idx, before_col_idx, f'=SUMIFS(GL!L:L,GL!$N:$N,WP!$A{r_idx})').number_format = ACCT_FMT
            ws_wp.cell(r_idx, after_col_idx, f'=SUMIFS(GL!M:M,GL!$N:$N,WP!$A{r_idx})').number_format = ACCT_FMT
        _write_pct_cells(r_idx, str(rev_row), skip_hist=True)
        ws_wp.cell(r_idx, note_col_idx, fc['type']).font = FONT_REG
        for c in range(1, total_wp_cols + 1):
            ws_wp.cell(r_idx, c).border = BORDER_CELL
        row_lookup[f'KOR_{lbl}'] = r_idx
        r_idx += 1
    kor_end = r_idx - 1

    kor_tot_row = r_idx
    ws_wp.cell(kor_tot_row, 1, 'Koreksi Fiskal').font = FONT_BOLD
    for vc, col_let in ((before_col_idx, before_col_let), (after_col_idx, after_col_let)):
        c = ws_wp.cell(kor_tot_row, vc, f'=SUM({col_let}{kor_start}:{col_let}{kor_end})')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_TOTAL
    _write_pct_cells(kor_tot_row, str(rev_row), skip_hist=True)
    r_idx += 1

    neto_fiskal_row = r_idx
    ws_wp.cell(neto_fiskal_row, 1, 'Penghasilan Neto Fiskal').font = FONT_BOLD
    for vc, col_let in ((before_col_idx, before_col_let), (after_col_idx, after_col_let)):
        c = ws_wp.cell(neto_fiskal_row, vc, f'={col_let}{ebt_row}+{col_let}{kor_tot_row}')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
    _write_pct_cells(neto_fiskal_row, str(rev_row), skip_hist=True)
    r_idx += 1

    pkp_row = r_idx
    ws_wp.cell(pkp_row, 1, 'Pendapatan Kena Pajak (PKP)').font = FONT_BOLD
    for vc, col_let in ((before_col_idx, before_col_let), (after_col_idx, after_col_let)):
        c = ws_wp.cell(pkp_row, vc, f'=IF(({col_let}{ebt_row}+{col_let}{kor_tot_row})<=0,0,ROUNDDOWN(({col_let}{ebt_row}+{col_let}{kor_tot_row}),-3))')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
    _write_pct_cells(pkp_row, str(rev_row), skip_hist=True)
    r_idx += 1

    pph_row = r_idx
    ws_wp.cell(pph_row, 1, 'PPh Terutang (Pasal 31E & 22%)').font = FONT_BOLD
    for vc, col_let in ((before_col_idx, before_col_let), (after_col_idx, after_col_let)):
        formula = (
            f'=IF({col_let}{pkp_row}<=0,0,'
            f'IF(({col_let}{rev_row}+{col_let}{bunga_row})<4800000000,{col_let}{pkp_row}*11%,'
            f'IF(({col_let}{rev_row}+{col_let}{bunga_row})>50000000000,{col_let}{pkp_row}*22%,'
            f'((4800000000/({col_let}{rev_row}+{col_let}{bunga_row})*{col_let}{pkp_row}*11%)+'
            f'({col_let}{pkp_row}-(4800000000/({col_let}{rev_row}+{col_let}{bunga_row}))*{col_let}{pkp_row})*22%))))'
        )
        c = ws_wp.cell(pph_row, vc, formula)
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_SUBHDR
    _write_pct_cells(pph_row, str(rev_row), skip_hist=True)
    r_idx += 2

    pph22_row = r_idx
    ws_wp.cell(pph22_row, 1, '- PPh Pasal 22').font = FONT_REG
    ws_wp.cell(pph22_row, before_col_idx, float(pph_22)).number_format = ACCT_FMT
    ws_wp.cell(pph22_row, after_col_idx, float(pph_22)).number_format = ACCT_FMT
    r_idx += 1

    pph25_row = r_idx
    ws_wp.cell(pph25_row, 1, '- PPh Pasal 25').font = FONT_REG
    ws_wp.cell(pph25_row, before_col_idx, float(pph_25)).number_format = ACCT_FMT
    ws_wp.cell(pph25_row, after_col_idx, float(pph_25)).number_format = ACCT_FMT

    # Link Laba Berjalan in WP back to EBT so BS ties to 0
    lb_row = row_lookup['Laba Berjalan']
    ws_wp.cell(lb_row, before_col_idx, f'={before_col_let}{ebt_row}').number_format = ACCT_FMT
    ws_wp.cell(lb_row, after_col_idx, f'={after_col_let}{ebt_row}').number_format = ACCT_FMT
    _auto_fit(ws_wp)

    # ==========================================================================
    # 6. BS SHEET (Two-Column Balance Sheet)
    # ==========================================================================
    ws_bs['A1'] = '=GL!A1'
    ws_bs['A1'].font = FONT_TITLE
    ws_bs['A2'] = 'LAPORAN POSISI KEUANGAN'
    ws_bs['A2'].font = FONT_SUB
    ws_bs['A3'] = f'Per 31 Desember {fiscal_year}'
    ws_bs['A3'].font = FONT_BOLD
    ws_bs['F5'] = '(Dalam Rupiah)'
    ws_bs['F5'].font = FONT_REG

    ws_bs.cell(6, 1, 'AKTIVA')
    ws_bs.cell(6, 4, 'KEWAJIBAN DAN EKUITAS')
    _style_header_row(ws_bs, 6, 6)
    ws_bs.freeze_panes = 'A7'

    ws_bs.cell(8, 1, 'AKTIVA LANCAR :').font = FONT_BOLD
    ws_bs.cell(8, 4, 'KEWAJIBAN :').font = FONT_BOLD

    l_row = 9
    for cap in BS_LEFT_CURRENT:
        ws_bs.cell(l_row, 2, cap).font = FONT_REG
        c = ws_bs.cell(l_row, 3, f'=SUMIFS(WP!${after_col_let}:${after_col_let},WP!${spt_col_let}:${spt_col_let},BS!B{l_row})')
        c.number_format = ACCT_FMT
        c.font = FONT_REG
        l_row += 1
    bs_lancar_tot = l_row
    ws_bs.cell(bs_lancar_tot, 2, 'Jumlah Aktiva Lancar').font = FONT_BOLD
    c = ws_bs.cell(bs_lancar_tot, 3, f'=SUM(C9:C{bs_lancar_tot - 1})')
    c.font = FONT_BOLD
    c.number_format = ACCT_FMT
    c.border = BORDER_TOTAL

    r_row = 9
    for cap in BS_RIGHT_LIAB:
        ws_bs.cell(r_row, 5, cap).font = FONT_REG
        c = ws_bs.cell(r_row, 6, f'=SUMIFS(WP!${after_col_let}:${after_col_let},WP!${spt_col_let}:${spt_col_let},BS!E{r_row})')
        c.number_format = ACCT_FMT
        c.font = FONT_REG
        r_row += 1
    bs_liab_tot = bs_lancar_tot
    ws_bs.cell(bs_liab_tot, 5, 'Jumlah Kewajiban').font = FONT_BOLD
    c = ws_bs.cell(bs_liab_tot, 6, f'=SUM(F9:F{r_row - 1})')
    c.font = FONT_BOLD
    c.number_format = ACCT_FMT
    c.border = BORDER_TOTAL

    sec2_row = bs_lancar_tot + 2
    ws_bs.cell(sec2_row, 1, 'AKTIVA TETAP :').font = FONT_BOLD
    ws_bs.cell(sec2_row, 4, 'EKUITAS :').font = FONT_BOLD

    l2_start = sec2_row + 1
    l2_row = l2_start
    for cap in BS_LEFT_FIXED:
        ws_bs.cell(l2_row, 2, cap).font = FONT_REG
        c = ws_bs.cell(l2_row, 3, f'=SUMIFS(WP!${after_col_let}:${after_col_let},WP!${spt_col_let}:${spt_col_let},BS!B{l2_row})')
        c.number_format = ACCT_FMT
        c.font = FONT_REG
        l2_row += 1

    r2_start = sec2_row + 1
    r2_row = r2_start
    for cap in BS_RIGHT_EQUITY:
        ws_bs.cell(r2_row, 5, cap).font = FONT_REG
        c = ws_bs.cell(r2_row, 6, f'=SUMIFS(WP!${after_col_let}:${after_col_let},WP!${spt_col_let}:${spt_col_let},BS!E{r2_row})')
        c.number_format = ACCT_FMT
        c.font = FONT_REG
        r2_row += 1

    sec2_tot = max(l2_row, r2_row) + 1
    ws_bs.cell(sec2_tot, 2, 'Jumlah Aktiva Tetap').font = FONT_BOLD
    c_at = ws_bs.cell(sec2_tot, 3, f'=SUM(C{l2_start}:C{l2_row - 1})')
    c_at.font = FONT_BOLD
    c_at.number_format = ACCT_FMT
    c_at.border = BORDER_TOTAL

    ws_bs.cell(sec2_tot, 5, 'Jumlah Ekuitas').font = FONT_BOLD
    c_eq = ws_bs.cell(sec2_tot, 6, f'=SUM(F{r2_start}:F{r2_row - 1})')
    c_eq.font = FONT_BOLD
    c_eq.number_format = ACCT_FMT
    c_eq.border = BORDER_TOTAL

    bs_grand_row = sec2_tot + 2
    ws_bs.cell(bs_grand_row, 1, 'JUMLAH AKTIVA').font = FONT_BOLD
    c_ga = ws_bs.cell(bs_grand_row, 3, f'=C{bs_lancar_tot}+C{sec2_tot}')
    c_ga.font = FONT_BOLD
    c_ga.number_format = ACCT_FMT
    c_ga.fill = FILL_TOTAL
    c_ga.border = BORDER_TOTAL

    ws_bs.cell(bs_grand_row, 4, 'JUMLAH KEWAJIBAN DAN EKUITAS').font = FONT_BOLD
    c_gp = ws_bs.cell(bs_grand_row, 6, f'=F{bs_liab_tot}+F{sec2_tot}')
    c_gp.font = FONT_BOLD
    c_gp.number_format = ACCT_FMT
    c_gp.fill = FILL_TOTAL
    c_gp.border = BORDER_TOTAL

    bs_check_row = bs_grand_row + 2
    ws_bs.cell(bs_check_row, 1, 'Selisih Neraca (Aktiva - Pasiva)').font = FONT_BOLD
    ws_bs.cell(bs_check_row, 3, f'=C{bs_grand_row}-F{bs_grand_row}').number_format = ACCT_FMT
    _auto_fit(ws_bs)

    # ==========================================================================
    # 7. PL SHEET (Profit & Loss with Fiscal Reconciliation)
    # ==========================================================================
    ws_pl['A1'] = '=BS!A1'
    ws_pl['A1'].font = FONT_TITLE
    ws_pl['A2'] = 'LAPORAN LABA RUGI'
    ws_pl['A2'].font = FONT_SUB
    ws_pl['A3'] = f'Untuk periode yang berakhir pada 31 Desember {fiscal_year}'
    ws_pl['A3'].font = FONT_BOLD
    ws_pl['E5'] = '(Dalam Rupiah)'

    ws_pl.cell(6, 1, 'KETERANGAN')
    ws_pl.cell(6, 2, 'KOMERSIAL')
    ws_pl.cell(6, 3, 'KOREKSI FISKAL (BEDA TETAP)')
    ws_pl.cell(6, 4, 'KOREKSI FISKAL (BEDA WAKTU)')
    ws_pl.cell(6, 5, 'FISKAL')
    _style_header_row(ws_pl, 6, 5)
    ws_pl.freeze_panes = 'A7'

    ws_pl.cell(9, 1, 'Penjualan').font = FONT_BOLD
    ws_pl.cell(9, 2, f'=SUMIFS(WP!${after_col_let}:${after_col_let},WP!${spt_col_let}:${spt_col_let},PL!A9)').number_format = ACCT_FMT
    ws_pl.cell(9, 3, 0).number_format = ACCT_FMT
    ws_pl.cell(9, 4, 0).number_format = ACCT_FMT
    ws_pl.cell(9, 5, '=B9+C9+D9').number_format = ACCT_FMT

    ws_pl.cell(11, 1, 'Harga Pokok Penjualan').font = FONT_BOLD
    ws_pl.cell(11, 2, f'=SUMIFS(WP!${after_col_let}:${after_col_let},WP!${spt_col_let}:${spt_col_let},PL!A11)').number_format = ACCT_FMT
    ws_pl.cell(11, 3, 0).number_format = ACCT_FMT
    ws_pl.cell(11, 4, 0).number_format = ACCT_FMT
    ws_pl.cell(11, 5, '=B11-C11-D11').number_format = ACCT_FMT

    ws_pl.cell(13, 1, 'LABA KOTOR').font = FONT_BOLD
    ws_pl.cell(13, 2, '=B9-B11').number_format = ACCT_FMT
    ws_pl.cell(13, 5, '=E9-E11').number_format = ACCT_FMT
    for c in (1, 2, 5):
        ws_pl.cell(13, c).fill = FILL_TOTAL
        ws_pl.cell(13, c).font = FONT_BOLD

    ws_pl.cell(15, 1, 'BEBAN OPERASIONAL').font = FONT_SUB
    pl_r = 16
    opex_pl_start = pl_r
    for cap in PL_OPEX_CAPTIONS:
        ws_pl.cell(pl_r, 1, cap).font = FONT_REG
        ws_pl.cell(pl_r, 2, f'=SUMIFS(WP!${after_col_let}:${after_col_let},WP!${spt_col_let}:${spt_col_let},PL!A{pl_r})').number_format = ACCT_FMT
        if cap == 'Beban Penyusutan Aset Tetap':
            kor_depr_r = row_lookup['KOR_Penyusutan']
            ws_pl.cell(pl_r, 3, 0).number_format = ACCT_FMT
            ws_pl.cell(pl_r, 4, f'=-WP!{after_col_let}{kor_depr_r}').number_format = ACCT_FMT
        elif cap == 'Beban Umum dan Administrasi Lain':
            bt_rows = [row_lookup[f'KOR_{fc["label"]}'] for fc in FISCAL_CORRECTION_LINES if fc['type'] == 'Beda Tetap' and fc['label'] != 'Final']
            bt_expr = '+'.join(f'WP!{after_col_let}{x}' for x in bt_rows)
            ws_pl.cell(pl_r, 3, f'=-({bt_expr})' if bt_expr else 0).number_format = ACCT_FMT
            ws_pl.cell(pl_r, 4, 0).number_format = ACCT_FMT
        else:
            ws_pl.cell(pl_r, 3, 0).number_format = ACCT_FMT
            ws_pl.cell(pl_r, 4, 0).number_format = ACCT_FMT
        ws_pl.cell(pl_r, 5, f'=B{pl_r}-C{pl_r}-D{pl_r}').number_format = ACCT_FMT
        pl_r += 1
    opex_pl_end = pl_r - 1

    pl_opex_tot = pl_r
    ws_pl.cell(pl_opex_tot, 1, 'JUMLAH BEBAN OPERASIONAL').font = FONT_BOLD
    for c_idx, col_let in ((2, 'B'), (3, 'C'), (4, 'D'), (5, 'E')):
        c = ws_pl.cell(pl_opex_tot, c_idx, f'=SUM({col_let}{opex_pl_start}:{col_let}{opex_pl_end})')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_TOTAL
    pl_r += 2

    pl_op_profit = pl_r
    ws_pl.cell(pl_op_profit, 1, 'LABA (RUGI) OPERASI').font = FONT_BOLD
    ws_pl.cell(pl_op_profit, 2, f'=B13-B{pl_opex_tot}').number_format = ACCT_FMT
    ws_pl.cell(pl_op_profit, 5, f'=E13-E{pl_opex_tot}').number_format = ACCT_FMT
    pl_r += 2

    ws_pl.cell(pl_r, 1, 'PENDAPATAN (BEBAN) DILUAR USAHA :').font = FONT_SUB
    pl_r += 1
    other_pl_start = pl_r
    for cap in PL_OTHER_CAPTIONS:
        ws_pl.cell(pl_r, 1, cap).font = FONT_REG
        ws_pl.cell(pl_r, 2, f'=SUMIFS(WP!${after_col_let}:${after_col_let},WP!${spt_col_let}:${spt_col_let},PL!A{pl_r})').number_format = ACCT_FMT
        if cap == 'Pendapatan Bunga Bank':
            kor_final_r = row_lookup['KOR_Final']
            ws_pl.cell(pl_r, 3, f'=WP!{after_col_let}{kor_final_r}').number_format = ACCT_FMT
        else:
            ws_pl.cell(pl_r, 3, 0).number_format = ACCT_FMT
        ws_pl.cell(pl_r, 4, 0).number_format = ACCT_FMT
        ws_pl.cell(pl_r, 5, f'=B{pl_r}+C{pl_r}+D{pl_r}').number_format = ACCT_FMT
        pl_r += 1
    other_pl_end = pl_r - 1

    pl_other_tot = pl_r
    ws_pl.cell(pl_other_tot, 1, 'JUMLAH PENDAPATAN (BEBAN) DILUAR USAHA').font = FONT_BOLD
    for c_idx, col_let in ((2, 'B'), (3, 'C'), (4, 'D'), (5, 'E')):
        c = ws_pl.cell(pl_other_tot, c_idx, f'=SUM({col_let}{other_pl_start}:{col_let}{other_pl_end})')
        c.font = FONT_BOLD
        c.number_format = ACCT_FMT
        c.fill = FILL_TOTAL
    pl_r += 2

    pl_ebt_row = pl_r
    ws_pl.cell(pl_ebt_row, 1, 'LABA (RUGI) BERSIH SEBELUM PAJAK PENGHASILAN').font = FONT_BOLD
    ws_pl.cell(pl_ebt_row, 2, f'=B{pl_op_profit}+B{pl_other_tot}').number_format = ACCT_FMT
    ws_pl.cell(pl_ebt_row, 5, f'=E{pl_op_profit}+E{pl_other_tot}').number_format = ACCT_FMT
    for c in (1, 2, 5):
        ws_pl.cell(pl_ebt_row, c).fill = FILL_SUBHDR
        ws_pl.cell(pl_ebt_row, c).font = FONT_BOLD
    pl_r += 2

    ws_pl.cell(pl_r, 1, 'PPh Terutang').font = FONT_BOLD
    ws_pl.cell(pl_r, 5, f'=WP!{after_col_let}{pph_row}').number_format = ACCT_FMT
    pl_r += 1
    ws_pl.cell(pl_r, 1, 'Kredit Pajak - PPh Pasal 22').font = FONT_REG
    ws_pl.cell(pl_r, 5, f'=-WP!{after_col_let}{pph22_row}').number_format = ACCT_FMT
    pl_r += 1
    ws_pl.cell(pl_r, 1, 'Kredit Pajak - PPh Pasal 25').font = FONT_REG
    ws_pl.cell(pl_r, 5, f'=-WP!{after_col_let}{pph25_row}').number_format = ACCT_FMT
    pl_r += 1
    ws_pl.cell(pl_r, 1, 'PPh Kurang Bayar / (Lebih Bayar)').font = FONT_BOLD
    ws_pl.cell(pl_r, 5, f'=SUM(E{pl_r - 3}:E{pl_r - 1})').number_format = ACCT_FMT
    pl_r += 2

    pl_tie_row = pl_r
    ws_pl.cell(pl_tie_row, 1, 'Tie-Out Check (PL Fiskal - WP Neto Fiskal)').font = FONT_BOLD
    ws_pl.cell(pl_tie_row, 5, f'=E{pl_ebt_row}-WP!{after_col_let}{neto_fiskal_row}').number_format = ACCT_FMT
    _auto_fit(ws_pl)

    # ==========================================================================
    # 1. STATUS SHEET (Reconciliation Dashboard)
    # ==========================================================================
    ws_status['A1'] = company
    ws_status['A1'].font = FONT_TITLE
    ws_status['A2'] = f'SPT 1771 Pipeline Status & Reconciliation Checks (Tahun Pajak {fiscal_year})'
    ws_status['A2'].font = FONT_SUB
    ws_status['A3'] = f'Generated: {now_str}'
    ws_status['A3'].font = FONT_REG

    st_headers = ['Process / Check', 'Status', 'Timestamp', 'Row Count', 'Variance / Value']
    for c_idx, h in enumerate(st_headers, 1):
        ws_status.cell(5, c_idx, h)
    _style_header_row(ws_status, 5, len(st_headers))
    ws_status.freeze_panes = 'A6'

    checks = [
        ('1. GL Balance Check (Debet - Kredit)', f'=GL!J5', len(gl_rows)),
        ('2. FA Depreciation Sync (FA vs GL Auto-FA)', f'=FA!N{fa_tot_row}-SUMIFS(GL!H:H,GL!F:F,"Auto-FA")' if fa_assets else 0, len(fa_assets)),
        ('3. TB Opening Balance Check (Sum Saldo Awal)', f'=TB!D{tb_tot_row}', len(tb_rows)),
        ('4. TB Mutation Check (Debit - Kredit)', f'=TB!E{tb_tot_row}-TB!F{tb_tot_row}', len(tb_rows)),
        ('5. TB Ending Balance Check (After AJE)', f'=TB!I{tb_tot_row}', len(tb_rows)),
        ('6. WP Balance Sheet Check (Aset - Pasiva)', f'=WP!{after_col_let}{wp_bs_diff_row}', len(WP_TEMPLATE_LINES)),
        ('7. BS Aktiva vs Pasiva Check', f'=BS!C{bs_check_row}', len(BS_LEFT_CURRENT) + len(BS_LEFT_FIXED)),
        ('8. PL Commercial vs Fiscal Tie-Out', f'=PL!E{pl_tie_row}', len(PL_OPEX_CAPTIONS) + len(PL_OTHER_CAPTIONS)),
    ]

    for idx, (label, formula_val, r_count) in enumerate(checks):
        r = 6 + idx
        ws_status.cell(r, 1, label).font = FONT_BOLD
        c_stat = ws_status.cell(r, 2, f'=IF(ABS(E{r})<1,"OK","WARNING")')
        c_stat.font = FONT_BOLD
        c_stat.alignment = Alignment(horizontal='center')
        c_stat.fill = FILL_OK
        ws_status.cell(r, 3, now_str).font = FONT_REG
        ws_status.cell(r, 4, r_count).number_format = '#,##0'
        c_val = ws_status.cell(r, 5, formula_val)
        c_val.number_format = ACCT_FMT
        c_val.font = FONT_REG
        for c in range(1, 6):
            ws_status.cell(r, c).border = BORDER_CELL

    _auto_fit(ws_status)
    apply_calibri_12_workbook(wb)

    buf = BytesIO()
    wb.save(buf)
    data = buf.getvalue()
    wb.close()
    return data
