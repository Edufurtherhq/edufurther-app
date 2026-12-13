import { imagePdf, jpegInfo } from './imagePdf';

/** A minimal JPEG header: SOI, an APP0 to skip, then SOF0 (w×h, n channels), EOI. */
function jpeg(w: number, h: number, components = 3): Uint8Array {
  return new Uint8Array([
    0xff,
    0xd8,
    0xff,
    0xe0,
    0x00,
    0x04,
    0x00,
    0x00,
    0xff,
    0xc0,
    0x00,
    0x11,
    0x08,
    h >> 8,
    h & 0xff,
    w >> 8,
    w & 0xff,
    components,
    ...new Array(3 * components).fill(0),
    0xff,
    0xd9,
  ]);
}
const text = (b: Uint8Array) => new TextDecoder('latin1').decode(b);
const PAGE = { width: 1080, height: 1350 };

describe('jpegInfo', () => {
  it('reads the frame header past other segments', () => {
    expect(jpegInfo(jpeg(1080, 1350))).toEqual({ width: 1080, height: 1350, components: 3 });
  });
  it('refuses what is not a JPEG', () => {
    expect(() => jpegInfo(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toThrow('not a JPEG');
  });
});

describe('imagePdf', () => {
  const pages = [jpeg(1080, 1350), jpeg(1080, 1350), jpeg(1080, 1350, 1)];
  const pdf = imagePdf(pages, PAGE);
  const s = text(pdf);

  it('a PDF 1.4 file with a binary comment, ending in %%EOF', () => {
    expect(s.startsWith('%PDF-1.4\n%')).toBe(true);
    expect([...pdf.slice(10, 14)].every((b) => b > 127)).toBe(true);
    expect(s.endsWith('%%EOF\n')).toBe(true);
  });

  it('one 1080×1350 pt page per image, in order, each drawing its own image edge to edge', () => {
    expect(s).toContain('/Type /Pages /Kids [3 0 R 6 0 R 9 0 R] /Count 3');
    expect(s.match(/\/Type \/Page /g)).toHaveLength(3);
    expect(s.match(/\/MediaBox \[0 0 1080 1350\]/g)).toHaveLength(3);
    expect(s).toContain('/XObject << /Im0 5 0 R >> >> /Contents 4 0 R');
    expect(s.match(/q 1080 0 0 1350 0 0 cm \/Im0 Do Q/g)).toHaveLength(3);
  });

  it('each JPEG goes in untouched, as DCTDecode with its own size, channels and length', () => {
    expect(s.match(/\/Filter \/DCTDecode/g)).toHaveLength(3);
    expect(s).toContain(
      `/Width 1080 /Height 1350 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pages[0]!.length}`,
    );
    expect(s).toContain('/ColorSpace /DeviceGray');
    const start = s.indexOf('stream\n', s.indexOf('5 0 obj')) + 'stream\n'.length;
    expect([...pdf.slice(start, start + pages[0]!.length)]).toEqual([...pages[0]!]);
  });

  it('the xref points at every object, entries 20 bytes, and startxref at the table', () => {
    const startxref = Number(/startxref\n(\d+)\n%%EOF/.exec(s)![1]);
    expect(s.slice(startxref, startxref + 4)).toBe('xref');
    const head = /xref\n0 (\d+)\n/.exec(s.slice(startxref))!;
    const size = Number(head[1]);
    expect(size).toBe(12);
    expect(s).toContain(`/Size ${size} /Root 1 0 R`);
    const table = s.slice(startxref + head[0].length);
    expect(table.slice(0, 20)).toBe('0000000000 65535 f\r\n');
    for (let n = 1; n < size; n++) {
      const entry = table.slice(n * 20, n * 20 + 20);
      expect(entry).toMatch(/^\d{10} 00000 n\r\n$/);
      const off = Number(entry.slice(0, 10));
      expect(s.slice(off, off + `${n} 0 obj`.length)).toBe(`${n} 0 obj`);
    }
  });

  it('the content stream length is exact', () => {
    const m = /4 0 obj\n<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/.exec(s)!;
    expect(m[2]!.length).toBe(Number(m[1]));
  });

  it('refuses no pages, and a JPEG of an unknown colour model', () => {
    expect(() => imagePdf([], PAGE)).toThrow();
    expect(() => imagePdf([jpeg(10, 10, 2)], PAGE)).toThrow('2 channels');
  });
});
