"""ConvertRK multi-bank: PDF rekening koran menjadi satu sheet GL berformat asli.
Jalankan: uvicorn app:app --host 0.0.0.0 --port 8080
"""
from __future__ import annotations

import base64
from copy import copy
from decimal import Decimal
import hashlib
from io import BytesIO
import os
from pathlib import Path
from typing import List
import xml.etree.ElementTree as ET
import zipfile

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from openpyxl import load_workbook

from multi_bank_parser import ParsingError, expand_uploads, parse_bank_pdf

GagalBaca = ParsingError

# ====== 1. MENGISI TEMPLATE EXCEL ASLI (FORMAT BANK) ======
# Bank_template.xlsx adalah versi KOSONG dan anonim dari file Bank(1).xlsx.
# Font, warna, border, tinggi header, dan lebar kolom tetap dari file contoh.
# Semua transaksi masuk ke SATU sheet GL, hanya 10 kolom A:J.

BASE_DIR = Path(__file__).resolve().parent
TEMPLATE = BASE_DIR / 'Bank_template.xlsx'
STATIC_DIR = BASE_DIR / 'static'
KOLOM = [
    'Tanggal', 'No. Bukti', 'Kode Akun', 'Kode Lawan Akun', 'Nama Akun',
    'Uraian', 'Debet', 'Kredit', 'Saldo', 'Nama Vendor',
]


def teks_aman_excel(value) -> str:
    """Singkirkan karakter XML ilegal, agar hasil XLSX dapat dibuka Excel."""
    text = str(value)
    text = ''.join(
        ch for ch in text
        if (ord(ch) in (9, 10, 13) or 32 <= ord(ch) <= 0xD7FF
            or 0xE000 <= ord(ch) <= 0xFFFD or 0x10000 <= ord(ch) <= 0x10FFFF)
        and (ord(ch) & 0xFFFF) not in (0xFFFE, 0xFFFF)
    )[:32767]
    # Penting: jangan izinkan keterangan dari PDF menjadi rumus Excel.
    if text.startswith(('=', '+', '-', '@')):
        text = "'" + text[:32766]
    return text


def buat_excel(statements, company: str, code: str) -> bytes:
    """Konversi PDF ke 1 sheet GL menggunakan style ASLI Bank(1).xlsx."""
    if not TEMPLATE.is_file():
        raise GagalBaca(
            'Bank_template.xlsx tidak ditemukan. Pastikan file ini berada '
            'di folder yang sama dengan app.py (termasuk saat deploy).'
        )
    try:
        book = load_workbook(TEMPLATE, keep_links=False)
        if len(book.worksheets) != 1:
            raise GagalBaca('Template harus berisi hanya satu sheet.')
        ws = book.active
        ws.title = 'GL'
        header = [ws.cell(5, col).value for col in range(1, 11)]
        if header != KOLOM:
            raise GagalBaca('Header Bank_template.xlsx tidak sesuai contoh Buku Bank.')

        # Salin style asli sebelum membuat ulang data. _style berisi seluruh
        # atribut font, color, border, alignment, protection, dan num format.
        saldo_style = [copy(ws.cell(7, col)._style) for col in range(1, 11)]
        mutasi_style = [copy(ws.cell(8, col)._style) for col in range(1, 11)]
        original_row7_height = ws.row_dimensions[7].height
        original_row8_height = ws.row_dimensions[8].height

        # Isi lama template memang kosong, namun bersihkan kembali agar
        # jika template diganti pengguna tidak ada transaksi yang tersisa.
        for row in ws.iter_rows(min_row=7, max_row=ws.max_row, max_col=10):
            for cell in row:
                cell.value = None
        ws['A1'] = teks_aman_excel(company.strip() or 'BUKU BANK')
        ws['A2'] = 'Buku Bank'
        year_set = sorted({s['year'] for s in statements})
        ws['A3'] = year_set[0] if len(year_set) == 1 else ', '.join(map(str, year_set))

        bank_code = (
            int(code) if code.isdigit() and len(code) <= 14
            and not code.startswith('0') else teks_aman_excel(code)
        )
        row_num = 7
        statements = sorted(statements, key=lambda s: (
            s['rekening'], s['year'], s['month'], s['file']))
        for stmt in statements:
            # Satu baris SALDO BANK AWAL untuk tiap periode/rekening.
            # Bukan mutasi, sehingga tidak dihitung sebagai debit/kredit.
            for col in range(1, 11):
                ws.cell(row_num, col)._style = copy(saldo_style[col - 1])
            ws.cell(row_num, 6).value = (
                f'SALDO BANK AWAL - {stmt["bank"]} - {stmt["rekening"]} '
                f'- {stmt["month"]:02d}/{stmt["year"]}'
            )
            ws.cell(row_num, 9).value = float(stmt['saldo_awal'])
            ws.row_dimensions[row_num].height = original_row7_height
            row_num += 1

            for item in stmt['transactions']:
                values = [
                    item['tanggal'], None, bank_code, None, None,
                    teks_aman_excel(item['uraian']),
                    float(item['debet']) if item['debet'] else None,
                    float(item['kredit']) if item['kredit'] else None,
                    float(item['saldo']), None,
                ]
                for col, value in enumerate(values, 1):
                    cell = ws.cell(row_num, col)
                    cell._style = copy(mutasi_style[col - 1])
                    cell.value = value
                # Multi-baris keterangan tetap lengkap. Styling tidak berubah.
                lines = item['uraian'].count('\n') + 1
                ws.row_dimensions[row_num].height = (
                    min(110, max(17, 14 * lines + 4)) if lines > 1
                    else original_row8_height
                )
                row_num += 1

        # Hapus area sisa kosong dari template agar satu-satunya tabel
        # berakhir di transaksi terakhir; tidak ada data bank contoh.
        if ws.max_row >= row_num:
            ws.delete_rows(row_num, ws.max_row - row_num + 1)
        # Header, font, border, format tanggal/angka, dan lebar kolom
        # sengaja TIDAK diubah agar sesuai persis dengan contoh.

        buffer = BytesIO()
        book.save(buffer)
        result = buffer.getvalue()
        book.close()

        # Pemeriksaan internal struktur agar Excel tidak meminta repair.
        with zipfile.ZipFile(BytesIO(result)) as archive:
            broken = archive.testzip()
            if broken:
                raise GagalBaca(f'File XLSX korup: {broken}')
            for name in archive.namelist():
                if name.endswith(('.xml', '.rels')):
                    ET.fromstring(archive.read(name))
        checked = load_workbook(BytesIO(result), read_only=True, keep_links=False)
        try:
            if checked.sheetnames != ['GL']:
                raise GagalBaca('Output bukan satu sheet GL.')
            if [checked['GL'].cell(5, c).value for c in range(1, 11)] != KOLOM:
                raise GagalBaca('Header output berubah.')
            if checked['GL'].max_row != row_num - 1:
                raise GagalBaca('Jumlah baris output tidak sesuai transaksi.')
        finally:
            checked.close()
        return result
    except GagalBaca:
        raise
    except Exception as exc:
        raise GagalBaca(f'Gagal membuat Excel: {type(exc).__name__}: {exc}') from exc


# ====== 2. FASTAPI WEB APPLICATION ======

class _UploadedBytes:
    """Adapter file upload FastAPI agar kompatibel dengan expand_uploads."""

    def __init__(self, name: str, data: bytes):
        self.name = name
        self._data = data

    def getvalue(self) -> bytes:
        return self._data


app = FastAPI(title='ConvertRK Multi-Bank', version='2.0.0')
if STATIC_DIR.is_dir():
    app.mount('/static', StaticFiles(directory=str(STATIC_DIR)), name='static')


@app.get('/health')
async def health():
    return {'status': 'ok'}


@app.get('/', response_class=HTMLResponse)
async def index():
    index_path = STATIC_DIR / 'index.html'
    if not index_path.is_file():
        raise HTTPException(status_code=404, detail='Frontend tidak ditemukan.')
    return HTMLResponse(index_path.read_text(encoding='utf-8'))


@app.post('/api/convert')
async def convert_pdfs(
    company: str = Form('BUKU BANK'),
    code: str = Form('111'),
    files: List[UploadFile] = File(...),
):
    if not files:
        raise HTTPException(status_code=400, detail='Pilih minimal satu file PDF atau ZIP.')

    uploaded_items = []
    for f in files:
        raw = await f.read()
        filename = f.filename or 'dokumen.pdf'
        if not filename.lower().endswith(('.pdf', '.zip')):
            raise HTTPException(
                status_code=400,
                detail=f'Format file tidak didukung: {filename}. Gunakan PDF atau ZIP.',
            )
        uploaded_items.append(_UploadedBytes(filename, raw))

    try:
        candidates = expand_uploads(uploaded_items)
        if not candidates:
            raise ParsingError('Tidak ditemukan PDF dalam unggahan.')

        statements = []
        failures = []
        dupes = []
        seen = set()

        for filename, content in candidates:
            sha = hashlib.sha256(content).hexdigest()
            if sha in seen:
                dupes.append(f'{filename}: file identik sudah diproses, tidak dimasukkan dua kali.')
                continue
            seen.add(sha)
            try:
                statements.append(parse_bank_pdf(content, filename))
            except ParsingError as err:
                failures.append(f'{filename}: {err}')

        if not statements:
            raise ParsingError('Tidak ada PDF berhasil diproses.\n' + '\n'.join(failures))

        output_bytes = buat_excel(statements, company, code.strip() or '111')
    except ParsingError as err:
        return JSONResponse(status_code=422, content={'error': str(err)})

    issues = [
        {'file': s['file'], 'message': msg}
        for s in statements
        for msg in s['warnings']
    ]
    has_critical_issues = any(
        not ('dihitung dari transaksi pertama' in item['message']
             or 'memakai saldo transaksi terakhir' in item['message'])
        for item in issues
    )

    recap = [
        {
            'bank': s['bank'],
            'file': s['file'],
            'rekening': s['rekening'],
            'periode': f'{s["month"]:02d}/{s["year"]}',
            'transaksi': len(s['transactions']),
            'saldo_awal': float(s['saldo_awal']),
            'debet': float(s['debet']),
            'kredit': float(s['kredit']),
            'saldo_akhir': float(s['saldo_akhir']),
            'status': 'SESUAI' if not s['warnings'] else 'CATATAN/PERLU CEK',
        }
        for s in statements
    ]

    preview = []
    for s in statements:
        for t in s['transactions'][:10]:
            preview.append({
                'bank': s['bank'],
                'tanggal': str(t['tanggal']),
                'uraian': t['uraian'],
                'debet': float(t['debet']),
                'kredit': float(t['kredit']),
                'saldo': float(t['saldo']),
            })

    total_transactions = sum(len(s['transactions']) for s in statements)
    total_debet = float(sum((s['debet'] for s in statements), Decimal(0)))
    total_kredit = float(sum((s['kredit'] for s in statements), Decimal(0)))

    return {
        'summary': {
            'total_transactions': total_transactions,
            'total_debet': total_debet,
            'total_kredit': total_kredit,
            'has_critical_issues': has_critical_issues,
        },
        'failures': failures,
        'dupes': dupes,
        'issues': issues,
        'recap': recap,
        'preview': preview,
        'excel_base64': base64.b64encode(output_bytes).decode('ascii'),
        'filename': 'GL_Rekening_Koran.xlsx',
    }


if __name__ == '__main__':
    import uvicorn

    uvicorn.run(
        app,
        host='0.0.0.0',
        port=int(os.environ.get('PORT', '8080')),
    )

