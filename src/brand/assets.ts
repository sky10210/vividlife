import logoUrl from "./logo-mark.png";
import regularUrl from "./fonts/Poppins-Regular.ttf?url";
import boldUrl from "./fonts/Poppins-Bold.ttf?url";
import type { PdfAssets } from "./pdfCommon";

export async function loadPdfAssets(): Promise<PdfAssets> {
  const [logo, regular, bold] = await Promise.all([readUrl(logoUrl), readUrl(regularUrl), readUrl(boldUrl)]);
  return { logo, regular, bold };
}

async function readUrl(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("A certificate file could not be loaded in this browser.");
  return new Uint8Array(await response.arrayBuffer());
}
