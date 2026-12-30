/**
 * Ensures the Amharic PDF pipeline can embed the Ethiopic font, paginate long
 * reports and stamp page numbers — without a browser.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';

let buildPdf: typeof import('../src/lib/pdf').buildPdf;

beforeAll(async () => {
  const regular = await readFile('src/assets/fonts/NotoSansEthiopic-Regular.ttf');
  const semibold = await readFile('src/assets/fonts/NotoSansEthiopic-SemiBold.ttf');
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    const bytes = url.includes('SemiBold') ? semibold : regular;
    return new Response(bytes, { status: 200, headers: { 'content-type': 'font/ttf' } });
  }) as typeof fetch;
  ({ buildPdf } = await import('../src/lib/pdf'));
});

describe('Amharic PDF export', () => {
  it('builds a multi-page Ethiopic PDF with footers', async () => {
    const paragraphs = Array.from(
      { length: 40 },
      (_, index) =>
        `ክፍል ${index + 1}፦ ይህ የኑዛዜ ሪፖርት ምሳሌ ነው። ሐሳብን፣ ተግባርንና የልብን ሁኔታ በጸጥታ መመርመር ይጠቅማል። ንስሐ የካህን አገልግሎት ነው።`,
    );
    const bytes = await buildPdf({
      title: 'የኑዛዜ የግል ዝግጅት ሪፖርት',
      subtitle: 'የንስሐና የመንፈሳዊ ሕይወት ዝግጅት',
      meta: ['ቀን፦ መስከረም 20, 2019 ዓ.ም', 'ምርመራ፦ አጠቃላይ'],
      sections: [
        { heading: '፩. አጠቃላይ እይታ', paragraphs: ['በዚህ ምርመራ 252 ጥያቄዎች ተመልሰዋል።'] },
        { heading: '፪. ጉዳዮች', bullets: ['በየቀኑ ጸሎት ማድረግ ተግዳሮት ሆኗል።', 'ለካህን መጠየቅ የሚገባ ጉዳይ።'] },
        { heading: '፫. ዝርዝር', paragraphs },
      ],
      footerNote: 'ይህ ሰነድ በኑዛዜ በመሣሪያው ላይ ተፈጥሯል።',
      confidential: true,
    });

    expect(bytes.byteLength).toBeGreaterThan(10_000);
    const header = new TextDecoder('latin1').decode(bytes.slice(0, 5));
    expect(header).toBe('%PDF-');

    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPageCount()).toBeGreaterThan(1);
    expect(parsed.getTitle()).toContain('ኑዛዜ');
    expect(parsed.getCreator()).toContain('NUZAZE');
  }, 60_000);
});
