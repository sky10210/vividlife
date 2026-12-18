import { chromium } from "playwright-core";
import fs from "node:fs";

const outDir = "/opt/cursor/artifacts";
fs.mkdirSync(outDir, { recursive: true });

const eventSrc = fs.readFileSync(new URL("../src/data/events.ts", import.meta.url), "utf8");
const moreSrc = fs.readFileSync(new URL("../src/data/eventsMore.ts", import.meta.url), "utf8");
const prudent = new Set();
const optionRe = /id: "([^"]+)",\s*label:[\s\S]*?tag: "prudent"/g;
for (const match of `${eventSrc}\n${moreSrc}`.matchAll(optionRe)) prudent.add(match[1]);

const browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

async function overflow(page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollY: window.scrollY,
  }));
}

const desktop = await browser.newPage({ viewport: { width: 1366, height: 900 } });
desktop.setDefaultTimeout(15000);
await desktop.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await desktop.getByRole("button", { name: "Open teacher view" }).click();
await desktop.getByRole("button", { name: "Load fictional demo class" }).click();
await desktop.getByRole("button", { name: /Avery Chen/ }).waitFor();
await desktop.screenshot({ path: `${outDir}/vividlife-m2-teacher-roster.png`, fullPage: true });

await desktop.getByRole("tab", { name: "Mastery" }).click();
await desktop.getByRole("table", { name: /national standard/i }).waitFor();
await desktop.screenshot({ path: `${outDir}/vividlife-m2-teacher-mastery.png`, fullPage: true });

await desktop.getByRole("tab", { name: "Standards crosswalk" }).click();
await desktop.getByText("Market investing performance").waitFor();
await desktop.screenshot({ path: `${outDir}/vividlife-m2-crosswalk.png`, fullPage: true });

const teacherOverflow = await overflow(desktop);
await desktop.setViewportSize({ width: 390, height: 844 });
await desktop.screenshot({ path: `${outDir}/vividlife-m2-crosswalk-mobile.png` });
const teacherMobile = await overflow(desktop);
await desktop.setViewportSize({ width: 1366, height: 768 });
const chromebook = await overflow(desktop);

await desktop.getByRole("button", { name: "Back" }).click();
await desktop.getByRole("button", { name: "Begin setup" }).click();
await desktop.getByLabel("Fictional first name").fill("Avery");
await desktop.getByLabel("Fictional last name").fill("Chen");
await desktop.getByLabel("Class block or period").fill("Block 3");
await desktop.getByLabel("Replay seed (optional)").fill("class-demo");
await desktop.getByRole("button", { name: "Continue" }).click();
await desktop.getByTestId("setup-jobs").waitFor();
await desktop.getByRole("article").filter({ hasText: "Lakeshore Municipal Parks" }).getByRole("radio").check();
await desktop.getByRole("button", { name: "Continue" }).click();
await desktop.getByRole("radio", { name: /Maple Court/ }).check();
await desktop.getByRole("button", { name: "Continue" }).click();
await desktop.getByRole("radio", { name: /Lakeshore transit pass/ }).check();
await desktop.getByRole("button", { name: "Continue" }).click();
await desktop.getByRole("button", { name: "Continue" }).click();
await desktop.getByRole("button", { name: "Continue" }).click();
await desktop.getByRole("button", { name: "Continue" }).click();
await desktop.getByRole("button", { name: "Start month 1" }).click();
await desktop.getByRole("heading", { level: 1, name: "January" }).waitFor();
await desktop.evaluate(() => window.scrollTo(0, 0));
await desktop.screenshot({ path: `${outDir}/vividlife-m2-dashboard.png` });

const layout = await desktop.evaluate(() => {
  const header = document.querySelector("header");
  const status = document.querySelector(".status");
  const headerBox = header?.getBoundingClientRect();
  const statusBox = status?.getBoundingClientRect();
  return {
    scrollY: window.scrollY,
    headerBottom: headerBox?.bottom ?? null,
    statusTop: statusBox?.top ?? null,
    statusBottom: statusBox?.bottom ?? null,
  };
});

await desktop.getByRole("button", { name: "Calculators" }).first().click();
await desktop.getByTestId("calculators-dialog").waitFor();
await desktop.screenshot({ path: `${outDir}/vividlife-m2-calculators.png` });
await desktop.getByRole("button", { name: "Close dialog" }).click();

let shotEvent = false;
for (let guard = 0; guard < 40 && !shotEvent; guard += 1) {
  const phase = await desktop.locator("[data-testid^='phase-']").first().getAttribute("data-testid");
  if (phase === "phase-paycheck") {
    await desktop.getByRole("button", { name: "Continue to bills" }).click();
  } else if (phase === "phase-bills") {
    while ((await desktop.getByRole("button", { name: "Pay from checking" }).count()) > 0) {
      await desktop.getByRole("button", { name: "Pay from checking" }).first().click();
    }
    await desktop.getByRole("button", { name: "Continue", exact: true }).click();
  } else if (phase === "phase-plan") {
    await desktop.getByRole("radio", { name: /Thrifty/ }).check();
    await desktop.getByLabel("Move to savings this month").fill("100");
    await desktop.getByRole("button", { name: "Post this plan" }).click();
    if ((await desktop.locator("[data-testid='phase-plan']").count()) > 0) {
      await desktop.getByLabel("Move to savings this month").fill("0");
      await desktop.getByRole("button", { name: "Post this plan" }).click();
    }
  } else if (phase === "phase-event") {
    await desktop.screenshot({ path: `${outDir}/vividlife-m2-event.png` });
    await desktop.setViewportSize({ width: 390, height: 844 });
    await desktop.evaluate(() => window.scrollTo(0, 0));
    const mobilePlay = await overflow(desktop);
    const mobileLayout = await desktop.evaluate(() => {
      const header = document.querySelector("header")?.getBoundingClientRect();
      const status = document.querySelector(".status")?.getBoundingClientRect();
      return { headerBottom: header?.bottom ?? null, statusTop: status?.top ?? null, statusVisible: (status?.bottom ?? 0) > (header?.bottom ?? 0) };
    });
    await desktop.screenshot({ path: `${outDir}/vividlife-m2-event-mobile.png` });
    console.log(JSON.stringify({ teacherOverflow, teacherMobile, chromebook, layout, mobilePlay, mobileLayout }, null, 2));
    shotEvent = true;
  } else {
    break;
  }
}

if (!shotEvent) throw new Error("event screen was not reached");
await browser.close();
