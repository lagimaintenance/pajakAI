"""3-Sheet Formula-Linked Excel Exporter for Rekap SPT Masa (CoreTax 2025+ & Legacy <=2024).

Exports ONLY these 3 sheets in exact order:
1. PPN
2. PPh Unifikasi
3. PPh 21
"""
from __future__ import annotations

from io import BytesIO
from typing import Any, Dict, List

from openpyxl import Workbook
from openpyxl.styles import Alignment
from openpyxl.utils import get_column_letter

from excel_styles import (
    ACCT_FMT,
    BORDER_DATA,
    BORDER_HEADER,
    BORDER_TOTAL,
    FILL_HEADER,
    FILL_SECTION,
    FILL_TOTAL,
    FONT_DATA,
    FONT_HEADER,
    FONT_SECTION,
    FONT_SUBTITLE,
    FONT_TITLE,
    FONT_TOTAL,
    apply_calibri_12_workbook,
    auto_fit_columns,
)

MONTH_NAMES_ID = [
    'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
    'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER',
]


def _style_range_header(ws, r1: int, r2: int, c1: int, c2: int) -> None:
    for r in range(r1, r2 + 1):
        ws.row_dimensions[r].height = 24
        for c in range(c1, c2 + 1):
            cell = ws.cell(r, c)
            cell.font = FONT_HEADER
            cell.fill = FILL_HEADER
            cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
            cell.border = BORDER_HEADER


def _sum_every_n(row_num: int, start_col: int, count: int, step: int) -> str:
    refs = [f'{get_column_letter(start_col + i * step)}{row_num}' for i in range(count)]
    return f'=SUM({",".join(refs)})'


def _build_coretax_ppn(ws, nama_wp: str, tahun: int, months: Dict[int, Dict[str, Any]]) -> None:
    ws['A1'] = 'REKAP PPN'
    ws['A1'].font = FONT_TITLE
    ws['A2'] = nama_wp
    ws['A2'].font = FONT_SUBTITLE
    ws['A3'] = f'TAHUN PAJAK {tahun}'
    ws['A3'].font = FONT_SUBTITLE

    ws.cell(5, 1, 'Kode')
    ws.cell(5, 2, 'Uraian')
    ws.merge_cells(start_row=5, start_column=1, end_row=6, end_column=1)
    ws.merge_cells(start_row=5, start_column=2, end_row=6, end_column=2)

    for m in range(1, 13):
        c_dpp = 3 + (m - 1) * 2
        c_ppn = c_dpp + 1
        rec = months.get(m)
        status = rec['meta']['status_code'] if rec else 'P0'
        ws.cell(5, c_dpp, f'{MONTH_NAMES_ID[m - 1]} {tahun} - {status}')
        ws.merge_cells(start_row=5, start_column=c_dpp, end_row=5, end_column=c_ppn)
        ws.cell(6, c_dpp, 'DPP')
        ws.cell(6, c_ppn, 'PPN')

    tot_dpp_col = 27
    tot_ppn_col = 28
    ws.cell(5, tot_dpp_col, 'TOTAL')
    ws.merge_cells(start_row=5, start_column=tot_dpp_col, end_row=5, end_column=tot_ppn_col)
    ws.cell(6, tot_dpp_col, 'DPP')
    ws.cell(6, tot_ppn_col, 'PPN')
    _style_range_header(ws, 5, 6, 1, 28)
    ws.freeze_panes = 'C7'

    rows_spec = [
        ('SEC', 'I. PENYERAHAN BARANG DAN JASA'),
        ('I.A.1', 'Ekspor BKP/BKP Tidak Berwujud/JKP'),
        ('I.A.2', 'Dipungut sendiri DPP Nilai Lain/Besaran Tertentu (Kode 04 & 05)'),
        ('I.A.3', 'Turis sesuai Pasal 16E UU PPN (Kode 06)'),
        ('I.A.4', 'Dipungut sendiri lainnya (Kode 01, 09, 10)'),
        ('I.A.5', 'Dipungut sendiri digunggung'),
        ('I.A.6', 'Pemungut PPN (Kode 02 & 03)'),
        ('I.A.7', 'Fasilitas Tidak Dipungut (Kode 07)'),
        ('I.A.8', 'Fasilitas Dibebaskan (Kode 08)'),
        ('I.A.9', 'Fasilitas Digunggung'),
        ('SUM_IA', 'Jumlah I.A (I.A.1 s.d I.A.9)'),
        ('I.B', 'Penyerahan yang tidak terutang PPN'),
        ('SUM_IC', 'Jumlah seluruh penyerahan (I.A + I.B)'),
        ('SEC', 'II. PEROLEHAN BARANG DAN JASA'),
        ('II.A', 'Impor / Luar Daerah Pabean (PM dapat dikreditkan)'),
        ('II.B', 'Dalam negeri DPP Nilai Lain (Kode 04 & 05)'),
        ('II.C', 'Dalam negeri lainnya (Kode 01, 09, 10)'),
        ('II.D', 'Sebagai Pemungut PPN (Kode 02 & 03)'),
        ('II.E', 'Kompensasi kelebihan Pajak Masukan'),
        ('II.F', 'Penghitungan kembali Pajak Masukan'),
        ('SUM_IIG', 'Jumlah PM dapat diperhitungkan (II.A s.d II.F)'),
        ('II.H', 'PM tidak dikreditkan / mendapat fasilitas'),
        ('II.I', 'Digunggung & tidak terutang PPN'),
        ('SUM_IIJ', 'Jumlah perolehan (II.A s.d II.D + II.H + II.I)'),
        ('SEC', 'III. PENGHITUNGAN PPN KURANG BAYAR / LEBIH BAYAR'),
        ('III.A', 'Pajak Keluaran dipungut sendiri (I.A.2 s.d I.A.5)'),
        ('III.B', 'PPN disetor dimuka dalam Masa Pajak yang sama'),
        ('III.C', 'PM dapat diperhitungkan (II.G)'),
        ('III.D', 'Kelebihan pemungutan PPN oleh Pemungut PPN'),
        ('III.E', 'PPN Kurang atau (Lebih) Bayar (III.A - III.B - III.C - III.D)'),
        ('III.F', 'PPN KB/(LB) pada SPT yang dibetulkan sebelumnya'),
        ('III.G', 'PPN KB/(LB) karena pembetulan (III.E - III.F)'),
        ('III.H_1', 'Diminta untuk: 1. Dikompensasikan'),
        ('III.H_2', 'Diminta untuk: 2. Pengembalian pendahuluan'),
        ('III.H_3', 'Diminta untuk: 3. Pemeriksaan'),
        ('SEC', 'SANITY CHECK (PPN 11%)'),
        ('SC_SPT', 'PPN SPT (I.A.2 + I.A.4 PPN)'),
        ('SC_11', 'PPN 11% ((I.A.2 + I.A.4 DPP) * 11%)'),
        ('SC_DIFF', 'Selisih (PPN SPT - PPN 11%)'),
    ]

    row_map: Dict[str, int] = {}
    r = 7
    for code, label in rows_spec:
        if code == 'SEC':
            ws.cell(r, 1, label).font = FONT_SECTION
            for c in range(1, 29):
                ws.cell(r, c).fill = FILL_SECTION
                ws.cell(r, c).border = BORDER_DATA
            r += 1
            continue

        row_map[code] = r
        is_total = code.startswith('SUM_') or code in ('III.A', 'III.C', 'III.E', 'III.G', 'SC_DIFF')
        ws.cell(r, 1, code if not code.startswith(('SUM_', 'SC_')) else '').font = FONT_TOTAL if is_total else FONT_DATA
        ws.cell(r, 2, label).font = FONT_TOTAL if is_total else FONT_DATA

        for m in range(1, 13):
            c_dpp = 3 + (m - 1) * 2
            c_ppn = c_dpp + 1
            d_let = get_column_letter(c_dpp)
            p_let = get_column_letter(c_ppn)
            d = (months.get(m) or {}).get('data') or {}

            if code in ('I.A.1', 'I.A.2', 'I.A.3', 'I.A.4', 'I.A.5', 'I.A.6', 'I.A.7', 'I.A.8', 'I.A.9', 'I.B',
                        'II.A', 'II.B', 'II.C', 'II.D', 'II.E', 'II.F', 'II.H', 'II.I'):
                item = d.get(code) or {}
                ws.cell(r, c_dpp, float(item.get('dpp', 0.0)))
                ws.cell(r, c_ppn, float(item.get('ppn', 0.0)))
            elif code == 'SUM_IA':
                ws.cell(r, c_dpp, f'=SUM({d_let}{row_map["I.A.1"]}:{d_let}{row_map["I.A.9"]})')
                ws.cell(r, c_ppn, f'=SUM({p_let}{row_map["I.A.1"]}:{p_let}{row_map["I.A.9"]})')
            elif code == 'SUM_IC':
                ws.cell(r, c_dpp, f'={d_let}{row_map["SUM_IA"]}+{d_let}{row_map["I.B"]}')
                ws.cell(r, c_ppn, f'={p_let}{row_map["SUM_IA"]}+{p_let}{row_map["I.B"]}')
            elif code == 'SUM_IIG':
                ws.cell(r, c_dpp, f'=SUM({d_let}{row_map["II.A"]}:{d_let}{row_map["II.D"]})')
                ws.cell(r, c_ppn, f'=SUM({p_let}{row_map["II.A"]}:{p_let}{row_map["II.F"]})')
            elif code == 'SUM_IIJ':
                ws.cell(r, c_dpp, f'=SUM({d_let}{row_map["II.A"]}:{d_let}{row_map["II.D"]})+SUM({d_let}{row_map["II.H"]}:{d_let}{row_map["II.I"]})')
                ws.cell(r, c_ppn, f'=SUM({p_let}{row_map["II.A"]}:{p_let}{row_map["II.D"]})+SUM({p_let}{row_map["II.H"]}:{p_let}{row_map["II.I"]})')
            elif code == 'III.A':
                ws.cell(r, c_ppn, f'=SUM({p_let}{row_map["I.A.2"]}:{p_let}{row_map["I.A.5"]})')
            elif code in ('III.B', 'III.D', 'III.F'):
                ws.cell(r, c_ppn, float(d.get(code, 0.0)))
            elif code == 'III.C':
                ws.cell(r, c_ppn, f'={p_let}{row_map["SUM_IIG"]}')
            elif code == 'III.E':
                ws.cell(r, c_ppn, f'={p_let}{row_map["III.A"]}-{p_let}{row_map["III.B"]}-{p_let}{row_map["III.C"]}-{p_let}{row_map["III.D"]}')
            elif code == 'III.G':
                ws.cell(r, c_ppn, f'={p_let}{row_map["III.E"]}-{p_let}{row_map["III.F"]}')
            elif code in ('III.H_1', 'III.H_2', 'III.H_3'):
                ws.cell(r, c_ppn, str(d.get(code, '')))
            elif code == 'SC_SPT':
                ws.cell(r, c_ppn, f'={p_let}{row_map["I.A.2"]}+{p_let}{row_map["I.A.4"]}')
            elif code == 'SC_11':
                ws.cell(r, c_ppn, f'=({d_let}{row_map["I.A.2"]}+{d_let}{row_map["I.A.4"]})*11%')
            elif code == 'SC_DIFF':
                ws.cell(r, c_ppn, f'={p_let}{row_map["SC_SPT"]}-{p_let}{row_map["SC_11"]}')

        if not code.startswith('III.H_'):
            ws.cell(r, tot_dpp_col, _sum_every_n(r, 3, 12, 2))
            ws.cell(r, tot_ppn_col, _sum_every_n(r, 4, 12, 2))

        for c in range(1, 29):
            cell = ws.cell(r, c)
            cell.font = FONT_TOTAL if is_total else FONT_DATA
            cell.border = BORDER_TOTAL if is_total else BORDER_DATA
            if is_total:
                cell.fill = FILL_TOTAL
            if c >= 3 and not code.startswith('III.H_'):
                cell.number_format = ACCT_FMT
        r += 1

    auto_fit_columns(ws)


def _build_coretax_unifikasi(ws, nama_wp: str, tahun: int, months: Dict[int, Dict[str, Any]]) -> None:
    ws['A1'] = 'REKAP PPh UNIFIKASI (CORETAX)'
    ws['A1'].font = FONT_TITLE
    ws['A2'] = nama_wp
    ws['A2'].font = FONT_SUBTITLE
    ws['A3'] = f'TAHUN PAJAK {tahun}'
    ws['A3'].font = FONT_SUBTITLE

    ws.cell(5, 1, 'No')
    ws.cell(5, 2, 'Detil / Pasal')
    ws.merge_cells('A5:A6')
    ws.merge_cells('B5:B6')

    sub_headers = [
        'PPh Setor Sendiri',
        'Pemotongan / Pemungutan PPh',
        'PPh DTP',
        'Jumlah PPh Harus Disetor',
        'PPh Disetor SPT Dibetulkan',
        'Kurang/(Lebih) Setor Pembetulan',
    ]
    for m in range(1, 14):
        start_c = 3 + (m - 1) * 6
        title = f'{MONTH_NAMES_ID[m - 1]} {tahun}' if m <= 12 else 'TOTAL'
        if m <= 12 and m in months:
            title += f" - {months[m]['meta']['status_code']}"
        ws.cell(5, start_c, title)
        ws.merge_cells(start_row=5, start_column=start_c, end_row=5, end_column=start_c + 5)
        for s_i, sh in enumerate(sub_headers):
            ws.cell(6, start_c + s_i, sh)

    total_cols = 2 + 13 * 6
    _style_range_header(ws, 5, 6, 1, total_cols)
    ws.freeze_panes = 'C7'

    pasal_rows = [
        ('1', 'PPh Pasal 4 ayat (2)'),
        ('2', 'PPh Pasal 15'),
        ('3', 'PPh Pasal 22'),
        ('4', 'PPh Pasal 23'),
        ('5', 'PPh Pasal 26'),
    ]
    r = 7
    start_r = r
    for key, label in pasal_rows:
        ws.cell(r, 1, int(key))
        ws.cell(r, 2, label)
        for m in range(1, 13):
            sc = 3 + (m - 1) * 6
            vals = ((months.get(m) or {}).get('data') or {}).get('rows', {}).get(key, [0.0] * 6)
            c1, c2, c3, c4, c5, c6 = [get_column_letter(sc + i) for i in range(6)]
            ws.cell(r, sc + 0, float(vals[0] if len(vals) > 0 else 0.0))
            ws.cell(r, sc + 1, float(vals[1] if len(vals) > 1 else 0.0))
            ws.cell(r, sc + 2, float(vals[2] if len(vals) > 2 else 0.0))
            ws.cell(r, sc + 3, f'={c1}{r}+{c2}{r}-{c3}{r}')
            ws.cell(r, sc + 4, float(vals[4] if len(vals) > 4 else 0.0))
            ws.cell(r, sc + 5, f'={c4}{r}-{c5}{r}')
        tot_sc = 3 + 12 * 6
        for i in range(6):
            ws.cell(r, tot_sc + i, _sum_every_n(r, 3 + i, 12, 6))

        for c in range(1, total_cols + 1):
            cell = ws.cell(r, c)
            cell.font = FONT_DATA
            cell.border = BORDER_DATA
            if c >= 3:
                cell.number_format = ACCT_FMT
        r += 1

    # Row 6: Total Pajak Penghasilan
    tot_r = r
    ws.cell(tot_r, 1, 6)
    ws.cell(tot_r, 2, 'Total Pajak Penghasilan')
    for c in range(3, total_cols + 1):
        col_let = get_column_letter(c)
        ws.cell(tot_r, c, f'=SUM({col_let}{start_r}:{col_let}{tot_r - 1})')
    for c in range(1, total_cols + 1):
        cell = ws.cell(tot_r, c)
        cell.font = FONT_TOTAL
        cell.fill = FILL_TOTAL
        cell.border = BORDER_TOTAL
        if c >= 3:
            cell.number_format = ACCT_FMT

    # Bottom Payment Block
    pay_r = tot_r + 2
    for offset, lbl in enumerate(('NTPN', 'Tanggal Setor', 'Nominal Setor', 'Selisih')):
        rr = pay_r + offset
        ws.cell(rr, 2, lbl).font = FONT_TOTAL if lbl == 'Selisih' else FONT_DATA
        for m in range(1, 13):
            sc = 3 + (m - 1) * 6
            pays = ((months.get(m) or {}).get('data') or {}).get('payments') or []
            p0 = pays[0] if pays else {}
            if lbl == 'NTPN':
                ws.cell(rr, sc, str(p0.get('ntpn', '')))
            elif lbl == 'Tanggal Setor':
                ws.cell(rr, sc, str(p0.get('tanggal', '')))
            elif lbl == 'Nominal Setor':
                nom = sum(float(x.get('nominal', 0.0)) for x in pays)
                ws.cell(rr, sc, nom).number_format = ACCT_FMT
            elif lbl == 'Selisih':
                harus_col = get_column_letter(sc + 3)
                nom_col = get_column_letter(sc)
                c = ws.cell(rr, sc, f'={harus_col}{tot_r}-{nom_col}{pay_r + 2}')
                c.number_format = ACCT_FMT
                c.font = FONT_TOTAL
        for c in range(1, total_cols + 1):
            ws.cell(rr, c).border = BORDER_DATA

    auto_fit_columns(ws)


def _build_coretax_pph21(ws, nama_wp: str, tahun: int, months: Dict[int, Dict[str, Any]]) -> None:
    ws['A1'] = 'REKAP PPh PASAL 21 & 26 (CORETAX)'
    ws['A1'].font = FONT_TITLE
    ws['A2'] = nama_wp
    ws['A2'].font = FONT_SUBTITLE
    ws['A3'] = f'TAHUN PAJAK {tahun}'
    ws['A3'].font = FONT_SUBTITLE

    ws.cell(5, 1, 'No')
    ws.cell(5, 2, 'Uraian')
    ws.cell(5, 3, 'KAP-KJS')
    for m in range(1, 13):
        rec = months.get(m)
        st = f" ({rec['meta']['status_code']})" if rec else ''
        ws.cell(5, 3 + m, f'{MONTH_NAMES_ID[m - 1]} {tahun}{st}')
    ws.cell(5, 16, 'TOTAL')
    _style_range_header(ws, 5, 5, 1, 16)
    ws.freeze_panes = 'D6'

    spec = [
        ('SEC', 'B. PAJAK PENGHASILAN PASAL 21', ''),
        ('SEC', 'I. Pajak Penghasilan Pasal 21 yang Dilakukan Pemotongan', ''),
        ('B_1', '1. PPh Pasal 21 yang Dipotong', '411121-100'),
        ('B_2', '2. Kelebihan Penyetoran dari Masa Pajak Sebelumnya', ''),
        ('B_3', '3. Pembayaran dengan SP2D', ''),
        ('B_4', '4. Kurang / (Lebih) Disetor (1 - 2 - 3)', ''),
        ('B_5', '5. Kurang / (Lebih) Disetor pada SPT yang Dibetulkan', ''),
        ('B_6', '6. Kurang / (Lebih) Disetor Karena Pembetulan (4 - 5)', ''),
        ('SEC', 'II. Pajak Penghasilan Pasal 21 Ditanggung Pemerintah', ''),
        ('B_DTP', '1. PPh Pasal 21 Ditanggung Pemerintah', '411121-100'),
        ('SEC', 'C. PAJAK PENGHASILAN PASAL 26', ''),
        ('SEC', 'I. Pajak Penghasilan Pasal 26 yang Dilakukan Pemotongan', ''),
        ('C_1', '1. PPh Pasal 26 yang Dipotong', '411127-100'),
        ('C_2', '2. Kelebihan Penyetoran dari Masa Pajak Sebelumnya', ''),
        ('C_3', '3. Pembayaran dengan SP2D', ''),
        ('C_4', '4. Kurang / (Lebih) Disetor (1 - 2 - 3)', ''),
        ('C_5', '5. Kurang / (Lebih) Disetor pada SPT yang Dibetulkan', ''),
        ('C_6', '6. Kurang / (Lebih) Disetor Karena Pembetulan (4 - 5)', ''),
        ('SEC', 'II. Pajak Penghasilan Pasal 26 Ditanggung Pemerintah', ''),
        ('C_DTP', '1. PPh Pasal 26 Ditanggung Pemerintah', '411127-100'),
    ]

    r = 6
    rmap: Dict[str, int] = {}
    for key, label, kjs in spec:
        if key == 'SEC':
            ws.cell(r, 2, label).font = FONT_SECTION
            for c in range(1, 17):
                ws.cell(r, c).fill = FILL_SECTION
                ws.cell(r, c).border = BORDER_DATA
            r += 1
            continue

        rmap[key] = r
        is_tot = key in ('B_4', 'B_6', 'C_4', 'C_6')
        no_part = label.split('.', 1)[0]
        ws.cell(r, 1, int(no_part) if no_part.isdigit() else '')
        ws.cell(r, 2, label)
        ws.cell(r, 3, kjs)

        for m in range(1, 13):
            col = 3 + m
            col_let = get_column_letter(col)
            d = (months.get(m) or {}).get('data') or {}
            sec = key[0]
            if key in ('B_4', 'C_4'):
                ws.cell(r, col, f'={col_let}{rmap[f"{sec}_1"]}-{col_let}{rmap[f"{sec}_2"]}-{col_let}{rmap[f"{sec}_3"]}')
            elif key in ('B_6', 'C_6'):
                ws.cell(r, col, f'={col_let}{rmap[f"{sec}_4"]}-{col_let}{rmap[f"{sec}_5"]}')
            else:
                ws.cell(r, col, float(d.get(key, 0.0)))

        ws.cell(r, 16, f'=SUM(D{r}:O{r})')
        for c in range(1, 17):
            cell = ws.cell(r, c)
            cell.font = FONT_TOTAL if is_tot else FONT_DATA
            cell.border = BORDER_TOTAL if is_tot else BORDER_DATA
            if is_tot:
                cell.fill = FILL_TOTAL
            if c >= 4:
                cell.number_format = ACCT_FMT
        r += 1

    r += 1
    for lbl, field in (('NTPN', 'ntpn'), ('Tanggal Setor', 'tanggal_setor')):
        ws.cell(r, 2, lbl).font = FONT_TOTAL
        for m in range(1, 13):
            d = (months.get(m) or {}).get('data') or {}
            ws.cell(r, 3 + m, str(d.get(field, '')))
        for c in range(1, 17):
            ws.cell(r, c).border = BORDER_DATA
        r += 1

    auto_fit_columns(ws)


def _build_legacy_ppn(ws, nama_wp: str, tahun: int, months: Dict[int, Dict[str, Any]]) -> None:
    ws['A1'] = 'REKAP PPN (FORMULIR 1111 + 1111 AB)'
    ws['A1'].font = FONT_TITLE
    ws['A2'] = nama_wp
    ws['A2'].font = FONT_SUBTITLE
    ws['A3'] = f'TAHUN PAJAK {tahun}'
    ws['A3'].font = FONT_SUBTITLE

    ws.cell(5, 1, 'Kode')
    ws.cell(5, 2, 'Uraian')
    ws.merge_cells('A5:A6')
    ws.merge_cells('B5:B6')
    for m in range(1, 13):
        c_dpp = 3 + (m - 1) * 2
        rec = months.get(m)
        pb = f"PB {rec['meta']['pembetulan']}" if rec else 'PB 0'
        ws.cell(5, c_dpp, f'{MONTH_NAMES_ID[m - 1]} {tahun} - {pb}')
        ws.merge_cells(start_row=5, start_column=c_dpp, end_row=5, end_column=c_dpp + 1)
        ws.cell(6, c_dpp, 'DPP')
        ws.cell(6, c_dpp + 1, 'PPN')
    ws.cell(5, 27, 'TOTAL')
    ws.merge_cells('AA5:AB5')
    ws.cell(6, 27, 'DPP')
    ws.cell(6, 28, 'PPN')
    _style_range_header(ws, 5, 6, 1, 28)
    ws.freeze_panes = 'C7'

    spec = [
        ('SEC', 'I. PENYERAHAN BARANG DAN JASA (INDUK 1111)'),
        ('I.A.1', 'Ekspor'),
        ('I.A.2', 'Penyerahan yang PPN-nya harus dipungut sendiri'),
        ('I.A.3', 'Penyerahan yang PPN-nya dipungut oleh Pemungut PPN'),
        ('I.A.4', 'Penyerahan yang PPN-nya tidak dipungut'),
        ('I.A.5', 'Penyerahan yang dibebaskan dari pengenaan PPN'),
        ('SUM_IA', 'Jumlah I.A (I.A.1 s.d I.A.5)'),
        ('I.B', 'Tidak Terutang PPN'),
        ('SUM_IC', 'Jumlah Seluruh Penyerahan (I.A + I.B)'),
        ('SEC', 'II. PENGHITUNGAN PPN KURANG BAYAR / (LEBIH BAYAR)'),
        ('II.A', 'Pajak Keluaran yang harus dipungut sendiri (I.A.2)'),
        ('II.B', 'PPN Disetor Dimuka dalam Masa Pajak yang sama'),
        ('II.C', 'Pajak Masukan yang dapat diperhitungkan (AB III.C)'),
        ('II.D', 'PPN Kurang atau (Lebih) Bayar (II.A - II.B - II.C)'),
        ('II.E', 'PPN KB/(LB) pada SPT yang dibetulkan'),
        ('II.F', 'PPN KB/(LB) karena pembetulan (II.D - II.E)'),
        ('SEC', 'SANITY CHECK (PPN 11%)'),
        ('SC_SPT', 'PPN SPT (I.A.2 PPN)'),
        ('SC_11', 'PPN 11% (I.A.2 DPP * 11%)'),
        ('SC_DIFF', 'Selisih (PPN SPT - PPN 11%)'),
        ('SEC', 'LAMPIRAN 1111 AB — REKAPITULASI PENYERAHAN & PEROLEHAN'),
        ('AB_I_A', 'I.A. Ekspor'),
        ('AB_I_B1', 'I.B.1. Penyerahan Dalam Negeri - Tidak Digunggung'),
        ('AB_I_B2', 'I.B.2. Penyerahan Dalam Negeri - Digunggung'),
        ('AB_II_A', 'II.A. Impor BKP / Pemanfaatan BKP TB / JKP Luar Daerah Pabean'),
        ('AB_II_B', 'II.B. Perolehan BKP/JKP Dalam Negeri (Dapat Dikreditkan)'),
        ('AB_II_C', 'II.C. Impor/Perolehan Tidak Dapat Dikreditkan'),
        ('AB_II_D', 'II.D. Total Perolehan (II.A + II.B + II.C)'),
        ('AB_III_A', 'III.A. PM dapat dikreditkan (II.A + II.B)'),
        ('AB_III_B1', 'III.B.1. Kompensasi kelebihan PPN masa sebelumnya'),
        ('AB_III_B2', 'III.B.2. Kompensasi kelebihan PPN pembetulan'),
        ('AB_III_B3', 'III.B.3. Penghitungan kembali PM'),
        ('AB_III_B4', 'III.B.4. Jumlah (B.1 + B.2 + B.3)'),
        ('AB_III_C', 'III.C. Jumlah Pajak Masukan yang dapat diperhitungkan (III.A + III.B.4)'),
    ]

    rmap: Dict[str, int] = {}
    tmp_r = 7
    for code, _ in spec:
        if code != 'SEC':
            rmap[code] = tmp_r
        tmp_r += 1

    r = 7
    for code, label in spec:
        if code == 'SEC':
            ws.cell(r, 1, label).font = FONT_SECTION
            for c in range(1, 29):
                ws.cell(r, c).fill = FILL_SECTION
                ws.cell(r, c).border = BORDER_DATA
            r += 1
            continue

        rmap[code] = r
        is_tot = code in ('SUM_IA', 'SUM_IC', 'II.A', 'II.C', 'II.D', 'II.F', 'SC_DIFF', 'AB_II_D', 'AB_III_A', 'AB_III_B4', 'AB_III_C')
        ws.cell(r, 1, code if not code.startswith(('SUM_', 'SC_')) else '')
        ws.cell(r, 2, label)

        for m in range(1, 13):
            c_dpp = 3 + (m - 1) * 2
            c_ppn = c_dpp + 1
            d_let = get_column_letter(c_dpp)
            p_let = get_column_letter(c_ppn)
            d = (months.get(m) or {}).get('data') or {}

            if code in ('I.A.1', 'I.A.2', 'I.A.3', 'I.A.4', 'I.A.5', 'I.B', 'AB_I_A', 'AB_I_B1', 'AB_I_B2', 'AB_II_A', 'AB_II_B', 'AB_II_C'):
                item = d.get(code) or {}
                ws.cell(r, c_dpp, float(item.get('dpp', 0.0)))
                ws.cell(r, c_ppn, float(item.get('ppn', 0.0)))
            elif code == 'SUM_IA':
                ws.cell(r, c_dpp, f'=SUM({d_let}{rmap["I.A.1"]}:{d_let}{rmap["I.A.5"]})')
                ws.cell(r, c_ppn, f'=SUM({p_let}{rmap["I.A.1"]}:{p_let}{rmap["I.A.5"]})')
            elif code == 'SUM_IC':
                ws.cell(r, c_dpp, f'={d_let}{rmap["SUM_IA"]}+{d_let}{rmap["I.B"]}')
                ws.cell(r, c_ppn, f'={p_let}{rmap["SUM_IA"]}+{p_let}{rmap["I.B"]}')
            elif code == 'II.A':
                ws.cell(r, c_ppn, f'={p_let}{rmap["I.A.2"]}')
            elif code in ('II.B', 'II.E', 'AB_III_B1', 'AB_III_B2', 'AB_III_B3'):
                ws.cell(r, c_ppn, float(d.get(code, 0.0)))
            elif code == 'II.C':
                ws.cell(r, c_ppn, f'={p_let}{rmap["AB_III_C"]}')
            elif code == 'II.D':
                ws.cell(r, c_ppn, f'={p_let}{rmap["II.A"]}-{p_let}{rmap["II.B"]}-{p_let}{rmap["II.C"]}')
            elif code == 'II.F':
                ws.cell(r, c_ppn, f'={p_let}{rmap["II.D"]}-{p_let}{rmap["II.E"]}')
            elif code == 'SC_SPT':
                ws.cell(r, c_ppn, f'={p_let}{rmap["I.A.2"]}')
            elif code == 'SC_11':
                ws.cell(r, c_ppn, f'={d_let}{rmap["I.A.2"]}*11%')
            elif code == 'SC_DIFF':
                ws.cell(r, c_ppn, f'={p_let}{rmap["SC_SPT"]}-{p_let}{rmap["SC_11"]}')
            elif code == 'AB_II_D':
                ws.cell(r, c_dpp, f'=SUM({d_let}{rmap["AB_II_A"]}:{d_let}{rmap["AB_II_C"]})')
                ws.cell(r, c_ppn, f'=SUM({p_let}{rmap["AB_II_A"]}:{p_let}{rmap["AB_II_C"]})')
            elif code == 'AB_III_A':
                ws.cell(r, c_ppn, f'={p_let}{rmap["AB_II_A"]}+{p_let}{rmap["AB_II_B"]}')
            elif code == 'AB_III_B4':
                ws.cell(r, c_ppn, f'=SUM({p_let}{rmap["AB_III_B1"]}:{p_let}{rmap["AB_III_B3"]})')
            elif code == 'AB_III_C':
                ws.cell(r, c_ppn, f'={p_let}{rmap["AB_III_A"]}+{p_let}{rmap["AB_III_B4"]}')

        ws.cell(r, 27, _sum_every_n(r, 3, 12, 2))
        ws.cell(r, 28, _sum_every_n(r, 4, 12, 2))
        for c in range(1, 29):
            cell = ws.cell(r, c)
            cell.font = FONT_TOTAL if is_tot else FONT_DATA
            cell.border = BORDER_TOTAL if is_tot else BORDER_DATA
            if is_tot:
                cell.fill = FILL_TOTAL
            if c >= 3:
                cell.number_format = ACCT_FMT
        r += 1

    auto_fit_columns(ws)


def _build_legacy_unifikasi(ws, nama_wp: str, tahun: int, months: Dict[int, Dict[str, Any]]) -> None:
    ws['A1'] = 'REKAP PPh UNIFIKASI (LEGACY)'
    ws['A1'].font = FONT_TITLE
    ws['A2'] = nama_wp
    ws['A2'].font = FONT_SUBTITLE
    ws['A3'] = f'TAHUN PAJAK {tahun}'
    ws['A3'].font = FONT_SUBTITLE

    ws.cell(4, 1, 'Uraian')
    ws.merge_cells('A4:A5')
    sub = ['PPh Terutang', 'Jumlah PPh DTP', 'Jumlah PPh Disetor (Rp)']
    for m in range(1, 14):
        sc = 2 + (m - 1) * 3
        title = f'{MONTH_NAMES_ID[m - 1]} {tahun}' if m <= 12 else 'TOTAL'
        if m <= 12 and m in months:
            title += f" (PB {months[m]['meta']['pembetulan']})"
        ws.cell(4, sc, title)
        ws.merge_cells(start_row=4, start_column=sc, end_row=4, end_column=sc + 2)
        for i, s in enumerate(sub):
            ws.cell(5, sc + i, s)

    tot_cols = 1 + 13 * 3
    _style_range_header(ws, 4, 5, 1, tot_cols)
    ws.freeze_panes = 'B6'

    spec = [
        ('SEC', 'I. PPH YANG DISETOR SENDIRI'),
        ('1', '1. PASAL 4 AYAT (2)'),
        ('2', '2. PASAL 15'),
        ('3', '3. JUMLAH YANG DISETORKAN SENDIRI'),
        ('SEC', 'II. PPH YANG TELAH DILAKUKAN PEMOTONGAN / PEMUNGUTAN'),
        ('4', '4. PASAL 22'),
        ('5', '5. PASAL 26'),
        ('6', '6. PASAL 23'),
        ('7', '7. PASAL 4 AYAT (2)'),
        ('8', '8. PASAL 15'),
        ('9', '9. JUMLAH YANG DIPOTONG / PUNGUT'),
        ('SEC', 'III. REKAPITULASI'),
        ('10', '10. JUMLAH TOTAL PPH'),
        ('11', '11. TOTAL PPH SPT YANG DIBETULKAN'),
        ('12', '12. KURANG / (LEBIH) DISETOR PEMBETULAN'),
    ]
    r = 6
    rmap: Dict[str, int] = {}
    for k, label in spec:
        if k == 'SEC':
            ws.cell(r, 1, label).font = FONT_SECTION
            for c in range(1, tot_cols + 1):
                ws.cell(r, c).fill = FILL_SECTION
                ws.cell(r, c).border = BORDER_DATA
            r += 1
            continue
        rmap[k] = r
        is_tot = k in ('3', '9', '10', '12')
        ws.cell(r, 1, label)
        for m in range(1, 13):
            sc = 2 + (m - 1) * 3
            rows_d = ((months.get(m) or {}).get('data') or {}).get('rows') or {}
            for i in range(3):
                col = sc + i
                col_let = get_column_letter(col)
                if k == '3':
                    ws.cell(r, col, f'=SUM({col_let}{rmap["1"]}:{col_let}{rmap["2"]})')
                elif k == '9':
                    ws.cell(r, col, f'=SUM({col_let}{rmap["4"]}:{col_let}{rmap["8"]})')
                elif k == '10':
                    ws.cell(r, col, f'={col_let}{rmap["3"]}+{col_let}{rmap["9"]}')
                elif k == '12':
                    ws.cell(r, col, f'={col_let}{rmap["10"]}-{col_let}{rmap["11"]}')
                else:
                    vals = rows_d.get(k, [0.0, 0.0, 0.0])
                    ws.cell(r, col, float(vals[i] if i < len(vals) else 0.0))
        tot_sc = 2 + 12 * 3
        for i in range(3):
            ws.cell(r, tot_sc + i, _sum_every_n(r, 2 + i, 12, 3))
        for c in range(1, tot_cols + 1):
            cell = ws.cell(r, c)
            cell.font = FONT_TOTAL if is_tot else FONT_DATA
            cell.border = BORDER_TOTAL if is_tot else BORDER_DATA
            if is_tot:
                cell.fill = FILL_TOTAL
            if c >= 2:
                cell.number_format = ACCT_FMT
        r += 1

    auto_fit_columns(ws)


def _build_legacy_pph21(ws, nama_wp: str, tahun: int, months: Dict[int, Dict[str, Any]]) -> None:
    ws['A1'] = nama_wp
    ws['A1'].font = FONT_TITLE
    ws['A2'] = 'REKAP PPh PASAL 21 / 26 (LEGACY)'
    ws['A2'].font = FONT_SUBTITLE
    ws['A3'] = f'TAHUN PAJAK {tahun}'
    ws['A3'].font = FONT_SUBTITLE

    ws.cell(5, 1, 'No')
    ws.cell(5, 2, 'Penerima Penghasilan')
    ws.merge_cells('A5:A6')
    ws.merge_cells('B5:B6')
    sub = ['Jumlah Penerima Penghasilan', 'Jumlah Penghasilan Bruto', 'Jumlah Pajak Dipotong']
    for m in range(1, 14):
        sc = 3 + (m - 1) * 3
        title = f'{MONTH_NAMES_ID[m - 1]} {tahun}' if m <= 12 else 'TOTAL'
        if m <= 12 and m in months:
            title += f" - PB {months[m]['meta']['pembetulan']}"
        ws.cell(5, sc, title)
        ws.merge_cells(start_row=5, start_column=sc, end_row=5, end_column=sc + 2)
        for i, s in enumerate(sub):
            ws.cell(6, sc + i, s)

    tot_cols = 2 + 13 * 3
    _style_range_header(ws, 5, 6, 1, tot_cols)
    ws.freeze_panes = 'C7'

    spec = [
        ('1', 'Pegawai Tetap'),
        ('2', 'Penerima Pensiun Berkala'),
        ('3', 'Pegawai Tidak Tetap atau Tenaga Kerja Lepas'),
        ('4a', '4a. Distributor Multilevel Marketing'),
        ('4b', '4b. Petugas Dinas Luar Asuransi'),
        ('4c', '4c. Penjaja Barang Dagangan'),
        ('4d', '4d. Tenaga Ahli'),
        ('4e', '4e. Bukan Pegawai Berkesinambungan'),
        ('4f', '4f. Bukan Pegawai Tidak Berkesinambungan'),
        ('5', 'Anggota Dewan Komisaris / Pengawas Non-Pegawai Tetap'),
        ('6', 'Mantan Pegawai'),
        ('7', 'Peserta Program Pensiun yang Menarik Dana'),
        ('8', 'Peserta Kegiatan'),
        ('9', 'Penerima Penghasilan Tidak Final Lainnya'),
        ('10', 'Wajib Pajak Luar Negeri (Pasal 26)'),
        ('11', 'Jumlah 1 s.d 10'),
        ('12', 'STP PPh Pasal 21'),
        ('13', 'Kelebihan Penyetoran PPh Pasal 21'),
        ('14', 'Jumlah 12 s.d 13'),
        ('15', 'Kurang / (Lebih) Disetor (11 - 14)'),
        ('16', 'Kurang / (Lebih) Disetor SPT Dibetulkan'),
        ('17', 'Kurang / (Lebih) Disetor Pembetulan (15 - 16)'),
        ('18', 'Kompensasi ke Masa Pajak Berikutnya'),
    ]
    r = 7
    rmap: Dict[str, int] = {}
    for k, label in spec:
        rmap[k] = r
        is_tot = k in ('11', '14', '15', '17')
        ws.cell(r, 1, k)
        ws.cell(r, 2, label)
        for m in range(1, 13):
            sc = 3 + (m - 1) * 3
            rows_d = ((months.get(m) or {}).get('data') or {}).get('rows') or {}
            for i in range(3):
                col = sc + i
                col_let = get_column_letter(col)
                if k == '11':
                    ws.cell(r, col, f'=SUM({col_let}{rmap["1"]}:{col_let}{rmap["10"]})')
                elif k == '14':
                    ws.cell(r, col, f'={col_let}{rmap["12"]}+{col_let}{rmap["13"]}')
                elif k == '15':
                    ws.cell(r, col, f'={col_let}{rmap["11"]}-{col_let}{rmap["14"]}')
                elif k == '17':
                    ws.cell(r, col, f'={col_let}{rmap["15"]}-{col_let}{rmap["16"]}')
                else:
                    vals = rows_d.get(k, [0.0, 0.0, 0.0])
                    ws.cell(r, col, float(vals[i] if i < len(vals) else 0.0))
        tot_sc = 3 + 12 * 3
        for i in range(3):
            ws.cell(r, tot_sc + i, _sum_every_n(r, 3 + i, 12, 3))
        for c in range(1, tot_cols + 1):
            cell = ws.cell(r, c)
            cell.font = FONT_TOTAL if is_tot else FONT_DATA
            cell.border = BORDER_TOTAL if is_tot else BORDER_DATA
            if is_tot:
                cell.fill = FILL_TOTAL
            if c >= 3:
                cell.number_format = ACCT_FMT
        r += 1

    auto_fit_columns(ws)


def build_spt_masa_workbook(
    fmt: str,
    nama_wp: str,
    tahun: int,
    active_records: List[Dict[str, Any]],
) -> bytes:
    """Build 3-sheet .xlsx (PPN, PPh Unifikasi, PPh 21) with live formulas and Calibri 12 styling."""
    wb = Workbook()
    ws_ppn = wb.active
    ws_ppn.title = 'PPN'
    ws_unif = wb.create_sheet('PPh Unifikasi')
    ws_pph21 = wb.create_sheet('PPh 21')

    by_type: Dict[str, Dict[int, Dict[str, Any]]] = {
        'PPN': {},
        'PPh Unifikasi': {},
        'PPh 21': {},
    }
    for rec in active_records:
        tt = rec.get('tax_type')
        m = int((rec.get('meta') or {}).get('masa') or 0)
        if tt in by_type and 1 <= m <= 12:
            by_type[tt][m] = rec

    wp_name = (nama_wp or 'WAJIB PAJAK').strip()
    if fmt == 'legacy':
        _build_legacy_ppn(ws_ppn, wp_name, tahun, by_type['PPN'])
        _build_legacy_unifikasi(ws_unif, wp_name, tahun, by_type['PPh Unifikasi'])
        _build_legacy_pph21(ws_pph21, wp_name, tahun, by_type['PPh 21'])
    else:
        _build_coretax_ppn(ws_ppn, wp_name, tahun, by_type['PPN'])
        _build_coretax_unifikasi(ws_unif, wp_name, tahun, by_type['PPh Unifikasi'])
        _build_coretax_pph21(ws_pph21, wp_name, tahun, by_type['PPh 21'])

    apply_calibri_12_workbook(wb)
    buf = BytesIO()
    wb.save(buf)
    data = buf.getvalue()
    wb.close()
    return data
