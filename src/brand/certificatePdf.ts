import { rgb } from "pdf-lib";
import { certificateFacts } from "./certificateFacts";
import { BLUE, CYAN, INK, MUTED, NAVY, drawLogo, openDocument, wrapText, type PdfAssets } from "./pdfCommon";
import type { GameState } from "../sim/types";

export async function buildCertificatePdf(state: GameState, assets: PdfAssets): Promise<Uint8Array> {
  const facts = certificateFacts(state);
  const { doc, regular, bold } = await openDocument(assets);
  doc.setTitle(`${facts.activity} certificate ${facts.certificateId}`);
  doc.setAuthor("VividLessons");
  doc.setSubject(
    [
      facts.learner,
      facts.classBlock,
      facts.activity,
      facts.sku,
      facts.certificateId,
      facts.assessmentScore,
      facts.achievement,
      facts.mode,
      facts.startedDisplay,
      facts.endedDisplay,
      facts.activeTime,
    ].join(" | "),
  );
  doc.setKeywords([facts.sku, facts.certificateId, "VividLessons", facts.learner]);
  doc.setCreator("VividLife VL-LIFE-001-INTERACTIVE");

  const page = doc.addPage([792, 612]);
  const pageWidth = 792;
  page.drawRectangle({ x: 24, y: 24, width: 744, height: 564, borderColor: NAVY, borderWidth: 2 });
  page.drawRectangle({ x: 30, y: 30, width: 732, height: 552, borderColor: CYAN, borderWidth: 1 });
  await drawLogo(doc, page, assets.logo, 46, 546, 30);
  page.drawText(facts.brand, { x: 84, y: 562, size: 13, font: bold, color: NAVY });
  page.drawText(facts.tagline, { x: 84, y: 550, size: 7, font: bold, color: BLUE });
  const site = "VividLessons.com";
  page.drawText(site, { x: 746 - bold.widthOfTextAtSize(site, 11), y: 556, size: 11, font: bold, color: BLUE });

  drawCentered(page, "Certificate of Completion", pageWidth, 506, 34, bold, NAVY);
  drawCentered(page, facts.activity, pageWidth, 474, 22, bold, NAVY, 700);
  drawCentered(page, "Assessment score", pageWidth, 446, 10, bold, MUTED);
  drawCentered(page, facts.assessmentScore, pageWidth, 416, 28, bold, BLUE);
  drawCentered(page, facts.learner, pageWidth, 384, 20, bold, NAVY, 680);
  page.drawLine({ start: { x: 46, y: 370 }, end: { x: 746, y: 370 }, thickness: 1, color: CYAN });

  const rows: [string, string][] = [
    ["Learner", facts.learner],
    ["Class block", facts.classBlock],
    ["Activity", facts.activity],
    ["SKU", facts.sku],
    ["Completion date", facts.completionDate],
    ["Start time", facts.startedDisplay],
    ["End time", facts.endedDisplay],
    ["Total completion time", facts.activeTime],
    ["Achievement level", facts.achievement],
    ["Mode", facts.mode],
    ["Certificate ID", facts.certificateId],
  ];

  rows.forEach((row, index) => {
    const column = index < 6 ? 0 : 1;
    const line = index % 6;
    const x = 46 + column * 360;
    const y = 346 - line * 23;
    page.drawText(row[0], { x, y: y + 11, size: 8, font: bold, color: MUTED });
    page.drawText(fit(row[1], 70), { x, y, size: 11, font: regular, color: INK });
  });

  page.drawText("How to turn this in", { x: 46, y: 200, size: 11, font: bold, color: NAVY });
  drawWrapped(page, facts.instructions, 46, 182, 700, 10, regular, INK);
  drawWrapped(page, facts.measureNote, 46, 136, 700, 8, regular, MUTED);
  drawWrapped(page, facts.footer, 46, 78, 700, 8, regular, MUTED);
  page.drawText(facts.certificateId, { x: 46, y: 42, size: 10, font: bold, color: BLUE });
  return doc.save();
}

function drawCentered(
  page: import("pdf-lib").PDFPage,
  text: string,
  pageWidth: number,
  y: number,
  size: number,
  font: import("pdf-lib").PDFFont,
  color: ReturnType<typeof rgb>,
  maxWidth = 700,
): void {
  let use = size;
  while (use > 14 && font.widthOfTextAtSize(text, use) > maxWidth) use -= 1;
  const width = font.widthOfTextAtSize(text, use);
  page.drawText(text, { x: Math.max(46, (pageWidth - width) / 2), y, size: use, font, color });
}

function fit(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function drawWrapped(
  page: import("pdf-lib").PDFPage,
  text: string,
  x: number,
  y: number,
  width: number,
  size: number,
  font: import("pdf-lib").PDFFont,
  color: ReturnType<typeof rgb>,
): void {
  const lines = wrapText(text, font, size, width);
  lines.forEach((line, index) => {
    page.drawText(line, { x, y: y - index * (size + 3), size, font, color });
  });
}
