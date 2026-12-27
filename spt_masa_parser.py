"""Parser for Indonesian Tax Return PDFs (SPT Masa): CoreTax (2025+) & Legacy DJP Online (<=2024).

Supports:
- PPN (CoreTax SPT Masa PPN & Legacy Formulir 1111 + 1111 AB)
- PPh Unifikasi (CoreTax & Legacy e-Bupot Unifikasi)
- PPh Pasal 21/26 (CoreTax & Legacy e-Bupot 21/26)
"""
from __future__ import annotations

from io import BytesIO
import re
from typing import Any, Dict, List, Optional, Tuple

import pdfplumber

MONTH_MAP = {
    'januari': 1, 'january': 1, 'jan': 1,
    'februari': 2, 'february': 2, 'feb': 2,
    'maret': 3, 'march': 3, 'mar': 3,
    'april': 4, 'apr': 4,
    'mei': 5, 'may': 5,
    'juni': 6, 'june': 6, 'jun': 6,
    'juli': 7, 'july': 7, 'jul': 7,
    'agustus': 8, 'august': 8, 'agu': 8, 'agt': 8,
    'september': 9, 'sep': 9, 'sept': 9,
    'oktober': 10, 'october': 10, 'okt': 10,
    'november': 11, 'nov': 11, 'nopember': 11,
    'desember': 12, 'december': 12, 'des': 12,
}

ID_NUM_RE = re.compile(r'-?\d{1,3}(?:\.\d{3})+|-?\d+')


def parse_id_number(token: str) -> float:
    s = token.strip()
    if not s or s == '-':
        return 0.0
    neg = False
    if s.startswith('(') and s.endswith(')'):
        neg = True
        s = s[1:-1].strip()
    s = s.replace('.', '').replace(',', '.')
    try:
        val = float(s)
        return -val if neg else val
    except ValueError:
        return 0.0


def extract_numbers_from_line(line: str) -> List[float]:
    return [parse_id_number(m) for m in ID_NUM_RE.findall(line)]


def detect_format_and_type(text: str, forced_format: str = 'auto') -> Tuple[str, str]:
    low = text.lower()
    tax_type = 'UNKNOWN'
    detected_fmt = 'coretax'

    # 1. Detect Tax Type
    if 'spt masa ppn' in low or 'pajak pertambahan nilai' in low or 'formulir 1111' in low or '1111 ab' in low:
        tax_type = 'PPN'
    elif 'unifikasi' in low or '411128' in low or 'pph yang disetor sendiri' in low or 'pajak penghasilan setor sendiri' in low:
        tax_type = 'PPh Unifikasi'
    elif 'pasal 21' in low or 'pegawai tetap' in low or '411121-100' in low:
        tax_type = 'PPh 21'

    # 2. Detect Format (CoreTax vs Legacy)
    if tax_type == 'PPN':
        if 'dpp nilai lain/dpp' in low or 'faktur pajak kode 04 dan 05' in low or 'i.a.9' in low or 'kode 04 dan 05' in low:
            detected_fmt = 'coretax'
        elif 'formulir 1111' in low or '1111 ab' in low or 'harus dipungut sendiri' in low:
            detected_fmt = 'legacy'
    elif tax_type == 'PPh Unifikasi':
        if ('setor sendiri' in low and '411128' in low) or 'pajak penghasilan setor sendiri' in low or 'kjs :' in low or 'kjs:' in low:
            detected_fmt = 'coretax'
        elif 'i. pph yang disetor sendiri' in low or 'pemotongan/pemungutan' in low:
            detected_fmt = 'legacy'
    elif tax_type == 'PPh 21':
        if 'b. pajak penghasilan pasal 21' in low and ('kap-kjs' in low or '411121-100' in low):
            detected_fmt = 'coretax'
        elif 'pegawai tetap' in low and 'penerima pensiun berkala' in low:
            detected_fmt = 'legacy'

    fmt = detected_fmt if forced_format in ('auto', '', None) else forced_format
    return fmt, tax_type


def extract_metadata(text: str) -> Dict[str, Any]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    # Header block = lines before section A. IDENTITAS or I. PENYERAHAN/PPH
    header_lines: List[str] = []
    for l in lines[:15]:
        if re.match(r'^(A\.\s*IDENTITAS|I\.\s*PENYERAHAN|I\.\s*PPH)', l, re.IGNORECASE):
            break
        header_lines.append(l)
    header_text = '\n'.join(header_lines) if header_lines else '\n'.join(lines[:10])

    nama_wp = ''
    npwp = ''
    masa = 0
    tahun = 0
    pembetulan = 0
    status_label = 'NORMAL'

    # NPWP
    m_npwp = re.search(r'NPWP(?:/NIK)?\s*[:\-]\s*([0-9.\-]+)', text, re.IGNORECASE)
    if m_npwp:
        npwp = m_npwp.group(1).strip()

    # Nama WP / PKP
    for pat in (
        r'NAMA\s+PKP\s*[:\-]\s*(.+?)(?:\s+NPWP|$)',
        r'A\.2\s+NAMA\s*[:\-]\s*(.+)',
        r'NAMA\s+WP\s*[:\-]\s*(.+?)(?:\s+NPWP|$)',
        r'NAMA\s*[:\-]\s*(.+?)(?:\s+NPWP|$)',
    ):
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            cand = m.group(1).strip()
            if cand and not cand.lower().startswith(('pitria', 'wajib pajak')):
                nama_wp = cand
                break

    # Masa & Tahun Pajak in header_text
    # Case A: "9 2026 NORMAL"
    m_num_dt = re.search(r'\b(\d{1,2})\s+(20\d{2})\s+(NORMAL|PEMBETULAN(?:\s+KE[- ]?\d+)?)', header_text, re.IGNORECASE)
    if m_num_dt:
        masa = int(m_num_dt.group(1))
        tahun = int(m_num_dt.group(2))
        status_label = m_num_dt.group(3).upper()

    # Case B: "November 2025" or "September 2026"
    if not masa:
        for m_name, m_num in MONTH_MAP.items():
            m_dt = re.search(rf'\b{m_name}\s+(20\d{{2}})\b', header_text, re.IGNORECASE)
            if m_dt:
                masa = m_num
                tahun = int(m_dt.group(1))
                break

    # Case C: "Masa Pajak : 01 / 2024" or "01-2024"
    if not masa:
        m_slash = re.search(r'Masa\s+Pajak\s*[:\-]?\s*(\d{1,2})\s*[/\-]\s*(20\d{2})', header_text, re.IGNORECASE)
        if m_slash:
            masa = int(m_slash.group(1))
            tahun = int(m_slash.group(2))

    # Status SPT in header_text (ignore column title "Normal/Pembetulan")
    cleaned_hdr = re.sub(r'Normal/Pembetulan', '', header_text, flags=re.IGNORECASE)
    if re.search(r'\bNORMAL\b', cleaned_hdr, re.IGNORECASE):
        pembetulan = 0
        status_label = 'NORMAL'
    else:
        m_pb = re.search(r'PEMBETULAN(?:\s*(?:KE[- ]?)?(\d+))?', cleaned_hdr, re.IGNORECASE)
        if m_pb:
            pembetulan = int(m_pb.group(1)) if m_pb.group(1) else 1
            status_label = f'PEMBETULAN ke-{pembetulan}'

    return {
        'nama_wp': nama_wp,
        'npwp': npwp,
        'masa': masa if 1 <= masa <= 12 else 1,
        'tahun': tahun or 2025,
        'pembetulan': pembetulan,
        'status_code': f'P{pembetulan}',
        'status_label': status_label,
    }


def _collect_section_block(lines: List[str], start_pat: str, end_pats: Tuple[str, ...]) -> List[str]:
    collecting = False
    out = []
    for l in lines:
        if not collecting and re.search(start_pat, l, re.IGNORECASE):
            collecting = True
            out.append(l)
            continue
        if collecting:
            if any(re.search(ep, l, re.IGNORECASE) for ep in end_pats):
                break
            out.append(l)
    return out


# ==============================================================================
# CORETAX PARSERS (2025+)
# ==============================================================================

def _parse_coretax_ppn(text: str) -> Dict[str, Any]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    data: Dict[str, Any] = {
        'I.A.1': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.2': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.3': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.4': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.5': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.6': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.7': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.8': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.9': {'dpp': 0.0, 'ppn': 0.0},
        'I.B': {'dpp': 0.0, 'ppn': 0.0},
        'II.A': {'dpp': 0.0, 'ppn': 0.0},
        'II.B': {'dpp': 0.0, 'ppn': 0.0},
        'II.C': {'dpp': 0.0, 'ppn': 0.0},
        'II.D': {'dpp': 0.0, 'ppn': 0.0},
        'II.E': {'dpp': 0.0, 'ppn': 0.0},
        'II.F': {'dpp': 0.0, 'ppn': 0.0},
        'II.H': {'dpp': 0.0, 'ppn': 0.0},
        'II.I': {'dpp': 0.0, 'ppn': 0.0},
        'III.B': 0.0,
        'III.D': 0.0,
        'III.F': 0.0,
        'III.H_1': '',
        'III.H_2': '',
        'III.H_3': '',
    }

    sec1 = _collect_section_block(lines, r'^I\.\s*PENYERAHAN', (r'^II\.\s*PEROLEHAN',))
    sec2 = _collect_section_block(lines, r'^II\.\s*PEROLEHAN', (r'^III\.\s*PENGHITUNGAN',))
    sec3 = _collect_section_block(lines, r'^III\.\s*PENGHITUNGAN', (r'^IV\.\s*PPN',))

    def _nums_without_prefix(line: str, prefix_re: str) -> List[float]:
        stripped = re.sub(prefix_re, '', line).strip()
        # Also remove "Pasal 16E" / "Kode 04 dan 05" numbers inside description
        stripped = re.sub(r'Kode\s+[\d,\s]+(?:dan\s+\d+)?', '', stripped, flags=re.IGNORECASE)
        stripped = re.sub(r'Pasal\s+\d+\w*', '', stripped, flags=re.IGNORECASE)
        return extract_numbers_from_line(stripped)

    # Section I
    for l in sec1:
        if re.match(r'^1\.\s*Ekspor', l, re.IGNORECASE):
            nums = _nums_without_prefix(l, r'^1\.')
            if nums:
                data['I.A.1']['dpp'] = nums[0]
        elif re.match(r'^([2-9])\.', l):
            idx = re.match(r'^([2-9])\.', l).group(1)
            nums = _nums_without_prefix(l, r'^[2-9]\.')
            if len(nums) >= 4:
                data[f'I.A.{idx}'] = {'dpp': nums[0], 'ppn': nums[2]}
            elif len(nums) == 3:
                data[f'I.A.{idx}'] = {'dpp': nums[0], 'ppn': nums[1]}
            elif len(nums) == 2:
                data[f'I.A.{idx}'] = {'dpp': nums[0], 'ppn': nums[1]}
        elif re.match(r'^B\.\s*Penyerahan', l, re.IGNORECASE):
            nums = _nums_without_prefix(l, r'^B\.')
            if nums:
                data['I.B']['dpp'] = nums[0]

    # Section II
    for l in sec2:
        m = re.match(r'^([A-I])\.', l)
        if not m:
            continue
        code = m.group(1)
        if code == 'G':
            continue
        nums = _nums_without_prefix(l, r'^[A-I]\.')
        if code in ('E', 'F'):
            if nums:
                data[f'II.{code}']['ppn'] = nums[-1]
        elif code == 'I':
            if nums:
                data['II.I']['dpp'] = nums[0]
        elif code in ('A', 'B', 'C', 'D', 'H'):
            if len(nums) >= 4:
                data[f'II.{code}'] = {'dpp': nums[0], 'ppn': nums[2]}
            elif len(nums) == 3:
                data[f'II.{code}'] = {'dpp': nums[0], 'ppn': nums[1]}
            elif len(nums) == 2:
                data[f'II.{code}'] = {'dpp': nums[0], 'ppn': nums[1]}

    # Section III
    for l in sec3:
        if re.match(r'^B\.', l):
            nums = _nums_without_prefix(l, r'^B\.')
            if nums:
                data['III.B'] = nums[-1]
        elif re.match(r'^D\.', l):
            nums = _nums_without_prefix(l, r'^D\.')
            if nums:
                data['III.D'] = nums[-1]
        elif re.match(r'^F\.', l):
            nums = _nums_without_prefix(l, r'^F\.')
            if nums:
                data['III.F'] = nums[-1]
        if 'dikompensasikan' in l.lower() and re.search(r'[xv✓]\s*1\.', l, re.IGNORECASE):
            data['III.H_1'] = 'v'
        if 'pengembalian pendahuluan' in l.lower() and re.search(r'[xv✓]\s*2\.', l, re.IGNORECASE):
            data['III.H_2'] = 'v'
        if 'pemeriksaan' in l.lower() and re.search(r'[xv✓]\s*3\.', l, re.IGNORECASE):
            data['III.H_3'] = 'v'

    return data


def _parse_coretax_unifikasi(text: str) -> Dict[str, Any]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    rows: Dict[str, List[float]] = {
        '1': [0.0] * 6, '2': [0.0] * 6, '3': [0.0] * 6, '4': [0.0] * 6, '5': [0.0] * 6,
    }
    kjs_rows: Dict[str, List[float]] = {}
    payments: List[Dict[str, Any]] = []

    for l in lines:
        m_main = re.match(r'^([1-5])\s+PPh\s+Pasal\s+(?:4\s+ayat\s+2|15|22|23|26)\b(.*)$', l, re.IGNORECASE)
        if m_main:
            idx = m_main.group(1)
            nums = extract_numbers_from_line(m_main.group(2))
            if len(nums) >= 6:
                rows[idx] = nums[-6:]
            elif len(nums) >= 3:
                padded = nums + [0.0] * (6 - len(nums))
                rows[idx] = padded[:6]
            continue

        m_kjs = re.match(r'^KJS\s*[:\-]\s*(\d{6}-\d{3})\b(.*)$', l, re.IGNORECASE)
        if m_kjs:
            kjs = m_kjs.group(1)
            nums = extract_numbers_from_line(m_kjs.group(2))
            if nums:
                kjs_rows[kjs] = nums

        # Payment block (NTPN)
        m_ntpn = re.search(r'\b([A-Z0-9]{16})\b.*?(\d{2}[-/]\d{2}[-/]20\d{2}|\d{4}-\d{2}-\d{2})', l)
        if m_ntpn and ('ntpn' in text.lower() or 'setor' in text.lower()):
            nums = extract_numbers_from_line(l[m_ntpn.end():])
            payments.append({
                'ntpn': m_ntpn.group(1),
                'tanggal': m_ntpn.group(2),
                'nominal': nums[-1] if nums else 0.0,
            })

    return {'rows': rows, 'kjs_rows': kjs_rows, 'payments': payments}


def _parse_coretax_pph21(text: str) -> Dict[str, Any]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    data: Dict[str, Any] = {
        'B_1': 0.0, 'B_2': 0.0, 'B_3': 0.0, 'B_5': 0.0, 'B_DTP': 0.0,
        'C_1': 0.0, 'C_2': 0.0, 'C_3': 0.0, 'C_5': 0.0, 'C_DTP': 0.0,
        'ntpn': '', 'tanggal_setor': '',
    }

    section = ''
    sub = ''
    for l in lines:
        if re.match(r'^B\.\s*PAJAK PENGHASILAN PASAL 21', l, re.IGNORECASE):
            section = 'B'
            continue
        if re.match(r'^C\.\s*PAJAK PENGHASILAN PASAL 26', l, re.IGNORECASE):
            section = 'C'
            continue
        if re.match(r'^I\.\s*', l):
            sub = 'I'
            continue
        if re.match(r'^II\.\s*', l):
            sub = 'II'
            continue

        if section in ('B', 'C'):
            m_item = re.match(r'^([1-6])\.\s*(.+)$', l)
            if m_item:
                item_no = m_item.group(1)
                rest = re.sub(r'41112[17]-\d{3}', '', m_item.group(2))
                rest = re.sub(r'\(1-2-3\)|\(4-5\)|Pasal\s+2[16]|SP2D', '', rest, flags=re.IGNORECASE)
                nums = extract_numbers_from_line(rest)
                val = nums[-1] if nums else 0.0
                if sub == 'II' and item_no == '1':
                    data[f'{section}_DTP'] = val
                elif sub == 'I' and item_no in ('1', '2', '3', '5'):
                    data[f'{section}_{item_no}'] = val

        m_ntpn = re.search(r'\b([A-Z0-9]{16})\b.*?(\d{2}[-/]\d{2}[-/]20\d{2}|\d{4}-\d{2}-\d{2})', l)
        if m_ntpn and not data['ntpn']:
            data['ntpn'] = m_ntpn.group(1)
            data['tanggal_setor'] = m_ntpn.group(2)

    return data


# ==============================================================================
# LEGACY DJP ONLINE PARSERS (<= 2024)
# ==============================================================================

def _parse_legacy_ppn(text: str) -> Dict[str, Any]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    data: Dict[str, Any] = {
        'I.A.1': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.2': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.3': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.4': {'dpp': 0.0, 'ppn': 0.0},
        'I.A.5': {'dpp': 0.0, 'ppn': 0.0},
        'I.B': {'dpp': 0.0, 'ppn': 0.0},
        'II.B': 0.0,
        'II.E': 0.0,
        'II.G_ntpn': '',
        'II.H': '',
        'AB_I_A': {'dpp': 0.0, 'ppn': 0.0},
        'AB_I_B1': {'dpp': 0.0, 'ppn': 0.0},
        'AB_I_B2': {'dpp': 0.0, 'ppn': 0.0},
        'AB_I_C1': {'dpp': 0.0, 'ppn': 0.0},
        'AB_I_C2': {'dpp': 0.0, 'ppn': 0.0},
        'AB_I_C3': {'dpp': 0.0, 'ppn': 0.0},
        'AB_I_C4': {'dpp': 0.0, 'ppn': 0.0},
        'AB_II_A': {'dpp': 0.0, 'ppn': 0.0},
        'AB_II_B': {'dpp': 0.0, 'ppn': 0.0},
        'AB_II_C': {'dpp': 0.0, 'ppn': 0.0},
        'AB_III_B1': 0.0,
        'AB_III_B2': 0.0,
        'AB_III_B3': 0.0,
    }
    in_ab = False
    for l in lines:
        if '1111 ab' in l.lower():
            in_ab = True
        if not in_ab:
            m = re.match(r'^([1-5])\.\s+', l)
            if m:
                idx = m.group(1)
                nums = extract_numbers_from_line(re.sub(r'^[1-5]\.', '', l))
                if len(nums) >= 2:
                    data[f'I.A.{idx}'] = {'dpp': nums[0], 'ppn': nums[1]}
                elif len(nums) == 1:
                    data[f'I.A.{idx}'] = {'dpp': nums[0], 'ppn': 0.0}
            elif re.match(r'^B\.\s*Tidak Terutang', l, re.IGNORECASE):
                nums = extract_numbers_from_line(l[2:])
                if nums:
                    data['I.B']['dpp'] = nums[0]
            elif re.match(r'^B\.\s*PPN\s+(?:yang\s+)?Disetor\s+Dimuka', l, re.IGNORECASE):
                nums = extract_numbers_from_line(l[2:])
                if nums:
                    data['II.B'] = nums[-1]
            elif re.match(r'^E\.\s*PPN\s+Kurang', l, re.IGNORECASE):
                nums = extract_numbers_from_line(l[2:])
                if nums:
                    data['II.E'] = nums[-1]
        else:
            if re.match(r'^A\.\s*Ekspor', l, re.IGNORECASE):
                nums = extract_numbers_from_line(l[2:])
                if nums:
                    data['AB_I_A'] = {'dpp': nums[0], 'ppn': nums[1] if len(nums) > 1 else 0.0}
            elif re.match(r'^A\.\s*Impor', l, re.IGNORECASE):
                nums = extract_numbers_from_line(l[2:])
                if len(nums) >= 2:
                    data['AB_II_A'] = {'dpp': nums[0], 'ppn': nums[1]}
            elif re.match(r'^B\.\s*Perolehan\s+BKP/JKP\s+dari\s+Dalam\s+Negeri', l, re.IGNORECASE):
                nums = extract_numbers_from_line(l[2:])
                if len(nums) >= 2:
                    data['AB_II_B'] = {'dpp': nums[0], 'ppn': nums[1]}
            elif re.match(r'^C\.\s*Impor\s+atau\s+Perolehan', l, re.IGNORECASE):
                nums = extract_numbers_from_line(l[2:])
                if len(nums) >= 2:
                    data['AB_II_C'] = {'dpp': nums[0], 'ppn': nums[1]}
    return data


def _parse_legacy_unifikasi(text: str) -> Dict[str, Any]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    rows: Dict[str, List[float]] = {str(i): [0.0, 0.0, 0.0] for i in (1, 2, 4, 5, 6, 7, 8, 11)}
    payments: List[Dict[str, Any]] = []
    for l in lines:
        m = re.match(r'^(1|2|4|5|6|7|8|11)\.\s*(.+)$', l)
        if m:
            idx = m.group(1)
            cleaned = re.sub(r'PASAL\s+\d+(?:\s+AYAT\s*\(\d+\))?', '', m.group(2), flags=re.IGNORECASE)
            nums = extract_numbers_from_line(cleaned)
            if len(nums) >= 3:
                rows[idx] = nums[-3:]
            elif len(nums) == 1:
                rows[idx] = [nums[0], 0.0, nums[0]]
        m_ntpn = re.search(r'\b([A-Z0-9]{16})\b.*?(\d{2}[-/]\d{2}[-/]20\d{2}|\d{4}-\d{2}-\d{2})', l)
        if m_ntpn:
            nums = extract_numbers_from_line(l[m_ntpn.end():])
            payments.append({'ntpn': m_ntpn.group(1), 'tanggal': m_ntpn.group(2), 'nominal': nums[-1] if nums else 0.0})
    return {'rows': rows, 'payments': payments}


def _parse_legacy_pph21(text: str) -> Dict[str, Any]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    keys = ['1', '2', '3', '4a', '4b', '4c', '4d', '4e', '4f', '5', '6', '7', '8', '9', '10', '12', '13', '16', '18']
    rows: Dict[str, List[float]] = {k: [0.0, 0.0, 0.0] for k in keys}
    ntpn = ''
    tgl = ''
    for l in lines:
        m = re.match(r'^(4[a-f]|1[0-8]|[1-9])\.\s*(.+)$', l, re.IGNORECASE)
        if m:
            k = m.group(1).lower()
            if k in rows:
                cleaned = re.sub(r'Pasal\s+2[16]', '', m.group(2), flags=re.IGNORECASE)
                nums = extract_numbers_from_line(cleaned)
                if len(nums) >= 3:
                    rows[k] = nums[-3:]
                elif len(nums) == 1:
                    rows[k] = [0.0, 0.0, nums[0]]
        m_ntpn = re.search(r'\b([A-Z0-9]{16})\b.*?(\d{2}[-/]\d{2}[-/]20\d{2}|\d{4}-\d{2}-\d{2})', l)
        if m_ntpn and not ntpn:
            ntpn = m_ntpn.group(1)
            tgl = m_ntpn.group(2)
    return {'rows': rows, 'ntpn': ntpn, 'tanggal': tgl}


# ==============================================================================
# PUBLIC ENTRYPOINT
# ==============================================================================

def parse_spt_masa_pdf(file_bytes: bytes, filename: str, forced_format: str = 'auto') -> Dict[str, Any]:
    with pdfplumber.open(BytesIO(file_bytes)) as pdf:
        text = '\n'.join((p.extract_text() or '') for p in pdf.pages)

    if not text.strip():
        raise ValueError(f'{filename}: PDF tidak memiliki lapisan teks yang dapat dibaca.')

    fmt, tax_type = detect_format_and_type(text, forced_format)
    if tax_type == 'UNKNOWN':
        raise ValueError(f'{filename}: Jenis SPT Masa (PPN / PPh Unifikasi / PPh 21) tidak dikenali.')

    meta = extract_metadata(text)

    if fmt == 'coretax':
        if tax_type == 'PPN':
            payload = _parse_coretax_ppn(text)
        elif tax_type == 'PPh Unifikasi':
            payload = _parse_coretax_unifikasi(text)
        else:
            payload = _parse_coretax_pph21(text)
    else:
        if tax_type == 'PPN':
            payload = _parse_legacy_ppn(text)
        elif tax_type == 'PPh Unifikasi':
            payload = _parse_legacy_unifikasi(text)
        else:
            payload = _parse_legacy_pph21(text)

    return {
        'filename': filename,
        'format': fmt,
        'tax_type': tax_type,
        'meta': meta,
        'data': payload,
    }
