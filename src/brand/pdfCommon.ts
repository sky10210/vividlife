import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

export const NAVY = rgb(13 / 255, 27 / 255, 42 / 255);
export const BLUE = rgb(37 / 255, 99 / 255, 235 / 255);
export const CYAN = rgb(34 / 255, 211 / 255, 238 / 255);
export const INK = rgb(16 / 255, 32 / 255, 51 / 255);
export const MUTED = rgb(71 / 255, 85 / 255, 105 / 255);

export interface PdfAssets {
  logo: Uint8Array;
  regular: Uint8Array;
  bold: Uint8Array;
}

export async function openDocument(assets: PdfAssets): Promise<{ doc: PDFDocument; regular: PDFFont; bold: PDFFont }> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  let regular: PDFFont;
  let bold: PDFFont;
  try {
    regular = await doc.embedFont(assets.regular, { subset: false });
    bold = await doc.embedFont(assets.bold, { subset: false });
  } catch {
    regular = await doc.embedFont(StandardFonts.Helvetica);
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  }
  return { doc, regular, bold };
}

export function wrapText(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function drawLogo(doc: PDFDocument, page: PDFPage, logo: Uint8Array, x: number, y: number, size: number): Promise<void> {
  const image = await doc.embedPng(logo);
  page.drawImage(image, { x, y, width: size, height: size });
}
