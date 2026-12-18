import { chromium } from "playwright-core";
import { mkdirSync, readFileSync } from "node:fs";

const saves = JSON.parse(readFileSync("/tmp/vivid-preview/saves.json", "utf8"));
const outDir = "/opt/cursor/artifacts";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

async function shot(page, name) {
  const box = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollY: window.scrollY,
  }));
  console.log(name, box);
  await page.screenshot({ path: `${outDir}/${name}.png` });
}

const desktop = await browser.newPage({ viewport: { width: 1366, height: 900 } });
desktop.setDefaultTimeout(20000);
await desktop.addInitScript((code) => {
  localStorage.setItem("vividlife.vl1", code);
}, saves.full);
await desktop.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await desktop.getByRole("button", { name: "Resume saved year" }).click();
await desktop.getByTestId("category-path").waitFor();
await desktop.getByRole("heading", { name: "Learning path" }).waitFor();
await shot(desktop, "vividlife-m3-path");

await desktop.getByRole("button", { name: /Unit 1\. Financial foundations/ }).click();
await desktop.getByTestId("glossary").waitFor();
await desktop.getByTestId("glossary").scrollIntoViewIfNeeded();
await shot(desktop, "vividlife-m3-lesson");

await desktop.getByRole("button", { name: "Teacher view" }).click();
await desktop.getByRole("button", { name: "Load fictional demo class" }).click();
await desktop.getByRole("button", { name: /Avery Chen/ }).waitFor({ timeout: 60000 });
await desktop.getByTestId("teacher-duration").waitFor();
await shot(desktop, "vividlife-m3-teacher-duration");

const lesson = await browser.newPage({ viewport: { width: 1366, height: 900 } });
await lesson.addInitScript((code) => {
  localStorage.setItem("vividlife.vl1", code);
}, saves.mini);
await lesson.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await lesson.getByRole("button", { name: "Resume saved year" }).click();
await lesson.getByRole("button", { name: /Unit 1\. Financial foundations/ }).click();
await lesson.getByRole("button", { name: "The groceries you do not get" }).click();
await lesson.getByRole("button", { name: "Download certificate PDF" }).waitFor();
await shot(lesson, "vividlife-m3-certificate-panel");

await browser.close();
