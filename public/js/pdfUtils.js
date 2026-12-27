// Client-side PDF text & line extraction using pdfjs-dist (global pdfjsLib)

export async function extractPdfPages(arrayBuffer) {
  if (!window.pdfjsLib) {
    throw new Error('pdf.js belum termuat. Periksa koneksi internet.');
  }
  const doc = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    // Group items into lines by y-coordinate (transform[5])
    const lineBuckets = [];
    for (const item of content.items) {
      const str = (item.str || '').trim();
      if (!str) continue;
      const x = item.transform[4];
      const y = item.transform[5];
      let bucket = lineBuckets.find((b) => Math.abs(b.y - y) <= 3.0);
      if (!bucket) {
        bucket = { y, items: [] };
        lineBuckets.push(bucket);
      }
      bucket.items.push({ x, str });
    }
    // Sort top-to-bottom (higher y first in PDF coords)
    lineBuckets.sort((a, b) => b.y - a.y);
    const lines = [];
    const rows = [];
    for (const b of lineBuckets) {
      b.items.sort((a, c) => a.x - c.x);
      lines.push(b.items.map((i) => i.str).join(' '));
      rows.push(b.items);
    }
    pages.push({ pageNumber: p, text: lines.join('\n'), lines, rows });
  }
  return pages;
}
