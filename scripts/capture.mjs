import { chromium } from "playwright-core";
import fs from "node:fs";

const outDir = "/opt/cursor/artifacts";
fs.mkdirSync(outDir, { recursive: true });

const eventSrc = fs.readFileSync("/agent/repos/tmp-64ba241b6fb17a79/src/data/events.ts", "utf8");
const prudent = new Set();
const optionRe = /id: "([^"]+)",\s*label:[\s\S]*?tag: "prudent"/g;
for (const match of eventSrc.matchAll(optionRe)) prudent.add(match[1]);

const browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 980 } });
page.setDefaultTimeout(8000);

await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await page.screenshot({ path: `${outDir}/vividlife-setup.png`, fullPage: true });

await page.getByRole("button", { name: "Begin setup" }).click();
await page.getByLabel("Fictional first name").fill("Avery");
await page.getByLabel("Fictional last name").fill("Chen");
await page.getByLabel("Class block or period").fill("Block 3");
await page.getByLabel("Replay seed (optional)").fill("class-demo");
await page.getByRole("button", { name: "Continue" }).click();
await page.getByTestId("setup-jobs").waitFor();
await page.screenshot({ path: `${outDir}/vividlife-offers.png`, fullPage: true });
await page.getByRole("article").filter({ hasText: "Lakeshore Municipal Parks" }).getByRole("radio").check();
await page.getByRole("button", { name: "Continue" }).click();
await page.getByRole("radio", { name: /Maple Court/ }).check();
await page.getByRole("button", { name: "Continue" }).click();
await page.getByRole("radio", { name: /Lakeshore transit pass/ }).check();
await page.getByRole("button", { name: "Continue" }).click();
await page.getByRole("button", { name: "Continue" }).click();
await page.getByRole("button", { name: "Continue" }).click();
await page.getByRole("button", { name: "Continue" }).click();
await page.getByRole("button", { name: "Start month 1" }).click();
await page.getByRole("heading", { level: 1, name: "January" }).waitFor();
await page.locator(".account").first().evaluate((element) => element.scrollIntoView({ block: "center" }));
await page.screenshot({ path: `${outDir}/vividlife-dashboard.png` });

let shotEvent = false;
let shotCheckpoint = false;
let shotStatement = false;

for (let guard = 0; guard < 400; guard += 1) {
  const phase = await page.locator("[data-testid^='phase-']").first().getAttribute("data-testid");
  if (phase === "phase-complete") break;
  if (phase === "phase-paycheck") {
    await page.getByRole("button", { name: "Continue to bills" }).click();
  } else if (phase === "phase-bills") {
    while ((await page.getByRole("button", { name: "Pay from checking" }).count()) > 0) {
      await page.getByRole("button", { name: "Pay from checking" }).first().click();
    }
    if ((await page.getByRole("button", { name: "Pay statement in full" }).count()) > 0) {
      await page.getByRole("button", { name: "Pay statement in full" }).click();
    }
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    if ((await page.getByRole("button", { name: "Leave them unpaid and continue" }).count()) > 0) {
      await page.getByRole("button", { name: "Leave them unpaid and continue" }).click();
    }
  } else if (phase === "phase-plan") {
    await page.getByRole("radio", { name: /Thrifty/ }).check();
    await page.getByLabel("Move to savings this month").fill("100");
    await page.getByRole("button", { name: "Post this plan" }).click();
    if ((await page.locator("[data-testid='phase-plan']").count()) > 0) {
      await page.getByLabel("Move to savings this month").fill("0");
      await page.getByRole("button", { name: "Post this plan" }).click();
    }
  } else if (phase === "phase-event") {
    if (!shotEvent) {
      await page.screenshot({ path: `${outDir}/vividlife-event.png` });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: `${outDir}/vividlife-mobile.png` });
      await page.setViewportSize({ width: 1366, height: 980 });
      shotEvent = true;
    }
    const options = page.locator("[data-option-id]");
    const count = await options.count();
    let clicked = false;
    for (let i = 0; i < count; i += 1) {
      const id = await options.nth(i).getAttribute("data-option-id");
      if (id && prudent.has(id)) {
        await options.nth(i).click();
        clicked = true;
        break;
      }
    }
    if (!clicked) await options.first().click();
  } else if (phase === "phase-checkpoint") {
    if (!shotCheckpoint) {
      await page.screenshot({ path: `${outDir}/vividlife-checkpoint.png` });
      shotCheckpoint = true;
    }
    const text = await page.getByTestId("checkpoint-card").innerText();
    const prompt = text.split("Question.")[1] ?? text;
    if (prompt.includes("Social Security plus Medicare")) await answerMoney(page, "76.50");
    else if (prompt.includes("utilization percent")) await answerMoney(page, "25");
    else if (prompt.includes("3-month emergency")) await answerMoney(page, "1500");
    else if (prompt.includes("percent of gross")) await answerMoney(page, "25");
    else if (prompt.includes("one month of interest")) await answerMoney(page, "5.00");
    else if (prompt.includes("How much do you pay")) await answerMoney(page, "500");
    else if (prompt.includes("paid semimonthly")) await page.getByRole("button", { name: "24", exact: true }).click();
    else if (prompt.includes("every other week")) await page.getByRole("button", { name: "26", exact: true }).click();
    else if (prompt.includes("overdraft is off")) await page.getByRole("button", { name: /declined/ }).click();
    else if (prompt.includes("Which statement fits")) await page.getByRole("button", { name: /few dollars/ }).click();
    else throw new Error(`unknown checkpoint: ${prompt.slice(0, 240)}`);
    const cont = page.getByRole("button", { name: "Continue", exact: true });
    if ((await cont.count()) === 0) throw new Error(`checkpoint not ready: ${text.slice(0, 240)}`);
    await cont.click();
  } else if (phase === "phase-statement") {
    if (!shotStatement) {
      await page.screenshot({ path: `${outDir}/vividlife-statement.png`, fullPage: true });
      shotStatement = true;
    }
    await page.getByRole("button", { name: /Close / }).click();
  } else {
    throw new Error(`stuck on ${phase}`);
  }
}

await page.getByTestId("financial-report").waitFor();
await page.screenshot({ path: `${outDir}/vividlife-report.png`, fullPage: true });
await page.getByTestId("certificate").scrollIntoViewIfNeeded();
await page.screenshot({ path: `${outDir}/vividlife-certificate.png` });

await page.setViewportSize({ width: 390, height: 844 });
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${outDir}/vividlife-mobile-report.png` });

console.log(JSON.stringify({ shotEvent, shotCheckpoint, shotStatement, prudent: prudent.size }));
await browser.close();

async function answerMoney(page, value) {
  await page.getByRole("textbox").fill(value);
  await page.getByRole("button", { name: "Check answer" }).click();
}
