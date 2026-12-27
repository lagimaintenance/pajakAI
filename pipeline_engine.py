"""5-Step Accounting & Indonesian Tax (SPT 1771) Pipeline Engine.

Implements:
- Step 1: Multi-sheet GL consolidation & validation
- Step 2: Fiscal Fixed Asset Depreciation (UU PPh Pasal 11 / PMK 72/2023) & Auto-FA GL entries
- Step 3: Trial Balance (TB) aggregation, Opening Balance, AJE, and CoA Penggolongan mapping
- Step 4: Working Paper (WP) & SPT 1771 Fiscal Reconciliation + Pasal 31E / 22% Tax Calculation
- Step 5: Balance Sheet (BS) & Profit and Loss (PL) generation
"""
from __future__ import annotations

from datetime import date, datetime, timedelta
from io import BytesIO
import math
import re
from typing import Any, Dict, List, Optional, Tuple

from openpyxl import load_workbook

# Indonesian Fiscal Depreciation Groups (UU PPh Pasal 11 / PMK 72/2023 - Garis Lurus)
FISCAL_GROUPS: Dict[str, Dict[str, Any]] = {
    'Golongan 1': {'years': 4, 'rate': 0.25, 'label': 'Golongan 1 (4 Tahun - 25%)'},
    'Golongan 2': {'years': 8, 'rate': 0.125, 'label': 'Golongan 2 (8 Tahun - 12.5%)'},
    'Golongan 3': {'years': 16, 'rate': 0.0625, 'label': 'Golongan 3 (16 Tahun - 6.25%)'},
    'Golongan 4': {'years': 20, 'rate': 0.05, 'label': 'Golongan 4 (20 Tahun - 5%)'},
    'Bangunan Permanen': {'years': 20, 'rate': 0.05, 'label': 'Bangunan Permanen (20 Tahun - 5%)'},
    'Bangunan Non-Permanen': {'years': 10, 'rate': 0.10, 'label': 'Bangunan Non-Permanen (10 Tahun - 10%)'},
}

# Standard Working Paper lines (matching TB!K Penggolongan -> WP!A -> WP!K Penggolongan SPT -> BS/PL)
WP_TEMPLATE_LINES: List[Dict[str, Any]] = [
    # ASSETS (normal debit: +SUMIFS)
    {'desc': 'Kas dan setara kas', 'section': 'ASSET', 'sign': 1, 'spt': 'Kas dan Setara Kas'},
    {'desc': 'Piutang usaha', 'section': 'ASSET', 'sign': 1, 'spt': 'Piutang Usaha'},
    {'desc': 'Biaya Dibayar Di muka', 'section': 'ASSET', 'sign': 1, 'spt': 'Biaya Dibayar di Muka'},
    {'desc': 'Pajak dibayar di muka', 'section': 'ASSET', 'sign': 1, 'spt': 'Pajak Dibayar di Muka'},
    {'desc': 'Persediaan', 'section': 'ASSET', 'sign': 1, 'spt': 'Persediaan'},
    {'desc': 'Aset Tetap', 'section': 'ASSET_FIXED', 'sign': 1, 'spt': 'Aset Tetap'},
    {'desc': 'Akumulasi Penyusutan Aset Tetap', 'section': 'ASSET_FIXED', 'sign': 1, 'spt': 'Akumulasi Penyusutan Aset Tetap'},
    # LIABILITIES (normal credit: -SUMIFS)
    {'desc': 'Hutang Usaha', 'section': 'LIABILITY', 'sign': -1, 'spt': 'Hutang Usaha'},
    {'desc': 'Hutang Bank', 'section': 'LIABILITY', 'sign': -1, 'spt': 'Hutang Bank'},
    {'desc': 'Hutang Pajak', 'section': 'LIABILITY', 'sign': -1, 'spt': 'Hutang Pajak'},
    {'desc': 'Biaya yang masih harus dibayar', 'section': 'LIABILITY', 'sign': -1, 'spt': 'Biaya yang Masih Harus Dibayar'},
    # EQUITY (normal credit: -SUMIFS)
    {'desc': 'Modal Saham', 'section': 'EQUITY', 'sign': -1, 'spt': 'Modal'},
    {'desc': 'Laba Ditahan', 'section': 'EQUITY', 'sign': -1, 'spt': 'Saldo Laba / (Rugi) Ditahan'},
    {'desc': 'Laba Berjalan', 'section': 'EQUITY_CURRENT', 'sign': -1, 'spt': 'Saldo Laba / (Rugi) Tahun Berjalan'},
    # REVENUE (normal credit: -SUMIFS)
    {'desc': 'Penjualan', 'section': 'REVENUE', 'sign': -1, 'spt': 'Penjualan'},
    # COGS (normal debit: +SUMIFS)
    {'desc': 'Beban Pokok Penjualan', 'section': 'COGS', 'sign': 1, 'spt': 'Harga Pokok Penjualan'},
    # OPERATING EXPENSES (normal debit: +SUMIFS)
    {'desc': 'Beban Gaji', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Gaji, Upah, dan THR'},
    {'desc': 'Beban Sewa', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Sewa'},
    {'desc': 'Beban Bongkar Muat', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Bongkar Muat'},
    {'desc': 'Beban Administrasi dan rumah tangga kantor', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Administrasi dan RTK'},
    {'desc': 'Beban Profesional', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Profesional'},
    {'desc': 'Beban Konsumsi', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Konsumsi'},
    {'desc': 'Beban Utilitas', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Utilitas'},
    {'desc': 'Beban penyusutan aset tetap', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Penyusutan Aset Tetap'},
    {'desc': 'Beban pemeliharaan aset tetap', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Pemeliharaan Aset Tetap'},
    {'desc': 'Beban pajak', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Pajak'},
    {'desc': 'Beban Umum dan Administrasi Lain', 'section': 'OPEX', 'sign': 1, 'spt': 'Beban Umum dan Administrasi Lain'},
    # OTHER INCOME / EXPENSE (normal credit: -SUMIFS)
    {'desc': 'Pendapatan Bunga Bank', 'section': 'OTHER', 'sign': -1, 'spt': 'Pendapatan Bunga Bank'},
    {'desc': 'Beban Bunga Bank', 'section': 'OTHER', 'sign': -1, 'spt': 'Beban Bunga Bank'},
    {'desc': 'Beban Administrasi Bank', 'section': 'OTHER', 'sign': -1, 'spt': 'Beban Administrasi Bank'},
]

PENGGOLONGAN_OPTIONS = [line['desc'] for line in WP_TEMPLATE_LINES]

FISCAL_CORRECTION_LINES: List[Dict[str, str]] = [
    {'label': 'Penyusutan', 'type': 'Beda Waktu'},
    {'label': 'Final', 'type': 'Beda Tetap'},
    {'label': 'Daftar Nominatif Promosi', 'type': 'Beda Tetap'},
    {'label': 'Pajak Penghasilan', 'type': 'Beda Tetap'},
    {'label': 'Sanksi Administrasi Pajak', 'type': 'Beda Tetap'},
    {'label': 'Natura jika bukan obyek PPh 21', 'type': 'Beda Tetap'},
    {'label': 'Positif Lainnya', 'type': 'Beda Tetap'},
]


def _to_float(val: Any) -> float:
    if val is None or val == '':
        return 0.0
    if isinstance(val, (int, float)):
        if math.isnan(val) or math.isinf(val):
            return 0.0
        return float(val)
    s = str(val).strip()
    if not s or s == '-':
        return 0.0
    neg = False
    if s.startswith('(') and s.endswith(')'):
        neg = True
        s = s[1:-1].strip()
    s = s.replace('Rp', '').replace('IDR', '').strip()
    # Handle Indonesian 1.234.567,89 vs US 1,234,567.89
    if ',' in s and '.' in s:
        if s.rfind(',') > s.rfind('.'):
            s = s.replace('.', '').replace(',', '.')
        else:
            s = s.replace(',', '')
    elif ',' in s:
        parts = s.split(',')
        if len(parts[-1]) in (1, 2) and len(parts) == 2:
            s = s.replace(',', '.')
        else:
            s = s.replace(',', '')
    elif '.' in s:
        parts = s.split('.')
        if len(parts) > 2 or (len(parts) == 2 and len(parts[1]) == 3):
            s = s.replace('.', '')
    try:
        num = float(s)
        return -num if neg else num
    except ValueError:
        return 0.0


def _parse_date(val: Any) -> Optional[date]:
    if val is None or val == '':
        return None
    if isinstance(val, datetime):
        return val.date()
    if isinstance(val, date):
        return val
    if isinstance(val, (int, float)) and 20000 < val < 80000:
        return date(1899, 12, 30) + timedelta(days=int(val))
    s = str(val).strip()
    if not s:
        return None
    for fmt in ('%Y-%m-%d', '%d/%m/%Y', '%d-%m-%Y', '%m/%d/%Y', '%Y/%m/%d', '%d %b %Y', '%d %B %Y'):
        try:
            return datetime.strptime(s[:19], fmt).date()
        except ValueError:
            continue
    # ISO prefix
    m = re.match(r'^(\d{4})-(\d{2})-(\d{2})', s)
    if m:
        try:
            return date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        except ValueError:
            pass
    return None


def infer_fs_type(kode_akun: str, nama_akun: str = '') -> str:
    k = (kode_akun or '').strip()
    n = (nama_akun or '').lower()
    if k.startswith(('1', '2', '3')):
        return 'BS'
    if k.startswith(('4', '5', '6', '7', '8', '9')):
        return 'PL'
    if any(w in n for w in ('kas', 'bank', 'piutang', 'persediaan', 'aset', 'aktiva', 'utang', 'hutang', 'modal', 'laba ditahan', 'ekuitas')):
        return 'BS'
    return 'PL'


def infer_penggolongan(kode_akun: str, nama_akun: str) -> str:
    k = (kode_akun or '').strip()
    n = (nama_akun or '').lower()
    if k.startswith(('11.01', '101', '111')) or 'kas' in n or ('bank' in n and 'utang' not in n and 'hutang' not in n and 'bunga' not in n and 'admin' not in n):
        return 'Kas dan setara kas'
    if k.startswith(('11.02', '121', '122')) or 'piutang' in n:
        return 'Piutang usaha'
    if k.startswith(('141', '11.05')) or 'persediaan' in n:
        return 'Persediaan'
    if k.startswith(('151',)) or 'dibayar dimuka' in n or 'dibayar di muka' in n:
        if 'pajak' in n or 'pph' in n or 'ppn' in n:
            return 'Pajak dibayar di muka'
        return 'Biaya Dibayar Di muka'
    if k.startswith(('161', '162')) or ('pajak' in n and 'dibayar' in n):
        return 'Pajak dibayar di muka'
    if k.startswith(('181', '182', '12.9')) or ('akumulasi' in n and 'penyusutan' in n):
        return 'Akumulasi Penyusutan Aset Tetap'
    if k.startswith(('611',)) or ('penyusutan' in n and ('beban' in n or 'biaya' in n)):
        return 'Beban penyusutan aset tetap'
    if k.startswith(('12.', '171', '172')) or any(w in n for w in ('aset tetap', 'inventaris', 'kendaraan', 'mesin', 'bangunan', 'tanah', 'peralatan')):
        return 'Aset Tetap'
    if k.startswith(('201', '202', '21.01')) or 'utang usaha' in n or 'hutang usaha' in n:
        return 'Hutang Usaha'
    if k.startswith(('203', '21.02')) or 'utang bank' in n or 'hutang bank' in n:
        return 'Hutang Bank'
    if k.startswith(('221', '222', '223', '224', '225', '21.03')) or 'utang pajak' in n or 'hutang pajak' in n:
        return 'Hutang Pajak'
    if k.startswith(('211',)) or 'masih harus dibayar' in n or 'ymhd' in n:
        return 'Biaya yang masih harus dibayar'
    if k.startswith(('301', '31.01')) or 'modal' in n:
        return 'Modal Saham'
    if k.startswith(('311', '31.02')) or 'ditahan' in n:
        return 'Laba Ditahan'
    if k.startswith(('312', '31.03')) or 'tahun berjalan' in n:
        return 'Laba Berjalan'
    if k.startswith(('5',)) or 'pokok penjualan' in n or 'hpp' in n or 'biaya usaha' in n:
        return 'Beban Pokok Penjualan'
    if k.startswith(('4',)) or 'penjualan' in n or 'pendapatan usaha' in n:
        return 'Penjualan'
    if k.startswith(('601',)) or 'gaji' in n or 'upah' in n or 'thr' in n:
        return 'Beban Gaji'
    if k.startswith(('608',)) or 'sewa' in n:
        return 'Beban Sewa'
    if 'bongkar muat' in n:
        return 'Beban Bongkar Muat'
    if k.startswith(('604',)) or 'administrasi dan' in n or 'rtk' in n or 'perlengkapan' in n:
        return 'Beban Administrasi dan rumah tangga kantor'
    if 'profesional' in n or 'konsultan' in n:
        return 'Beban Profesional'
    if 'konsumsi' in n or 'makan' in n:
        return 'Beban Konsumsi'
    if k.startswith(('605', '606', '607')) or any(w in n for w in ('listrik', 'air', 'pdam', 'internet', 'telepon', 'telpon', 'utilitas')):
        return 'Beban Utilitas'
    if k.startswith(('611',)) or ('penyusutan' in n and ('beban' in n or 'biaya' in n)):
        return 'Beban penyusutan aset tetap'
    if 'pemeliharaan' in n or 'perbaikan' in n:
        return 'Beban pemeliharaan aset tetap'
    if k.startswith(('610',)) or 'biaya pajak' in n or 'beban pajak' in n:
        return 'Beban pajak'
    if k.startswith(('801',)) or 'bunga bank' in n and 'pendapatan' in n:
        return 'Pendapatan Bunga Bank'
    if k.startswith(('902',)) or ('bunga' in n and ('beban' in n or 'biaya' in n)):
        return 'Beban Bunga Bank'
    if k.startswith(('901',)) or ('admin' in n and 'bank' in n):
        return 'Beban Administrasi Bank'
    if k.startswith(('6', '9')):
        return 'Beban Umum dan Administrasi Lain'
    if k.startswith(('8',)):
        return 'Pendapatan Bunga Bank'
    return ''


# ==============================================================================
# STEP 1: CONSOLIDATE MULTI-SHEET GL INTO ONE SHEET (`GL`)
# ==============================================================================

def _find_header_row(rows: List[Tuple[Any, ...]]) -> Tuple[int, Dict[str, int]]:
    aliases = {
        'tanggal': {'tanggal', 'tgl', 'date', 'posting date'},
        'kode_akun': {'kode akun', 'kode', 'account code', 'no akun', 'akun'},
        'nama_akun': {'nama akun', 'account name', 'nama perkiraan'},
        'fs': {'fs', 'fs (bs/pl)', 'type'},
        'ref': {'ref', 'no. bukti', 'no bukti', 'referensi', 'voucher'},
        'sumber': {'sumber', 'source', 'sheet'},
        'keterangan': {'keterangan', 'uraian', 'description', 'memo', 'detail'},
        'debet': {'debet', 'debit', 'dr'},
        'kredit': {'kredit', 'credit', 'cr'},
        'nde_c': {'nde (c)', 'nde ( c )', 'nde_c', 'koreksi komersial'},
        'nde_a': {'nde (a)', 'nde ( a )', 'nde_a', 'koreksi audit'},
        'ket_fiskal': {'keterangan fiskal', 'ket fiskal', 'fiskal'},
    }
    for idx, row in enumerate(rows[:15]):
        col_map: Dict[str, int] = {}
        for c_idx, cell in enumerate(row):
            if cell is None:
                continue
            txt = ' '.join(str(cell).strip().lower().split())
            for field, names in aliases.items():
                if txt in names and field not in col_map:
                    col_map[field] = c_idx
        if (
            'tanggal' in col_map
            and 'kode_akun' in col_map
            and 'debet' in col_map
            and 'kredit' in col_map
        ):
            return idx, col_map
    return -1, {}


def _extract_coa_from_workbook(wb) -> List[Dict[str, str]]:
    """Scan CoA/WP sheets in workbook to extract (kode_akun, nama_akun) pairs."""
    coa: List[Dict[str, str]] = []
    seen = set()
    candidate_sheets = [
        name for name in wb.sheetnames
        if any(k in name.lower() for k in ('wp', 'coa', 'akun', 'tb', 'datacenter'))
    ]
    for name in candidate_sheets:
        ws = wb[name]
        sample = list(ws.iter_rows(min_row=1, max_row=15, max_col=10, values_only=True))
        kode_col = -1
        nama_col = -1
        hdr_idx = -1
        for r_i, row in enumerate(sample):
            for c_i, cell in enumerate(row):
                if cell is None:
                    continue
                t = ' '.join(str(cell).strip().lower().split())
                if t in ('kode akun', 'kode', 'no akun', 'account code') and kode_col < 0:
                    kode_col = c_i
                elif t in ('nama akun', 'account name', 'nama perkiraan') and nama_col < 0:
                    nama_col = c_i
            if kode_col >= 0 and nama_col >= 0:
                hdr_idx = r_i
                break
        if hdr_idx < 0:
            continue
        for row in ws.iter_rows(min_row=hdr_idx + 2, max_col=max(kode_col, nama_col) + 1, values_only=True):
            kode = str(row[kode_col] or '').strip() if kode_col < len(row) else ''
            nama = str(row[nama_col] or '').strip() if nama_col < len(row) else ''
            if kode and nama and re.match(r'^\d', kode) and kode not in seen:
                seen.add(kode)
                coa.append({'kode_akun': kode, 'nama_akun': nama})
    return coa


def _suggest_counter_account(sheet_name: str, coa: List[Dict[str, str]]) -> Tuple[str, str]:
    """Match a Cash/Bank sheet name against workbook CoA accounts."""
    if not coa:
        return '', ''
    s_clean = re.sub(r'[^a-z0-9 ]', ' ', sheet_name.lower()).strip()
    tokens = [t for t in s_clean.split() if t]
    if not tokens:
        return '', ''

    best_score = 0
    best_pair = ('', '')
    for item in coa:
        kode = item['kode_akun']
        nama = item['nama_akun']
        n_clean = re.sub(r'[^a-z0-9 ]', ' ', nama.lower()).strip()
        is_cash_bank = kode.startswith(('11.01', '101', '111', '1-1')) or 'kas' in n_clean or 'bank' in n_clean
        if not is_cash_bank:
            continue
        score = 0
        if s_clean in n_clean:
            score += 50
        for tok in tokens:
            if tok in n_clean:
                score += 15 if tok.isdigit() else 10
        if 'kas' in tokens and 'kas' in n_clean and not any(d in n_clean for d in ('bank', 'kecil')):
            score += 10
        if kode.endswith('.00'):
            score -= 5
        if score > best_score:
            best_score = score
            best_pair = (kode, nama)
    return best_pair if best_score >= 10 else ('', '')


def inspect_excel_sheets(file_bytes: bytes) -> Dict[str, Any]:
    wb = load_workbook(BytesIO(file_bytes), read_only=True, data_only=True)
    sheets = []
    try:
        coa_accounts = _extract_coa_from_workbook(wb)
        for name in wb.sheetnames:
            ws = wb[name]
            sample = list(ws.iter_rows(min_row=1, max_row=15, max_col=20, values_only=True))
            hdr_idx, col_map = _find_header_row(sample)
            is_candidate = hdr_idx >= 0

            has_saldo_awal = False
            src_debet = 0.0
            src_kredit = 0.0
            row_estimate = 0

            if is_candidate:
                for row in ws.iter_rows(min_row=hdr_idx + 2, max_col=20, values_only=True):
                    if not row or not any(v is not None and str(v).strip() != '' for v in row):
                        continue
                    ket = str(row[col_map['keterangan']] or '').strip() if 'keterangan' in col_map and col_map['keterangan'] < len(row) else ''
                    if 'saldo awal' in ket.lower():
                        has_saldo_awal = True
                        continue
                    dt = _parse_date(row[col_map['tanggal']] if col_map['tanggal'] < len(row) else None)
                    kode = str(row[col_map['kode_akun']] or '').strip() if col_map['kode_akun'] < len(row) else ''
                    if dt is not None and kode != '':
                        row_estimate += 1
                        src_debet += _to_float(row[col_map['debet']] if col_map['debet'] < len(row) else 0)
                        src_kredit += _to_float(row[col_map['kredit']] if col_map['kredit'] < len(row) else 0)

            name_upper = name.strip().upper()
            is_memo_name = any(k in name_upper for k in ('MEMO', 'JU', 'JURNAL', 'AJE'))
            is_balanced_no_awal = (not has_saldo_awal) and row_estimate > 0 and abs(src_debet - src_kredit) < 0.01
            default_mode = 'double_entry' if (is_memo_name or is_balanced_no_awal) else 'auto_mirror'

            counter_kode, counter_nama = ('', '')
            if is_candidate and default_mode == 'auto_mirror':
                counter_kode, counter_nama = _suggest_counter_account(name, coa_accounts)

            sheets.append({
                'name': name,
                'max_row': ws.max_row or 0,
                'max_col': ws.max_column or 0,
                'is_candidate': is_candidate,
                'suggested': is_candidate,
                'mode': default_mode,
                'counter_kode': counter_kode,
                'counter_nama': counter_nama,
                'row_estimate': row_estimate,
                'has_saldo_awal': has_saldo_awal,
                'src_debet': round(src_debet, 2),
                'src_kredit': round(src_kredit, 2),
            })
    finally:
        wb.close()
    return {'sheets': sheets, 'coa_accounts': coa_accounts}


def parse_gl_workbook(
    file_bytes: bytes,
    filename: str,
    sheet_configs: Optional[List[Dict[str, Any]]] = None,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    wb = load_workbook(BytesIO(file_bytes), read_only=True, data_only=True)
    extracted: List[Dict[str, Any]] = []
    sheet_stats: List[Dict[str, Any]] = []
    try:
        if sheet_configs:
            configs = sheet_configs
        else:
            configs = [{'name': s, 'mode': 'double_entry', 'counter_kode': '', 'counter_nama': ''} for s in wb.sheetnames]

        for cfg in configs:
            sheet_name = cfg.get('name', '')
            if sheet_name not in wb.sheetnames:
                continue
            mode = cfg.get('mode') or 'auto_mirror'
            counter_kode = str(cfg.get('counter_kode') or '').strip()
            counter_nama = str(cfg.get('counter_nama') or '').strip()

            ws = wb[sheet_name]
            sample_rows = list(ws.iter_rows(min_row=1, max_row=15, max_col=20, values_only=True))
            hdr_idx, col_map = _find_header_row(sample_rows)
            if hdr_idx < 0:
                continue

            src_count = 0
            mir_count = 0
            s_debet = 0.0
            s_kredit = 0.0

            for row in ws.iter_rows(min_row=hdr_idx + 2, max_col=25, values_only=True):
                if not row or not any(v is not None and str(v).strip() != '' for v in row):
                    continue
                ket = str(row[col_map['keterangan']] or '').strip() if 'keterangan' in col_map and col_map['keterangan'] < len(row) else ''
                if 'saldo awal' in ket.lower():
                    continue

                raw_date = row[col_map['tanggal']] if col_map['tanggal'] < len(row) else None
                dt = _parse_date(raw_date)
                kode = str(row[col_map['kode_akun']] or '').strip() if col_map['kode_akun'] < len(row) else ''

                # Keep every row that has BOTH a valid Tanggal AND a non-empty Kode Akun (even Debet=0 & Kredit=0)
                if dt is None or not kode:
                    continue

                nama = str(row[col_map['nama_akun']] or '').strip() if 'nama_akun' in col_map and col_map['nama_akun'] < len(row) else ''
                ref = str(row[col_map['ref']] or '').strip() if 'ref' in col_map and col_map['ref'] < len(row) else ''
                debet = _to_float(row[col_map['debet']] if col_map['debet'] < len(row) else 0)
                kredit = _to_float(row[col_map['kredit']] if col_map['kredit'] < len(row) else 0)
                fs = infer_fs_type(kode, nama)

                # Original row
                extracted.append({
                    'tanggal': dt.isoformat(),
                    'kode_akun': kode,
                    'nama_akun': nama,
                    'fs': fs,
                    'ref': ref,
                    'sumber': sheet_name,
                    'keterangan': ket,
                    'debet': debet,
                    'kredit': kredit,
                    'nde_c': 0.0,
                    'nde_a': 0.0,
                    'ket_fiskal': '',
                })
                src_count += 1
                s_debet += debet
                s_kredit += kredit

                # Auto-Mirror for Cash/Bank books
                if mode == 'auto_mirror':
                    c_kode = counter_kode or '11.01.00'
                    c_nama = counter_nama or sheet_name
                    c_fs = infer_fs_type(c_kode, c_nama)
                    extracted.append({
                        'tanggal': dt.isoformat(),
                        'kode_akun': c_kode,
                        'nama_akun': c_nama,
                        'fs': c_fs,
                        'ref': ref,
                        'sumber': sheet_name,
                        'keterangan': ket,
                        'debet': kredit,
                        'kredit': debet,
                        'nde_c': 0.0,
                        'nde_a': 0.0,
                        'ket_fiskal': '',
                    })
                    mir_count += 1
                    s_debet += kredit
                    s_kredit += debet

            sheet_stats.append({
                'sumber': sheet_name,
                'mode': mode,
                'source_rows': src_count,
                'mirrored_rows': mir_count,
                'final_rows': src_count + mir_count,
                'debet': round(s_debet, 2),
                'kredit': round(s_kredit, 2),
                'variance': round(s_debet - s_kredit, 2),
            })
    finally:
        wb.close()
    return extracted, sheet_stats


def consolidate_gl_rows(
    raw_rows: List[Dict[str, Any]],
    sheet_stats: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    normalized: List[Dict[str, Any]] = []
    derived_breakdown: Dict[str, Dict[str, Any]] = {}
    total_debet = 0.0
    total_kredit = 0.0

    for idx, r in enumerate(raw_rows, 1):
        dt = _parse_date(r.get('tanggal'))
        kode = str(r.get('kode_akun') or '').strip()
        nama = str(r.get('nama_akun') or '').strip()
        fs = str(r.get('fs') or '').strip()
        if fs not in ('BS', 'PL'):
            fs = infer_fs_type(kode, nama)
        debet = _to_float(r.get('debet'))
        kredit = _to_float(r.get('kredit'))
        saldo = debet - kredit
        bulan = dt.month if dt else 0
        sumber = str(r.get('sumber') or 'Manual').strip()
        nde_c = round(_to_float(r.get('nde_c')), 2)
        nde_a = round(_to_float(r.get('nde_a')), 2)
        ket_fiskal = str(r.get('ket_fiskal') or '').strip()

        row_obj = {
            'id': idx,
            'tanggal': dt.isoformat() if dt else '',
            'kode_akun': kode,
            'nama_akun': nama,
            'fs': fs,
            'ref': str(r.get('ref') or '').strip(),
            'sumber': sumber,
            'keterangan': str(r.get('keterangan') or '').strip(),
            'debet': debet,
            'kredit': kredit,
            'saldo': saldo,
            'bulan': bulan,
            'nde_c': nde_c,
            'nde_a': nde_a,
            'ket_fiskal': ket_fiskal,
        }
        normalized.append(row_obj)
        total_debet += debet
        total_kredit += kredit

        sb = derived_breakdown.setdefault(sumber, {
            'sumber': sumber, 'mode': 'manual', 'source_rows': 0, 'mirrored_rows': 0,
            'final_rows': 0, 'debet': 0.0, 'kredit': 0.0, 'variance': 0.0,
        })
        sb['final_rows'] += 1
        sb['source_rows'] += 1
        sb['debet'] = round(sb['debet'] + debet, 2)
        sb['kredit'] = round(sb['kredit'] + kredit, 2)
        sb['variance'] = round(sb['debet'] - sb['kredit'], 2)

    normalized.sort(key=lambda x: (x['tanggal'] or '9999-12-31', x['kode_akun'], x['id']))
    variance = round(total_debet - total_kredit, 2)
    breakdown = sheet_stats if sheet_stats is not None else list(derived_breakdown.values())
    unbalanced_sheets = [b['sumber'] for b in breakdown if abs(b.get('variance', 0.0)) >= 0.01]

    return {
        'rows': normalized,
        'row_count': len(normalized),
        'total_debet': round(total_debet, 2),
        'total_kredit': round(total_kredit, 2),
        'variance': variance,
        'balanced': abs(variance) < 0.01,
        'unbalanced_sheets': unbalanced_sheets,
        'breakdown': breakdown,
    }


# ==============================================================================
# STEP 2: FISCAL FIXED ASSET DEPRECIATION ENGINE (`FA`)
# ==============================================================================

def detect_gl_assets(gl_rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    detected = []
    for r in gl_rows:
        kode = str(r.get('kode_akun') or '').strip()
        debet = _to_float(r.get('debet'))
        if debet > 0 and (kode.startswith('12.') or kode in ('171', '172')):
            dt = _parse_date(r.get('tanggal')) or date(2025, 1, 1)
            gol = 'Golongan 2' if 'kendaraan' in str(r.get('nama_akun') or '').lower() else 'Golongan 1'
            detected.append({
                'mapping': 'Aset Tetap',
                'keterangan': r.get('keterangan') or r.get('nama_akun') or f'Aset {kode}',
                'waktu_perolehan': dt.isoformat(),
                'harga_perolehan': debet,
                'golongan': gol,
                'kode_akun_aset': kode,
            })
    return detected


def parse_fa_workbook(file_bytes: bytes) -> List[Dict[str, Any]]:
    wb = load_workbook(BytesIO(file_bytes), read_only=True, data_only=True)
    assets: List[Dict[str, Any]] = []
    try:
        ws = wb['FA'] if 'FA' in wb.sheetnames else wb.active
        sample = list(ws.iter_rows(min_row=1, max_row=15, max_col=20, values_only=True))
        hdr_idx = -1
        col_map: Dict[str, int] = {}
        for idx, row in enumerate(sample):
            for c_idx, cell in enumerate(row):
                if cell is None:
                    continue
                t = ' '.join(str(cell).strip().lower().split())
                if t in ('keterangan', 'nama aset', 'asset name'):
                    col_map['keterangan'] = c_idx
                elif t in ('mapping', 'kategori', 'akun'):
                    col_map['mapping'] = c_idx
                elif t in ('waktu perolehan', 'tanggal perolehan', 'tgl perolehan'):
                    col_map['waktu_perolehan'] = c_idx
                elif t in ('harga perolehan', 'nilai perolehan', 'cost'):
                    col_map['harga_perolehan'] = c_idx
                elif t in ('golongan', 'kelompok'):
                    col_map['golongan'] = c_idx
                elif t in ('beda tetap',):
                    col_map['beda_tetap'] = c_idx
            if 'keterangan' in col_map and 'harga_perolehan' in col_map:
                hdr_idx = idx
                break
        if hdr_idx < 0:
            return []

        for row in ws.iter_rows(min_row=hdr_idx + 2, max_col=20, values_only=True):
            if not row or not any(row):
                continue
            ket = str(row[col_map['keterangan']] or '').strip()
            cost = _to_float(row[col_map['harga_perolehan']] if col_map['harga_perolehan'] < len(row) else 0)
            if not ket or ket.lower().startswith('total') or cost <= 0:
                continue
            dt = _parse_date(row[col_map['waktu_perolehan']] if 'waktu_perolehan' in col_map and col_map['waktu_perolehan'] < len(row) else None) or date(2025, 1, 1)
            gol_raw = str(row[col_map['golongan']] or '').strip() if 'golongan' in col_map and col_map['golongan'] < len(row) else 'Golongan 1'
            gol = gol_raw if gol_raw in FISCAL_GROUPS else 'Golongan 1'
            assets.append({
                'mapping': str(row[col_map['mapping']] or 'Aset Tetap').strip() if 'mapping' in col_map and col_map['mapping'] < len(row) else 'Aset Tetap',
                'keterangan': ket,
                'waktu_perolehan': dt.isoformat(),
                'harga_perolehan': round(cost, 2),
                'golongan': gol,
                'beda_tetap': round(_to_float(row[col_map['beda_tetap']] if 'beda_tetap' in col_map and col_map['beda_tetap'] < len(row) else 0), 2),
            })
    finally:
        wb.close()
    return assets


def compute_fixed_assets(
    assets: List[Dict[str, Any]],
    gl_rows: List[Dict[str, Any]],
    fiscal_year: int = 2025,
    depr_expense_code: str = '611',
    depr_expense_name: str = 'Beban Penyusutan Aset Tetap',
    accum_depr_code: str = '181',
    accum_depr_name: str = 'Akumulasi Penyusutan Aset Tetap',
) -> Dict[str, Any]:
    computed_assets: List[Dict[str, Any]] = []
    total_cost = 0.0
    total_curr_depr = 0.0
    total_accum = 0.0
    total_nbv = 0.0

    for idx, asset in enumerate(assets, 1):
        gol = asset.get('golongan') or 'Golongan 1'
        if gol not in FISCAL_GROUPS:
            gol = 'Golongan 1'
        spec = FISCAL_GROUPS[gol]
        tarif = spec['rate']
        masa = spec['years']

        dt = _parse_date(asset.get('waktu_perolehan')) or date(fiscal_year, 1, 1)
        bulan_perolehan = dt.month
        tahun_perolehan = dt.year
        tahun_berakhir = tahun_perolehan + masa
        cost = round(_to_float(asset.get('harga_perolehan')), 2)
        beda_tetap = round(_to_float(asset.get('beda_tetap')), 2)

        # Prior years' accumulated depreciation
        if fiscal_year < tahun_perolehan:
            prior_accum = 0.0
            nbv_awal = 0.0
            curr_depr = 0.0
        else:
            if fiscal_year == tahun_perolehan:
                prior_accum = 0.0
            else:
                # Year 1 pro-rata
                y1 = (tarif * cost) / 12.0 * (13 - bulan_perolehan)
                full_years = max(0, min(fiscal_year - 1, tahun_berakhir - 1) - tahun_perolehan)
                prior_accum = min(cost, y1 + full_years * (tarif * cost))
                if fiscal_year > tahun_berakhir:
                    prior_accum = cost
            nbv_awal = max(0.0, round(cost - prior_accum, 2))

            if fiscal_year > tahun_berakhir or nbv_awal <= 0:
                curr_depr = 0.0
            elif fiscal_year == tahun_perolehan:
                curr_depr = min(cost, round((tarif * cost) / 12.0 * (13 - bulan_perolehan), 2))
            elif fiscal_year == tahun_berakhir:
                # Remaining useful months in final year
                curr_depr = min(nbv_awal, round(tarif * cost, 2))
            else:
                curr_depr = min(nbv_awal, round(tarif * cost, 2))

        accum = round(min(cost, prior_accum + curr_depr), 2)
        nbv = round(max(0.0, cost - accum), 2)

        computed_assets.append({
            'no': idx,
            'mapping': str(asset.get('mapping') or 'Aset Tetap').strip(),
            'keterangan': str(asset.get('keterangan') or f'Aset #{idx}').strip(),
            'waktu_perolehan': dt.isoformat(),
            'harga_perolehan': cost,
            'golongan': gol,
            'tarif': tarif,
            'metode': 'Garis Lurus',
            'masa_manfaat': masa,
            'bulan_perolehan': bulan_perolehan,
            'tahun_perolehan': tahun_perolehan,
            'tahun_berakhir': tahun_berakhir,
            'nilai_buku_awal': nbv_awal,
            'penyusutan_tahun_berjalan': curr_depr,
            'beda_tetap': beda_tetap,
            'akumulasi_penyusutan': accum,
            'nilai_buku': nbv,
        })
        total_cost += cost
        total_curr_depr += curr_depr
        total_accum += accum
        total_nbv += nbv

    total_curr_depr = round(total_curr_depr, 2)

    # Remove previous Auto-FA rows so Step 2 is idempotent
    base_gl = [r for r in gl_rows if r.get('sumber') != 'Auto-FA']
    fa_journals: List[Dict[str, Any]] = []
    if total_curr_depr > 0:
        ye_date = f'{fiscal_year}-12-31'
        fa_journals = [
            {
                'tanggal': ye_date,
                'kode_akun': depr_expense_code,
                'nama_akun': depr_expense_name,
                'fs': 'PL',
                'ref': f'FA-{fiscal_year}',
                'sumber': 'Auto-FA',
                'keterangan': f'Penyusutan Aset Tetap Tahun {fiscal_year} ({len(computed_assets)} aset)',
                'debet': total_curr_depr,
                'kredit': 0.0,
                'nde_c': 0.0,
                'nde_a': 0.0,
                'ket_fiskal': '',
            },
            {
                'tanggal': ye_date,
                'kode_akun': accum_depr_code,
                'nama_akun': accum_depr_name,
                'fs': 'BS',
                'ref': f'FA-{fiscal_year}',
                'sumber': 'Auto-FA',
                'keterangan': f'Akumulasi Penyusutan Aset Tetap Tahun {fiscal_year}',
                'debet': 0.0,
                'kredit': total_curr_depr,
                'nde_c': 0.0,
                'nde_a': 0.0,
                'ket_fiskal': '',
            },
        ]

    updated_gl = consolidate_gl_rows(base_gl + fa_journals)
    return {
        'fiscal_year': fiscal_year,
        'assets': computed_assets,
        'total_cost': round(total_cost, 2),
        'total_current_depreciation': total_curr_depr,
        'total_accumulated_depreciation': round(total_accum, 2),
        'total_nbv': round(total_nbv, 2),
        'journal_entries': fa_journals,
        'gl_result': updated_gl,
    }


# ==============================================================================
# STEP 3: LINK GL TO TRIAL BALANCE (`TB`)
# ==============================================================================

def parse_tb_workbook(file_bytes: bytes) -> Dict[str, Dict[str, Any]]:
    wb = load_workbook(BytesIO(file_bytes), read_only=True, data_only=True)
    overrides: Dict[str, Dict[str, Any]] = {}
    try:
        ws = wb['TB'] if 'TB' in wb.sheetnames else wb.active
        sample = list(ws.iter_rows(min_row=1, max_row=15, max_col=20, values_only=True))
        hdr_idx = -1
        col_map: Dict[str, int] = {}
        for idx, row in enumerate(sample):
            for c_idx, cell in enumerate(row):
                if cell is None:
                    continue
                t = ' '.join(str(cell).strip().lower().split())
                if t in ('kode akun', 'kode', 'account code'):
                    col_map['kode_akun'] = c_idx
                elif t in ('nama akun', 'account name'):
                    col_map['nama_akun'] = c_idx
                elif t in ('fs', 'bs/pl'):
                    col_map['fs'] = c_idx
                elif t in ('saldo awal', 'opening balance', 'awal'):
                    col_map['saldo_awal'] = c_idx
                elif t in ('aje', 'adjustment'):
                    col_map['aje'] = c_idx
                elif t in ('penggolongan', 'mapping', 'wp mapping'):
                    col_map['penggolongan'] = c_idx
            if 'kode_akun' in col_map:
                hdr_idx = idx
                break
        if hdr_idx < 0:
            return {}

        for row in ws.iter_rows(min_row=hdr_idx + 2, max_col=20, values_only=True):
            if not row:
                continue
            kode = str(row[col_map['kode_akun']] or '').strip()
            if not kode or kode.lower().startswith(('total', 'jumlah')):
                continue
            overrides[kode] = {
                'kode_akun': kode,
                'nama_akun': str(row[col_map['nama_akun']] or '').strip() if 'nama_akun' in col_map and col_map['nama_akun'] < len(row) else '',
                'fs': str(row[col_map['fs']] or '').strip() if 'fs' in col_map and col_map['fs'] < len(row) else '',
                'saldo_awal': round(_to_float(row[col_map['saldo_awal']] if 'saldo_awal' in col_map and col_map['saldo_awal'] < len(row) else 0), 2),
                'aje': round(_to_float(row[col_map['aje']] if 'aje' in col_map and col_map['aje'] < len(row) else 0), 2),
                'penggolongan': str(row[col_map['penggolongan']] or '').strip() if 'penggolongan' in col_map and col_map['penggolongan'] < len(row) else '',
            }
    finally:
        wb.close()
    return overrides


def parse_prior_year_reference(file_bytes: bytes, mode: str = 'B') -> Dict[str, Any]:
    """Parse prior-year TB (Mode B) or full prior-year TB + WP workbook (Mode C).

    Performs exact Saldo Awal rollover for BS accounts, sets PL Saldo Awal = 0,
    rolls prior-year Laba Berjalan (or net PL) into Laba Ditahan, and verifies
    Sum(Saldo Awal) == 0.
    """
    wb = load_workbook(BytesIO(file_bytes), read_only=True, data_only=True)
    prior_tb: Dict[str, Dict[str, Any]] = {}
    prior_wp_years: List[str] = []
    prior_wp_rows: List[Dict[str, Any]] = []
    rolled_laba_berjalan = 0.0

    try:
        # 1. Parse TB sheet (Mode B & Mode C)
        tb_sheet_name = next((s for s in wb.sheetnames if s.strip().lower() == 'tb'), None)
        if not tb_sheet_name:
            tb_sheet_name = next((s for s in wb.sheetnames if 'tb' in s.lower() or 'trial' in s.lower()), wb.sheetnames[0])
        ws_tb = wb[tb_sheet_name]
        sample = list(ws_tb.iter_rows(min_row=1, max_row=15, max_col=20, values_only=True))
        hdr_idx = -1
        col_map: Dict[str, int] = {}
        for idx, row in enumerate(sample):
            for c_idx, cell in enumerate(row):
                if cell is None:
                    continue
                t = ' '.join(str(cell).strip().lower().split())
                if t in ('kode akun', 'kode', 'account code', 'no akun'):
                    col_map['kode_akun'] = c_idx
                elif t in ('nama akun', 'account name', 'nama perkiraan'):
                    col_map['nama_akun'] = c_idx
                elif t in ('fs', 'bs/pl', 'fs (bs/pl)'):
                    col_map['fs'] = c_idx
                elif t in ('saldo akhir after aje', 'saldo akhir', 'ending balance', 'after aje'):
                    col_map['saldo_akhir'] = c_idx
                elif t in ('saldo akhir before aje',) and 'saldo_akhir' not in col_map:
                    col_map['saldo_akhir'] = c_idx
                elif t in ('penggolongan', 'mapping', 'wp mapping'):
                    col_map['penggolongan'] = c_idx
            if 'kode_akun' in col_map:
                hdr_idx = idx
                break

        if hdr_idx >= 0:
            raw_tb_items: List[Dict[str, Any]] = []
            for row in ws_tb.iter_rows(min_row=hdr_idx + 2, max_col=20, values_only=True):
                if not row:
                    continue
                kode = str(row[col_map['kode_akun']] or '').strip()
                if not kode or kode.lower().startswith(('total', 'jumlah')):
                    continue
                nama = str(row[col_map['nama_akun']] or '').strip() if 'nama_akun' in col_map and col_map['nama_akun'] < len(row) else ''
                fs = str(row[col_map['fs']] or '').strip().upper() if 'fs' in col_map and col_map['fs'] < len(row) else ''
                if fs not in ('BS', 'PL'):
                    fs = infer_fs_type(kode, nama)
                saldo_akhir = _to_float(row[col_map['saldo_akhir']] if 'saldo_akhir' in col_map and col_map['saldo_akhir'] < len(row) else 0)
                pengg = str(row[col_map['penggolongan']] or '').strip() if 'penggolongan' in col_map and col_map['penggolongan'] < len(row) else ''
                if not pengg:
                    pengg = infer_penggolongan(kode, nama)
                raw_tb_items.append({
                    'kode_akun': kode,
                    'nama_akun': nama,
                    'fs': fs,
                    'prior_saldo_akhir': saldo_akhir,
                    'penggolongan': pengg,
                })

            # Rollover Laba Berjalan (or unclosed PL net) into Laba Ditahan
            laba_berjalan_codes = [
                it['kode_akun'] for it in raw_tb_items
                if it['fs'] == 'BS' and (
                    it['penggolongan'].lower() == 'laba berjalan'
                    or 'tahun berjalan' in it['nama_akun'].lower()
                    or 'laba berjalan' in it['nama_akun'].lower()
                )
            ]
            laba_ditahan_code = next((
                it['kode_akun'] for it in raw_tb_items
                if it['fs'] == 'BS' and (
                    it['penggolongan'].lower() == 'laba ditahan'
                    or 'ditahan' in it['nama_akun'].lower()
                )
            ), None)

            pl_net = sum(it['prior_saldo_akhir'] for it in raw_tb_items if it['fs'] == 'PL')
            lb_val = sum(it['prior_saldo_akhir'] for it in raw_tb_items if it['kode_akun'] in laba_berjalan_codes)
            rolled_laba_berjalan = round(lb_val if abs(lb_val) > 0.001 else pl_net, 2)

            for it in raw_tb_items:
                kode = it['kode_akun']
                if it['fs'] == 'PL':
                    awal = 0.0
                elif kode in laba_berjalan_codes:
                    awal = 0.0
                elif laba_ditahan_code and kode == laba_ditahan_code:
                    awal = round(it['prior_saldo_akhir'] + rolled_laba_berjalan, 2)
                else:
                    awal = round(it['prior_saldo_akhir'], 2)

                prior_tb[kode] = {
                    'kode_akun': kode,
                    'nama_akun': it['nama_akun'],
                    'fs': it['fs'],
                    'saldo_awal': awal,
                    'prior_saldo_akhir': round(it['prior_saldo_akhir'], 2),
                    'aje': 0.0,
                    'penggolongan': it['penggolongan'],
                }

        # 2. Parse WP sheet (Mode C only)
        if mode == 'C':
            wp_sheet_name = next((s for s in wb.sheetnames if s.strip().lower() == 'wp'), None)
            if not wp_sheet_name:
                wp_sheet_name = next((s for s in wb.sheetnames if 'wp' in s.lower() or 'working' in s.lower()), None)
            if wp_sheet_name:
                ws_wp = wb[wp_sheet_name]
                wp_sample = list(ws_wp.iter_rows(min_row=1, max_row=10, max_col=20, values_only=True))
                year_cols: List[Tuple[int, str]] = []
                spt_col = -1
                for r_i, row in enumerate(wp_sample):
                    for c_i, cell in enumerate(row):
                        if cell is None:
                            continue
                        s = str(cell).strip()
                        if s.lower() == 'penggolongan spt':
                            spt_col = c_i
                        if re.match(r'^20\d{2}(?:\s*\([AC]\))?$', s, re.IGNORECASE):
                            year_cols.append((c_i, s))
                    if year_cols:
                        wp_hdr_row = r_i
                        break
                prior_wp_years = [lbl for _, lbl in year_cols]
                if year_cols:
                    for row in ws_wp.iter_rows(min_row=wp_hdr_row + 2, max_col=20, values_only=True):
                        desc = str(row[0] or '').strip() if len(row) > 0 else ''
                        if not desc:
                            continue
                        spt_val = str(row[spt_col] or '').strip() if 0 <= spt_col < len(row) else ''
                        hist_vals = [round(_to_float(row[c_i] if c_i < len(row) else 0), 2) for c_i, _ in year_cols]
                        prior_wp_rows.append({
                            'description': desc,
                            'penggolongan_spt': spt_val,
                            'hist_values': hist_vals,
                        })
    finally:
        wb.close()

    sum_awal = round(sum(v['saldo_awal'] for v in prior_tb.values()), 2)
    return {
        'mode': mode,
        'prior_tb_accounts': prior_tb,
        'prior_wp_years': prior_wp_years,
        'prior_wp_rows': prior_wp_rows,
        'rollover_summary': {
            'account_count': len(prior_tb),
            'rolled_laba_berjalan': rolled_laba_berjalan,
            'sum_saldo_awal': sum_awal,
            'balanced': abs(sum_awal) < 1.0,
        },
    }


def compute_trial_balance(
    gl_rows: List[Dict[str, Any]],
    account_overrides: Optional[Dict[str, Dict[str, Any]]] = None,
    prior_tb_accounts: Optional[Dict[str, Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    overrides = account_overrides or {}
    prior_tb = prior_tb_accounts or {}
    agg: Dict[str, Dict[str, Any]] = {}
    name_counts: Dict[str, Dict[str, int]] = {}

    for r in gl_rows:
        kode = str(r.get('kode_akun') or '').strip()
        if not kode:
            continue
        raw_nama = str(r.get('nama_akun') or '').strip()
        if raw_nama:
            nc = name_counts.setdefault(kode, {})
            nc[raw_nama] = nc.get(raw_nama, 0) + 1

        item = agg.setdefault(kode, {
            'kode_akun': kode,
            'nama_akun': raw_nama,
            'fs': str(r.get('fs') or '').strip() or infer_fs_type(kode, raw_nama),
            'debit': 0.0,
            'kredit': 0.0,
            'nde_c': 0.0,
            'nde_a': 0.0,
        })
        item['debit'] = round(item['debit'] + _to_float(r.get('debet')), 2)
        item['kredit'] = round(item['kredit'] + _to_float(r.get('kredit')), 2)
        item['nde_c'] = round(item['nde_c'] + _to_float(r.get('nde_c')), 2)
        item['nde_a'] = round(item['nde_a'] + _to_float(r.get('nde_a')), 2)

    # Include accounts from prior-year TB or manual overrides
    for src in (prior_tb, overrides):
        for kode, ov in src.items():
            k = str(kode).strip()
            if k and k not in agg:
                agg[k] = {
                    'kode_akun': k,
                    'nama_akun': str(ov.get('nama_akun') or '').strip(),
                    'fs': str(ov.get('fs') or '').strip() or infer_fs_type(k, str(ov.get('nama_akun') or '')),
                    'debit': 0.0,
                    'kredit': 0.0,
                    'nde_c': 0.0,
                    'nde_a': 0.0,
                }

    tb_rows: List[Dict[str, Any]] = []
    sum_awal = 0.0
    sum_debit = 0.0
    sum_kredit = 0.0
    sum_before = 0.0
    sum_aje = 0.0
    sum_after = 0.0
    unmapped: List[str] = []
    name_conflicts: List[Dict[str, Any]] = []

    for kode in sorted(agg.keys()):
        base = agg[kode]
        ov = overrides.get(kode, {})
        pr = prior_tb.get(kode, {})
        gl_names = name_counts.get(kode, {})
        most_freq_gl_name = max(gl_names.items(), key=lambda kv: kv[1])[0] if gl_names else ''

        if len(gl_names) > 1:
            name_conflicts.append({
                'kode_akun': kode,
                'variants': list(gl_names.keys()),
            })

        # Priority 1: Prior-year TB Nama Akun (or explicit user override)
        # Priority 2: Most frequent non-empty Nama Akun in GL
        nama = str(
            ov.get('nama_akun')
            or pr.get('nama_akun')
            or most_freq_gl_name
            or base['nama_akun']
            or f'Akun {kode}'
        ).strip()

        fs = str(ov.get('fs') or pr.get('fs') or base['fs'] or infer_fs_type(kode, nama)).strip()
        if fs not in ('BS', 'PL'):
            fs = infer_fs_type(kode, nama)

        saldo_awal = round(_to_float(ov['saldo_awal'] if 'saldo_awal' in ov else pr.get('saldo_awal', 0.0)), 2)
        aje = round(_to_float(ov.get('aje', 0.0)), 2)
        penggolongan = str(ov.get('penggolongan') or pr.get('penggolongan') or '').strip() or infer_penggolongan(kode, nama)

        saldo_before = round(saldo_awal + base['debit'] - base['kredit'], 2)
        saldo_after = round(saldo_before + aje, 2)

        if not penggolongan and (saldo_awal != 0 or base['debit'] != 0 or base['kredit'] != 0 or saldo_after != 0):
            unmapped.append(f'{kode} - {nama}')

        tb_rows.append({
            'kode_akun': kode,
            'nama_akun': nama,
            'fs': fs,
            'saldo_awal': saldo_awal,
            'debit': base['debit'],
            'kredit': base['kredit'],
            'saldo_before_aje': saldo_before,
            'aje': aje,
            'saldo_after_aje': saldo_after,
            'note': str(ov.get('note') or '').strip(),
            'penggolongan': penggolongan,
            'nde_c': base['nde_c'],
            'nde_a': base['nde_a'],
            'has_name_conflict': len(gl_names) > 1,
            'name_variants': list(gl_names.keys()),
        })
        sum_awal += saldo_awal
        sum_debit += base['debit']
        sum_kredit += base['kredit']
        sum_before += saldo_before
        sum_aje += aje
        sum_after += saldo_after

    return {
        'rows': tb_rows,
        'unmapped_accounts': unmapped,
        'name_conflicts': name_conflicts,
        'checks': {
            'sum_saldo_awal': round(sum_awal, 2),
            'sum_debit': round(sum_debit, 2),
            'sum_kredit': round(sum_kredit, 2),
            'debit_kredit_diff': round(sum_debit - sum_kredit, 2),
            'sum_saldo_before': round(sum_before, 2),
            'sum_aje': round(sum_aje, 2),
            'sum_saldo_after': round(sum_after, 2),
            'awal_balanced': abs(sum_awal) < 1.0,
            'mutation_balanced': abs(sum_debit - sum_kredit) < 1.0,
            'akhir_balanced': abs(sum_after) < 1.0,
        },
    }


# ==============================================================================
# STEP 4: WORKING PAPER (`WP`) & SPT 1771 CORPORATE TAX CALCULATION
# ==============================================================================

def compute_pasal_31e_tax(pkp: float, gross_turnover: float) -> float:
    if pkp <= 0:
        return 0.0
    if gross_turnover <= 0 or gross_turnover < 4_800_000_000:
        return round(pkp * 0.11, 0)
    if gross_turnover > 50_000_000_000:
        return round(pkp * 0.22, 0)
    # Proportional facility for 4.8B <= turnover <= 50B
    pkp_fasilitas = (4_800_000_000.0 / gross_turnover) * pkp
    pkp_non_fasilitas = pkp - pkp_fasilitas
    return round(pkp_fasilitas * 0.11 + pkp_non_fasilitas * 0.22, 0)


def compute_working_paper(
    tb_rows: List[Dict[str, Any]],
    gl_rows: List[Dict[str, Any]],
    prior_year_values: Optional[Dict[str, float]] = None,
    pph_22: float = 0.0,
    pph_25: float = 0.0,
    prior_mode: str = 'A',
    prior_wp_years: Optional[List[str]] = None,
    prior_wp_rows: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    prior = prior_year_values or {}
    hist_years = list(prior_wp_years or [])
    hist_map = {
        str(r.get('description') or '').strip().lower(): r
        for r in (prior_wp_rows or [])
    }

    # Aggregate TB by Penggolongan
    by_group_before: Dict[str, float] = {}
    by_group_after: Dict[str, float] = {}
    for row in tb_rows:
        grp = str(row.get('penggolongan') or '').strip()
        if not grp:
            continue
        by_group_before[grp] = round(by_group_before.get(grp, 0.0) + _to_float(row.get('saldo_before_aje')), 2)
        by_group_after[grp] = round(by_group_after.get(grp, 0.0) + _to_float(row.get('saldo_after_aje')), 2)

    lines: List[Dict[str, Any]] = []
    totals: Dict[str, Dict[str, float]] = {
        sec: {'before': 0.0, 'after': 0.0}
        for sec in ('ASSET', 'ASSET_FIXED', 'LIABILITY', 'EQUITY', 'REVENUE', 'COGS', 'OPEX', 'OTHER')
    }

    for spec in WP_TEMPLATE_LINES:
        desc = spec['desc']
        sec = spec['section']
        sign = spec['sign']
        b_val = round(sign * by_group_before.get(desc, 0.0), 2)
        a_val = round(sign * by_group_after.get(desc, 0.0), 2)
        h_row = hist_map.get(desc.lower(), {})
        spt_caption = str(h_row.get('penggolongan_spt') or '').strip() or spec['spt']
        h_vals = list(h_row.get('hist_values') or ([0.0] * len(hist_years)))
        lines.append({
            'description': desc,
            'section': sec,
            'sign': sign,
            'prior': round(_to_float(prior.get(desc, 0.0)), 2),
            'hist_values': h_vals,
            'before_aje': b_val,
            'after_aje': a_val,
            'penggolongan_spt': spt_caption,
        })
        if sec in totals:
            totals[sec]['before'] = round(totals[sec]['before'] + b_val, 2)
            totals[sec]['after'] = round(totals[sec]['after'] + a_val, 2)

    # Profit before tax
    gross_profit_before = round(totals['REVENUE']['before'] - totals['COGS']['before'], 2)
    gross_profit_after = round(totals['REVENUE']['after'] - totals['COGS']['after'], 2)
    op_profit_before = round(gross_profit_before - totals['OPEX']['before'], 2)
    op_profit_after = round(gross_profit_after - totals['OPEX']['after'], 2)
    ebt_before = round(op_profit_before + totals['OTHER']['before'], 2)
    ebt_after = round(op_profit_after + totals['OTHER']['after'], 2)

    # Fiscal Corrections from GL NDE (C) & NDE (A) by Keterangan Fiskal
    fiscal_by_label_c: Dict[str, float] = {}
    fiscal_by_label_a: Dict[str, float] = {}
    for r in gl_rows:
        kf = str(r.get('ket_fiskal') or '').strip()
        if not kf:
            continue
        fiscal_by_label_c[kf] = round(fiscal_by_label_c.get(kf, 0.0) + _to_float(r.get('nde_c')), 2)
        fiscal_by_label_a[kf] = round(fiscal_by_label_a.get(kf, 0.0) + _to_float(r.get('nde_a')), 2)

    # Auto-pull Final (Pendapatan Bunga Bank) if marked Final or present in GL without explicit NDE
    bunga_bank_after = next((l['after_aje'] for l in lines if l['description'] == 'Pendapatan Bunga Bank'), 0.0)
    bunga_bank_before = next((l['before_aje'] for l in lines if l['description'] == 'Pendapatan Bunga Bank'), 0.0)
    if 'Final' not in fiscal_by_label_c and bunga_bank_before != 0:
        fiscal_by_label_c['Final'] = -bunga_bank_before
    if 'Final' not in fiscal_by_label_a and bunga_bank_after != 0:
        fiscal_by_label_a['Final'] = -bunga_bank_after

    fiscal_lines = []
    koreksi_before = 0.0
    koreksi_after = 0.0
    for fc in FISCAL_CORRECTION_LINES:
        lbl = fc['label']
        vc = round(fiscal_by_label_c.get(lbl, 0.0), 2)
        va = round(fiscal_by_label_a.get(lbl, 0.0), 2)
        fiscal_lines.append({
            'label': lbl,
            'type': fc['type'],
            'before_aje': vc,
            'after_aje': va,
        })
        koreksi_before += vc
        koreksi_after += va

    koreksi_before = round(koreksi_before, 2)
    koreksi_after = round(koreksi_after, 2)

    neto_fiskal_before = round(ebt_before + koreksi_before, 2)
    neto_fiskal_after = round(ebt_after + koreksi_after, 2)

    pkp_before = float(int(neto_fiskal_before // 1000) * 1000) if neto_fiskal_before > 0 else 0.0
    pkp_after = float(int(neto_fiskal_after // 1000) * 1000) if neto_fiskal_after > 0 else 0.0

    turnover_before = totals['REVENUE']['before'] + bunga_bank_before
    turnover_after = totals['REVENUE']['after'] + bunga_bank_after

    pph_before = compute_pasal_31e_tax(pkp_before, turnover_before)
    pph_after = compute_pasal_31e_tax(pkp_after, turnover_after)

    # Update Laba Berjalan line (matches EBT so Assets = Liabilities + Equity)
    for l in lines:
        if l['description'] == 'Laba Berjalan':
            l['before_aje'] = ebt_before
            l['after_aje'] = ebt_after
            totals['EQUITY']['before'] = round(totals['EQUITY']['before'] + l['before_aje'], 2)
            totals['EQUITY']['after'] = round(totals['EQUITY']['after'] + l['after_aje'], 2)

    total_assets_before = round(totals['ASSET']['before'] + totals['ASSET_FIXED']['before'], 2)
    total_assets_after = round(totals['ASSET']['after'] + totals['ASSET_FIXED']['after'], 2)
    total_liab_eq_before = round(totals['LIABILITY']['before'] + totals['EQUITY']['before'], 2)
    total_liab_eq_after = round(totals['LIABILITY']['after'] + totals['EQUITY']['after'], 2)

    # Compute vertical-analysis % per line
    rev_b = totals['REVENUE']['before']
    rev_a = totals['REVENUE']['after']
    for l in lines:
        sec = l['section']
        if sec in ('ASSET', 'ASSET_FIXED'):
            db, da = total_assets_before, total_assets_after
        elif sec in ('LIABILITY', 'EQUITY', 'EQUITY_CURRENT'):
            db, da = total_liab_eq_before, total_liab_eq_after
        else:
            db, da = rev_b, rev_a
        l['pct_before'] = round((l['before_aje'] / db) * 100.0, 2) if db else 0.0
        l['pct_after'] = round((l['after_aje'] / da) * 100.0, 2) if da else 0.0

    bs_diff_before = round(total_assets_before - total_liab_eq_before, 2)
    bs_diff_after = round(total_assets_after - total_liab_eq_after, 2)

    kredit_pajak = round(_to_float(pph_22) + _to_float(pph_25), 2)
    pph_kurang_lebih = round(pph_after - kredit_pajak, 2)

    return {
        'prior_mode': prior_mode,
        'hist_years': hist_years,
        'lines': lines,
        'fiscal_lines': fiscal_lines,
        'summary': {
            'total_assets_before': total_assets_before,
            'total_assets_after': total_assets_after,
            'total_liab_eq_before': total_liab_eq_before,
            'total_liab_eq_after': total_liab_eq_after,
            'bs_diff_before': bs_diff_before,
            'bs_diff_after': bs_diff_after,
            'bs_balanced': abs(bs_diff_after) < 1.0,
            'revenue_before': totals['REVENUE']['before'],
            'revenue_after': totals['REVENUE']['after'],
            'cogs_before': totals['COGS']['before'],
            'cogs_after': totals['COGS']['after'],
            'gross_profit_before': gross_profit_before,
            'gross_profit_after': gross_profit_after,
            'opex_before': totals['OPEX']['before'],
            'opex_after': totals['OPEX']['after'],
            'ebt_before': ebt_before,
            'ebt_after': ebt_after,
            'koreksi_before': koreksi_before,
            'koreksi_after': koreksi_after,
            'neto_fiskal_before': neto_fiskal_before,
            'neto_fiskal_after': neto_fiskal_after,
            'pkp_before': pkp_before,
            'pkp_after': pkp_after,
            'pph_terutang_before': pph_before,
            'pph_terutang_after': pph_after,
            'pph_22': round(_to_float(pph_22), 2),
            'pph_25': round(_to_float(pph_25), 2),
            'pph_kurang_lebih': pph_kurang_lebih,
        },
    }


# ==============================================================================
# STEP 5: BALANCE SHEET (`BS`) & PROFIT AND LOSS (`PL`)
# ==============================================================================

BS_LEFT_CURRENT = [
    'Kas dan Setara Kas',
    'Piutang Usaha',
    'Biaya Dibayar di Muka',
    'Pajak Dibayar di Muka',
    'Persediaan',
]
BS_LEFT_FIXED = [
    'Aset Tetap',
    'Akumulasi Penyusutan Aset Tetap',
]
BS_RIGHT_LIAB = [
    'Hutang Usaha',
    'Hutang Bank',
    'Hutang Pajak',
    'Biaya yang Masih Harus Dibayar',
]
BS_RIGHT_EQUITY = [
    'Modal',
    'Saldo Laba / (Rugi) Ditahan',
    'Saldo Laba / (Rugi) Tahun Berjalan',
]

PL_OPEX_CAPTIONS = [
    'Beban Gaji, Upah, dan THR',
    'Beban Sewa',
    'Beban Bongkar Muat',
    'Beban Administrasi dan RTK',
    'Beban Profesional',
    'Beban Konsumsi',
    'Beban Utilitas',
    'Beban Penyusutan Aset Tetap',
    'Beban Pemeliharaan Aset Tetap',
    'Beban Pajak',
    'Beban Umum dan Administrasi Lain',
]
PL_OTHER_CAPTIONS = [
    'Pendapatan Bunga Bank',
    'Beban Bunga Bank',
    'Beban Administrasi Bank',
]


def compute_financial_statements(wp_result: Dict[str, Any]) -> Dict[str, Any]:
    lines = wp_result['lines']
    fiscal_lines = wp_result['fiscal_lines']
    summary = wp_result['summary']

    by_spt: Dict[str, float] = {}
    for l in lines:
        spt = l['penggolongan_spt']
        by_spt[spt] = round(by_spt.get(spt, 0.0) + _to_float(l['after_aje']), 2)

    # Balance Sheet
    aktiva_lancar = [{'label': c, 'amount': by_spt.get(c, 0.0)} for c in BS_LEFT_CURRENT]
    aktiva_tetap = [{'label': c, 'amount': by_spt.get(c, 0.0)} for c in BS_LEFT_FIXED]
    kewajiban = [{'label': c, 'amount': by_spt.get(c, 0.0)} for c in BS_RIGHT_LIAB]
    ekuitas = [{'label': c, 'amount': by_spt.get(c, 0.0)} for c in BS_RIGHT_EQUITY]

    total_aktiva_lancar = round(sum(x['amount'] for x in aktiva_lancar), 2)
    total_aktiva_tetap = round(sum(x['amount'] for x in aktiva_tetap), 2)
    total_aktiva = round(total_aktiva_lancar + total_aktiva_tetap, 2)

    total_kewajiban = round(sum(x['amount'] for x in kewajiban), 2)
    total_ekuitas = round(sum(x['amount'] for x in ekuitas), 2)
    total_pasiva = round(total_kewajiban + total_ekuitas, 2)
    bs_diff = round(total_aktiva - total_pasiva, 2)

    # Profit & Loss
    beda_waktu_depr = sum(f['after_aje'] for f in fiscal_lines if f['type'] == 'Beda Waktu')
    beda_tetap_other = sum(f['after_aje'] for f in fiscal_lines if f['label'] != 'Final' and f['type'] == 'Beda Tetap')
    final_bunga = sum(f['after_aje'] for f in fiscal_lines if f['label'] == 'Final')

    penjualan_kom = by_spt.get('Penjualan', 0.0)
    hpp_kom = by_spt.get('Harga Pokok Penjualan', 0.0)
    laba_kotor_kom = round(penjualan_kom - hpp_kom, 2)

    opex_rows = []
    for cap in PL_OPEX_CAPTIONS:
        kom = by_spt.get(cap, 0.0)
        bt = -beda_tetap_other if cap == 'Beban Umum dan Administrasi Lain' else 0.0
        bw = -beda_waktu_depr if cap == 'Beban Penyusutan Aset Tetap' else 0.0
        fiskal = round(kom - bt - bw, 2)
        opex_rows.append({'label': cap, 'komersial': kom, 'beda_tetap': bt, 'beda_waktu': bw, 'fiskal': fiskal})

    total_opex_kom = round(sum(r['komersial'] for r in opex_rows), 2)
    total_opex_fiskal = round(sum(r['fiskal'] for r in opex_rows), 2)
    laba_op_kom = round(laba_kotor_kom - total_opex_kom, 2)
    laba_op_fiskal = round(laba_kotor_kom - total_opex_fiskal, 2)

    other_rows = []
    for cap in PL_OTHER_CAPTIONS:
        kom = by_spt.get(cap, 0.0)
        bt = final_bunga if cap == 'Pendapatan Bunga Bank' else 0.0
        bw = 0.0
        fiskal = round(kom + bt + bw, 2)
        other_rows.append({'label': cap, 'komersial': kom, 'beda_tetap': bt, 'beda_waktu': bw, 'fiskal': fiskal})

    total_other_kom = round(sum(r['komersial'] for r in other_rows), 2)
    total_other_fiskal = round(sum(r['fiskal'] for r in other_rows), 2)

    ebt_kom = round(laba_op_kom + total_other_kom, 2)
    ebt_fiskal = round(laba_op_fiskal + total_other_fiskal, 2)
    pl_wp_diff = round(ebt_fiskal - summary['neto_fiskal_after'], 2)

    return {
        'bs': {
            'aktiva_lancar': aktiva_lancar,
            'total_aktiva_lancar': total_aktiva_lancar,
            'aktiva_tetap': aktiva_tetap,
            'total_aktiva_tetap': total_aktiva_tetap,
            'total_aktiva': total_aktiva,
            'kewajiban': kewajiban,
            'total_kewajiban': total_kewajiban,
            'ekuitas': ekuitas,
            'total_ekuitas': total_ekuitas,
            'total_pasiva': total_pasiva,
            'diff': bs_diff,
            'balanced': abs(bs_diff) < 1.0,
        },
        'pl': {
            'penjualan': {'komersial': penjualan_kom, 'beda_tetap': 0.0, 'beda_waktu': 0.0, 'fiskal': penjualan_kom},
            'hpp': {'komersial': hpp_kom, 'beda_tetap': 0.0, 'beda_waktu': 0.0, 'fiskal': hpp_kom},
            'laba_kotor': {'komersial': laba_kotor_kom, 'fiskal': laba_kotor_kom},
            'opex_rows': opex_rows,
            'total_opex': {'komersial': total_opex_kom, 'fiskal': total_opex_fiskal},
            'laba_operasi': {'komersial': laba_op_kom, 'fiskal': laba_op_fiskal},
            'other_rows': other_rows,
            'total_other': {'komersial': total_other_kom, 'fiskal': total_other_fiskal},
            'ebt': {'komersial': ebt_kom, 'fiskal': ebt_fiskal},
            'pkp': summary['pkp_after'],
            'pph_terutang': summary['pph_terutang_after'],
            'pph_22': summary['pph_22'],
            'pph_25': summary['pph_25'],
            'pph_kurang_lebih': summary['pph_kurang_lebih'],
            'wp_tie_out_diff': pl_wp_diff,
            'tied_out': abs(pl_wp_diff) < 1.0,
        },
    }
