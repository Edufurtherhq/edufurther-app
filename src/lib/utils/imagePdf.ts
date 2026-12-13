/**
 * An image-only PDF: one JPEG per page, drawn edge to edge (the LinkedIn
 * carousel, PRD 32). Written by hand because it needs nothing a PDF library
 * adds: each JPEG goes in as-is (DCTDecode, no re-encoding), one page each,
 * with a cross-reference table so every reader opens it without repair.
 */

export type PdfPageSize = { width: number; height: number };

/** A JPEG's pixel size and channels, from its start-of-frame marker. */
export function jpegInfo(jpeg: Uint8Array): { width: number; height: number; components: number } {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('not a JPEG');
  let i = 2;
  while (i + 9 < jpeg.length) {
    if (jpeg[i] !== 0xff) throw new Error('bad JPEG marker');
    const marker = jpeg[i + 1]!;
    const len = (jpeg[i + 2]! << 8) | jpeg[i + 3]!;
    // SOF0–SOF15, less DHT (C4), JPG (C8) and DAC (CC), which share the range.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return {
        height: (jpeg[i + 5]! << 8) | jpeg[i + 6]!,
        width: (jpeg[i + 7]! << 8) | jpeg[i + 8]!,
        components: jpeg[i + 9]!,
      };
    }
    i += 2 + len;
  }
  throw new Error('JPEG has no frame header');
}

const enc = new TextEncoder();
const COLOR: Readonly<Record<number, string>> = {
  1: '/DeviceGray',
  3: '/DeviceRGB',
  4: '/DeviceCMYK',
};

/**
 * The PDF's bytes: page n shows jpegs[n] scaled to `page` (points). Objects:
 * 1 catalog, 2 page tree, then per page its page, content stream and image.
 */
export function imagePdf(jpegs: readonly Uint8Array[], page: PdfPageSize): Uint8Array<ArrayBuffer> {
  if (jpegs.length === 0) throw new Error('a PDF needs at least one page');
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let at = 0;
  const put = (p: Uint8Array | string) => {
    const b = typeof p === 'string' ? enc.encode(p) : p;
    parts.push(b);
    at += b.length;
  };
  const obj = (n: number, body: string) => {
    offsets[n] = at;
    put(`${n} 0 obj\n${body}\nendobj\n`);
  };

  // The binary comment tells transfer tools the file is binary.
  put('%PDF-1.4\n');
  put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const w = page.width;
  const h = page.height;
  const pageObj = (i: number) => 3 + i * 3;
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(
    2,
    `<< /Type /Pages /Kids [${jpegs.map((_, i) => `${pageObj(i)} 0 R`).join(' ')}] /Count ${jpegs.length} >>`,
  );
  jpegs.forEach((jpeg, i) => {
    const p = pageObj(i);
    const info = jpegInfo(jpeg);
    const colour = COLOR[info.components];
    if (!colour) throw new Error(`JPEG with ${info.components} channels`);
    obj(
      p,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] ` +
        `/Resources << /XObject << /Im0 ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`,
    );
    const draw = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
    obj(p + 1, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    offsets[p + 2] = at;
    put(
      `${p + 2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${info.width} /Height ${info.height} ` +
        `/ColorSpace ${colour} /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    );
    put(jpeg);
    put('\nendstream\nendobj\n');
  });

  const size = 3 + jpegs.length * 3;
  const xref = at;
  // Each entry is exactly 20 bytes: 10-digit offset, 5-digit generation, flag, CRLF.
  let table = `xref\n0 ${size}\n0000000000 65535 f\r\n`;
  for (let n = 1; n < size; n++) table += `${String(offsets[n]).padStart(10, '0')} 00000 n\r\n`;
  put(table);
  put(`trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(at);
  let o = 0;
  for (const b of parts) {
    out.set(b, o);
    o += b.length;
  }
  return out;
}
