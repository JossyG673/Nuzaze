/**
 * NUZAZE — PDF export.
 *
 * Amharic/Ge'ez rendering is guaranteed by embedding the Noto Sans Ethiopic
 * TrueType fonts (regular + bold) as Unicode CID fonts. Everything is generated
 * locally in the browser; nothing is uploaded.
 */

import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import regularFontUrl from '../assets/fonts/NotoSansEthiopic-Regular.ttf?url';
import semiboldFontUrl from '../assets/fonts/NotoSansEthiopic-SemiBold.ttf?url';
import { formatEthiopian, formatGregorian, toEthiopianClock } from './ethiopianCalendar';
import { todayEthiopian } from './ethiopianCalendar';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 54;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

const INK = rgb(0.17, 0.1, 0.07);
const SOFT = rgb(0.42, 0.35, 0.3);
const GOLD = rgb(0.66, 0.51, 0.17);
const BRAND = rgb(0.35, 0.1, 0.17);
const RULE = rgb(0.85, 0.79, 0.7);

export interface PdfSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface PdfDocumentSpec {
  title: string;
  subtitle?: string;
  meta?: string[];
  sections: PdfSection[];
  footerNote?: string;
  confidential?: boolean;
}

let cachedFonts: { regular: ArrayBuffer; bold: ArrayBuffer } | null = null;

async function loadFonts(): Promise<{ regular: ArrayBuffer; bold: ArrayBuffer }> {
  if (cachedFonts) return cachedFonts;
  const [regular, bold] = await Promise.all([
    fetch(regularFontUrl).then((response) => response.arrayBuffer()),
    fetch(semiboldFontUrl).then((response) => response.arrayBuffer()),
  ]);
  cachedFonts = { regular, bold };
  return cachedFonts;
}

interface Renderer {
  doc: PDFDocument;
  pages: PDFPage[];
  page: PDFPage;
  y: number;
  regular: PDFFont;
  bold: PDFFont;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  const paragraphs = text.split('\n');
  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      lines.push('');
      continue;
    }
    const words = paragraph.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) lines.push(current);
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        // Break very long tokens character by character (rare in Amharic prose).
        let chunk = '';
        for (const char of word) {
          if (font.widthOfTextAtSize(chunk + char, size) > maxWidth) {
            lines.push(chunk);
            chunk = char;
          } else {
            chunk += char;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function newPage(renderer: Renderer): void {
  const page = renderer.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  renderer.pages.push(page);
  renderer.page = page;
  renderer.y = PAGE_HEIGHT - MARGIN - 24;
}

function ensureSpace(renderer: Renderer, needed: number): void {
  if (renderer.y - needed < MARGIN + 40) newPage(renderer);
}

function drawParagraph(
  renderer: Renderer,
  text: string,
  options: { size?: number; font?: PDFFont; color?: typeof INK; indent?: number; lineGap?: number } = {},
): void {
  const size = options.size ?? 10.5;
  const font = options.font ?? renderer.regular;
  const color = options.color ?? INK;
  const indent = options.indent ?? 0;
  const lineGap = options.lineGap ?? 1.55;
  const lines = wrapText(text, font, size, CONTENT_WIDTH - indent);
  for (const line of lines) {
    ensureSpace(renderer, size * lineGap);
    if (line) {
      renderer.page.drawText(line, {
        x: MARGIN + indent,
        y: renderer.y - size,
        size,
        font,
        color,
      });
    }
    renderer.y -= size * lineGap;
  }
}

function drawSectionHeading(renderer: Renderer, text: string): void {
  ensureSpace(renderer, 46);
  renderer.y -= 12;
  renderer.page.drawText(text, { x: MARGIN, y: renderer.y - 12, size: 12.5, font: renderer.bold, color: BRAND });
  renderer.y -= 20;
  renderer.page.drawLine({
    start: { x: MARGIN, y: renderer.y + 4 },
    end: { x: MARGIN + 44, y: renderer.y + 4 },
    thickness: 1.6,
    color: GOLD,
  });
  renderer.y -= 6;
}

export async function buildPdf(spec: PdfDocumentSpec): Promise<Uint8Array> {
  const fonts = await loadFonts();
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(fonts.regular, { subset: true });
  const bold = await doc.embedFont(fonts.bold, { subset: true });

  const firstPage = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const renderer: Renderer = {
    doc,
    pages: [firstPage],
    page: firstPage,
    y: PAGE_HEIGHT - MARGIN - 30,
    regular,
    bold,
  };

  doc.setTitle(spec.title);
  doc.setAuthor('ኑዛዜ — NUZAZE');
  doc.setSubject('የንስሐና የመንፈሳዊ ሕይወት ዝግጅት');
  doc.setCreator('NUZAZE');
  doc.setProducer('NUZAZE (pdf-lib)');

  // Title block
  renderer.page.drawText('ኑዛዜ', { x: MARGIN, y: renderer.y, size: 11, font: bold, color: GOLD });
  renderer.page.drawText('NUZAZE', {
    x: PAGE_WIDTH - MARGIN - bold.widthOfTextAtSize('NUZAZE', 9),
    y: renderer.y,
    size: 9,
    font: bold,
    color: SOFT,
  });
  renderer.y -= 16;
  renderer.page.drawLine({
    start: { x: MARGIN, y: renderer.y },
    end: { x: PAGE_WIDTH - MARGIN, y: renderer.y },
    thickness: 0.8,
    color: RULE,
  });
  renderer.y -= 26;

  drawParagraph(renderer, spec.title, { size: 18, font: bold, color: BRAND, lineGap: 1.45 });
  renderer.y -= 2;
  if (spec.subtitle) drawParagraph(renderer, spec.subtitle, { size: 10.5, color: SOFT, lineGap: 1.5 });

  const eth = todayEthiopian();
  const now = new Date();
  const dateLine = `${formatEthiopian(eth)}  ·  ${formatGregorian(
    { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() },
    { amharic: true },
  )}  ·  ${toEthiopianClock(now.getHours(), now.getMinutes())} ሰዓት`;
  drawParagraph(renderer, dateLine, { size: 9, color: SOFT, lineGap: 1.6 });

  for (const meta of spec.meta ?? []) {
    drawParagraph(renderer, meta, { size: 9.5, color: SOFT, lineGap: 1.55 });
  }

  if (spec.confidential) {
    renderer.y -= 6;
    drawParagraph(renderer, 'የግል ሰነድ — ለግል አገልግሎት ብቻ። በፍቃድህ ያለ ማንም ማየት የለበትም።', {
      size: 9,
      color: GOLD,
      lineGap: 1.5,
    });
  }

  for (const section of spec.sections) {
    drawSectionHeading(renderer, section.heading);
    for (const paragraph of section.paragraphs ?? []) {
      drawParagraph(renderer, paragraph);
      renderer.y -= 4;
    }
    for (const bullet of section.bullets ?? []) {
      ensureSpace(renderer, 20);
      renderer.page.drawCircle({ x: MARGIN + 3, y: renderer.y - 7, size: 1.8, color: GOLD });
      drawParagraph(renderer, bullet, { indent: 14 });
      renderer.y -= 2;
    }
    renderer.y -= 8;
  }

  if (spec.footerNote) {
    renderer.y -= 6;
    renderer.page.drawLine({
      start: { x: MARGIN, y: renderer.y },
      end: { x: PAGE_WIDTH - MARGIN, y: renderer.y },
      thickness: 0.6,
      color: RULE,
    });
    renderer.y -= 12;
    drawParagraph(renderer, spec.footerNote, { size: 8.6, color: SOFT, lineGap: 1.5 });
  }

  // Footers with page numbers
  const total = renderer.pages.length;
  renderer.pages.forEach((page, index) => {
    page.drawLine({
      start: { x: MARGIN, y: MARGIN - 4 },
      end: { x: PAGE_WIDTH - MARGIN, y: MARGIN - 4 },
      thickness: 0.5,
      color: RULE,
    });
    page.drawText('ኑዛዜ · የንስሐና የመንፈሳዊ ሕይወት ዝግጅት', {
      x: MARGIN,
      y: MARGIN - 18,
      size: 8,
      font: regular,
      color: SOFT,
    });
    const label = `ገጽ ${index + 1} / ${total}`;
    page.drawText(label, {
      x: PAGE_WIDTH - MARGIN - regular.widthOfTextAtSize(label, 8),
      y: MARGIN - 18,
      size: 8,
      font: regular,
      color: SOFT,
    });
  });

  return doc.save();
}

export async function downloadPdf(spec: PdfDocumentSpec, filename: string): Promise<void> {
  const { downloadBlob } = await import('./download');
  const bytes = await buildPdf(spec);
  const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
  downloadBlob(blob, filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export { downloadText, downloadJson } from './download';
