import { JOB_OFFERS_LABEL } from "../data/jobOffers";
import { PRODUCT } from "../data/assumptions";
import { formatMoney } from "../domain/money";
import { buildReport } from "../sim/report";
import type { GameState } from "../sim/types";
import { certificateFacts, reportFilename } from "./certificateFacts";
import { INK, MUTED, NAVY, drawLogo, openDocument, wrapText, type PdfAssets } from "./pdfCommon";

export async function buildReportPdf(state: GameState, assets: PdfAssets): Promise<Uint8Array> {
  const report = buildReport(state);
  const facts = certificateFacts(state);
  const { doc, regular, bold } = await openDocument(assets);
  doc.setTitle(`VividLife financial health report ${facts.learner}`);
  doc.setAuthor("VividLessons");
  doc.setSubject(`${facts.learner} | ${facts.sku} | ${report.achievement} | ${facts.activeTime}`);
  const page = doc.addPage([612, 792]);
  await drawLogo(doc, page, assets.logo, 48, 724, 36);
  page.drawText("vividlessons", { x: 94, y: 744, size: 14, font: bold, color: NAVY });
  page.drawText("LEARN. APPLY. SUCCEED.", { x: 94, y: 728, size: 8, font: bold, color: NAVY });
  page.drawText("Financial Health Report", { x: 48, y: 690, size: 22, font: bold, color: NAVY });
  page.drawText(facts.learner, { x: 48, y: 664, size: 16, font: bold, color: INK });
  page.drawText(`${facts.classBlock} · ${facts.mode} · ${PRODUCT.sku}`, { x: 48, y: 646, size: 10, font: regular, color: MUTED });

  const lines = [
    `Achievement ${report.achievement}`,
    `Checkpoint mastery ${report.masteryEarned} / ${report.masteryMax} (${report.masteryPercent}%)`,
    `Active time ${facts.activeTime}`,
    `Started ${facts.startedDisplay}`,
    `Finished ${facts.endedDisplay}`,
    `Gross pay ${formatMoney(report.grossPayCents)}`,
    `Net pay ${formatMoney(report.netPayCents)}`,
    `Cash spent ${formatMoney(report.cashSpentCents)}`,
    `Emergency savings ${formatMoney(report.emergencySavingsCents)}`,
    `Debt still owed ${formatMoney(report.outstandingDebtCents)}`,
    report.scoreDisclaimer,
    facts.measureNote,
    `${JOB_OFFERS_LABEL}. Educational estimate only.`,
  ];
  let y = 614;
  for (const line of lines) {
    const wrapped = wrapText(line, regular, 11, 516);
    for (const row of wrapped) {
      page.drawText(row, { x: 48, y, size: 11, font: regular, color: INK });
      y -= 16;
    }
    y -= 4;
  }
  page.drawText("VividLessons.com", { x: 48, y: 40, size: 10, font: bold, color: NAVY });
  return doc.save();
}

export function financialReportFilename(state: GameState): string {
  return reportFilename(state.profile.firstName, state.profile.lastName);
}
