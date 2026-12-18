import { mkdirSync, writeFileSync } from "node:fs";
import PptxGenJS from "pptxgenjs";
import QRCode from "qrcode";
import { PACES, PATH_UNITS } from "../src/learn/units";

const SAMPLE_CLASS_URL = "http://127.0.0.1:4173/?seed=BLOCK3-FALL26";
const qrPath = "teacher-resources/classroom-qr-sample.png";
mkdirSync("teacher-resources", { recursive: true });
writeFileSync(qrPath, await QRCode.toBuffer(SAMPLE_CLASS_URL, { type: "png", width: 640, margin: 1, errorCorrectionLevel: "M", color: { dark: "#0D1B2A", light: "#FFFFFF" } }));

const STANDARDS_FOOTER =
  "National standards, in plain words: earn, spend on purpose, save for a surprise, use credit carefully, manage risk, and keep a match separate from investing.";
const TIMER_NOTE =
  "Timer: edit the minutes on the slide if this activity needs a different length. PowerPoint cannot run this countdown. In VividLife, open Teacher view and use the Adjustable Classroom Timer. Presets are 5, 10, 15, 20, and 45 minutes, plus a custom number. Start, pause, and reset are on that widget. A PowerPoint timer add-in works too.";

const pptx = new PptxGenJS();
pptx.defineLayout({ name: "WIDE", width: 13.333, height: 7.5 });
pptx.layout = "WIDE";
pptx.author = "VividLessons";
pptx.title = "VividLife teacher companion";
pptx.subject = "VL-LIFE-001-teacher-companion. This deck is not VL-LIFE-001-companion-v0.1.pptx.";
pptx.company = "VividLessons";

const logo = "src/brand/logo-mark.png";

function chrome(slide: PptxGenJS.Slide, title: string, objective: string): void {
  slide.addImage({ path: logo, x: 0.42, y: 0.16, w: 0.42, h: 0.42 });
  slide.addText("vividlessons", {
    x: 1.02,
    y: 0.22,
    w: 4.2,
    h: 0.28,
    fontFace: "Poppins",
    fontSize: 16,
    bold: true,
    color: "0D1B2A",
    margin: 0,
  });
  slide.addText("LEARN. APPLY. SUCCEED.", {
    x: 1.02,
    y: 0.48,
    w: 5.5,
    h: 0.22,
    fontFace: "Poppins",
    fontSize: 10,
    bold: true,
    color: "2563EB",
    margin: 0,
  });
  slide.addText("VividLessons.com", {
    x: 9.4,
    y: 0.32,
    w: 3.5,
    h: 0.28,
    fontFace: "Poppins",
    fontSize: 12,
    bold: true,
    color: "2563EB",
    align: "right",
    margin: 0,
  });
  slide.addText(title, {
    x: 0.45,
    y: 0.72,
    w: 12.4,
    h: 0.48,
    fontFace: "Poppins",
    fontSize: 26,
    bold: true,
    color: "0D1B2A",
    margin: 0,
  });
  slide.addText(`Learning objective  ·  ${objective}`, {
    x: 0.45,
    y: 1.22,
    w: 12.4,
    h: 0.36,
    fontFace: "Calibri",
    fontSize: 15,
    color: "2563EB",
    margin: 0,
  });
  slide.addText(STANDARDS_FOOTER, {
    x: 0.4,
    y: 6.72,
    w: 12.5,
    h: 0.48,
    fontFace: "Calibri",
    fontSize: 12,
    color: "123B74",
    margin: 0,
  });
  slide.addShape(pptx.ShapeType.rect, { x: 0, y: 7.28, w: 13.333, h: 0.22, fill: { color: "0D1B2A" } });
  slide.addText("VL-LIFE-001-INTERACTIVE  ·  Teacher companion  ·  Not companion-v0.1", {
    x: 0.4,
    y: 7.28,
    w: 12.5,
    h: 0.22,
    fontFace: "Calibri",
    fontSize: 11,
    color: "F8FAFC",
    margin: 0,
  });
}

function bullets(slide: PptxGenJS.Slide, lines: string[], notes: string): void {
  for (const line of lines) {
    if (line.length > 180) throw new Error(`Bullet too long (${line.length}): ${line}`);
  }
  slide.addText(
    lines.map((text) => ({ text, options: { bullet: false, breakLine: true } })),
    {
      x: 0.55,
      y: 1.68,
      w: 12.2,
      h: 4.9,
      fontFace: "Calibri",
      fontSize: 20,
      color: "102033",
      paraSpaceAfter: 12,
      valign: "top",
      margin: 0,
    },
  );
  slide.addNotes(notes);
}

function add(title: string, lines: string[], notes: string, objective: string, timer?: string): void {
  const slide = pptx.addSlide();
  slide.background = { color: "F8FAFC" };
  chrome(slide, title, objective);
  const shown = timer ? [...lines, timer] : lines;
  bullets(slide, shown, timer ? `${notes}\n\n${TIMER_NOTE}` : notes);
}

function timerLine(minutes: number): string {
  return `Activity timer: ${minutes} minutes. Edit this number. Use the Teacher view timer or a PowerPoint timer add-in. This file cannot run the countdown.`;
}

const titleSlide = pptx.addSlide();
titleSlide.background = { color: "0D1B2A" };
titleSlide.addImage({ path: logo, x: 0.6, y: 0.55, w: 0.85, h: 0.85 });
titleSlide.addText("vividlessons", {
  x: 1.65,
  y: 0.62,
  w: 6,
  h: 0.4,
  fontFace: "Poppins",
  fontSize: 22,
  bold: true,
  color: "FFFFFF",
  margin: 0,
});
titleSlide.addText("LEARN. APPLY. SUCCEED.", {
  x: 1.65,
  y: 1.05,
  w: 7,
  h: 0.28,
  fontFace: "Poppins",
  fontSize: 12,
  bold: true,
  color: "22D3EE",
  margin: 0,
});
titleSlide.addText("VividLife teacher companion", {
  x: 0.6,
  y: 2.15,
  w: 12,
  h: 0.8,
  fontFace: "Poppins",
  fontSize: 36,
  bold: true,
  color: "FFFFFF",
  margin: 0,
});
titleSlide.addText("The Real World Simulator  ·  VL-LIFE-001-INTERACTIVE", {
  x: 0.6,
  y: 3.05,
  w: 12,
  h: 0.4,
  fontFace: "Calibri",
  fontSize: 20,
  color: "22D3EE",
  margin: 0,
});
titleSlide.addText("Categories first. The 12-month year is the capstone.\nJob offers on screen are Example / Placeholder Offers.", {
  x: 0.6,
  y: 3.7,
  w: 11,
  h: 0.9,
  fontFace: "Calibri",
  fontSize: 20,
  color: "F8FAFC",
  margin: 0,
});
titleSlide.addNotes(
  "Open by saying the grade is checkpoint mastery, not how much fictional money is left. Tell the class the wages are placeholders until Workbook v0.4. This file is the teacher companion built with the course. It is not the Drive file named VL-LIFE-001-companion-v0.1.pptx.",
);

add(
  "What this deck is for",
  [
    "Use it beside the student app. It is not a second simulation.",
    "Each category can be assigned alone, in a sequence, or skipped for the capstone.",
    "Calculators, plain-language terms, and timing are on the slides that follow.",
    "Students download a real PDF certificate and upload that file.",
    "Everything stays in the browser. There is no class website to sign in to.",
  ],
  "Say that you will not collect real Social Security numbers, bank logins, or another person's information. Names in the app should be fictional. Do not promise that any feature has a measured purchase rate. This deck does not claim to be companion-v0.1.",
  "Use this companion beside the student app, not as a second assignment.",
);

add(
  "The goal of the course",
  [
    "Students practice a decision before the money moves.",
    "Needs, pay, banking, housing, credit, risk, and saving each get a lesson.",
    "The capstone puts those skills in one 12-month year.",
    "The result is a financial health report and a completion certificate.",
    "The score is mastery. It is not a ranking by wealth.",
  ],
  "If a student asks who 'won,' point back to the achievement bands: Distinction, Proficient, Developing, Foundation. Do not sort the class by the fictional ending balance.",
  "Name the result: mastery, a report, and a certificate.",
);

add(
  "Categories, then the capstone",
  [
    "Units 1–13 are the categories. Unit 14 is the year.",
    "A lesson has a goal, a worked example, a calculator, and a checkpoint.",
    "Checkpoints score 10, then 5, then 0. The answer key is in Teacher view.",
    "Finish the assigned categories and the capstone button opens month 1.",
    "Capstone only is allowed. Paste VL-ASSIGN.extended.capstone.",
  ],
  "Show the learning-path screen. Locked lessons say to finish the previous one. A student cannot skip ahead unless you built the assignment that way. Unit 5 has two scores: budgeting and inflation, and subscriptions.",
  "See that the categories come first and the year is the capstone.",
);

const goalLines = (start: number, end: number) =>
  PATH_UNITS.filter((unit) => unit.number >= start && unit.number <= end).map(
    (unit) => `${unit.number}. ${unit.title}: ${unit.goal}`,
  );

add(
  "Goals for units 1–4",
  goalLines(1, 4),
  PATH_UNITS.slice(0, 4)
    .map((unit) => `Unit ${unit.number} ${unit.title}. Goal: ${unit.goal} Activity: ${unit.activity}.`)
    .join(" "),
  "State the goal of each early category before students open it.",
  timerLine(15),
);

add(
  "Goals for units 5–8",
  goalLines(5, 8),
  "Unit 5 covers a budget after inflation and a full year of a subscription. Unit 6 keeps a deposit separate from rent. Unit 7 is the 21.99% classroom card. Unit 8 is the car payment plus the costs that are not inside the payment. Walk the worked example before the checkpoint.",
  "State the goal of budgeting, housing, credit, and transportation.",
  timerLine(15),
);

add(
  "Goals for units 9–13",
  goalLines(9, 13),
  "Unit 11 is the important honesty slide: an employer match is not a market return. Market performance is not scored and is marked N/A. Unit 13 is refuse, then verify. Do not have students try a real scam.",
  "State the goal of saving, risk, investing, training, and consumer protection.",
  timerLine(15),
);

add(
  "Unit 14 capstone",
  [
    "Use the year's pay, bills, events, and checkpoints in one plan.",
    "Month order: paycheck, bills, plan, sometimes an event, sometimes a checkpoint.",
    "The same engine from the category calculators posts the ledger.",
    "Finish December and the report and certificate are ready.",
    "A careful parks-and-roommate year can reach Distinction. Wealth is not the grade.",
  ],
  "Tell students the year will feel slower than a category lesson. That is the point. Events are original classroom scenes. Quiet months are normal. The certificate id is a code, not a password.",
  "Use one year of decisions as the capstone, not as a wealth contest.",
  timerLine(45),
);

add(
  "How students move through VividLife",
  [
    "Setup asks for a fictional name, a class block, and a seed.",
    "The Assignment step takes your code, or the full path.",
    "Guided shows more hints. Challenge asks some extra questions.",
    "Save code starts with VL1. It stays on this device until they copy it.",
    "Teacher view is a button. It does not need a password.",
  ],
  "Project the setup once. Have the class type the same seed if you want the same event order. A different job or a car still changes which events apply. The mode does not change the money rules.",
  "Walk the class from setup to a save code.",
);

{
  const slide = pptx.addSlide();
  slide.background = { color: "F8FAFC" };
  chrome(slide, "How students open the classroom", "Open one shared link, with the class seed on the QR code.");
  const lines = [
    "Students scan the code or type the link.",
    "The sample below works on this computer only.",
    "In Teacher view, set the seed and download a PNG or SVG.",
    "Then select this picture and choose Change Picture.",
    "A phone on the same Wi-Fi uses the address the opener prints.",
  ];
  slide.addText(lines.map((text) => ({ text, options: { breakLine: true } })), {
    x: 0.55,
    y: 1.75,
    w: 8.2,
    h: 4.6,
    fontFace: "Calibri",
    fontSize: 20,
    color: "102033",
    paraSpaceAfter: 12,
    margin: 0,
  });
  slide.addImage({ path: qrPath, x: 9.2, y: 1.85, w: 3.4, h: 3.4 });
  slide.addText("Sample QR. Replace with your classroom download.", {
    x: 9.05,
    y: 5.35,
    w: 3.7,
    h: 0.7,
    fontFace: "Calibri",
    fontSize: 13,
    color: "123B74",
    align: "center",
    margin: 0,
  });
  slide.addNotes(
    `The sample QR encodes ${SAMPLE_CLASS_URL}. It opens VividLife on the computer that is serving the folder. It will not open on a student's phone unless you replace it. In Teacher view, set the classroom seed, then use Download QR code PNG or Download QR code SVG. In PowerPoint, click this picture, choose Change Picture, and pick the file you downloaded. Leave the speaker note if you want the class to hear the seed out loud.`,
  );
}

add(
  "How you read the teacher view",
  [
    "Paste VL1 codes, or load the fictional demo class of six.",
    "The roster shows completion, mastery, and duration. It is not ranked.",
    "CSV adds start, finish, active time, category time, and capstone time.",
    "The answer key and the standards crosswalk are separate tabs.",
    "Download a student's certificate and report from the learner card.",
  ],
  "The demo class times are samples stored in the same fields. Say that out loud so nobody treats Avery's 48 minutes as a live measurement. Casey is still in month 5 and has no certificate yet. The Adjustable Classroom Timer is at the top of Teacher view.",
  "Read completion, mastery, and duration without ranking students.",
);

add(
  "Suggested timing",
  PACES.map((pace) => `${pace.label}. ${pace.detail}`),
  "Mini is 15–20 minutes: one idea, the practice, the checkpoint. A 45-minute lesson adds the worked example and the calculator. A 90-minute block can finish a category and start the next, or go deep on the capstone. Extended means the path plus the year across more than one day. Quarter, semester, and year pacing can be built from these. They are not separate products.",
  "Pick a pace that fits the period you actually have.",
  timerLine(45),
);

add(
  "Paycheck calculator",
  [
    "Open it from Unit 3 or from Calculators during the year.",
    "Enter gross pay. The engine returns federal, FICA, state, and net.",
    "FICA means Social Security plus Medicare. Income tax is separate.",
    "State tax is a fictional flat 3%. It is not a claim about a real state.",
    "The $1,600 example nets $1,321.45 with no benefits. The checkpoint uses $1,200.",
  ],
  "In plain words: gross is the whole paycheck, net is what lands in the bank. Real life: the banking app shows net, not the hourly rate times the hours. Do not call this a tax filing. It is a 2026 classroom estimate, not IRS Publication 15-T.",
  "Separate gross pay, FICA, income tax, and net pay.",
  timerLine(10),
);

add(
  "Card calculator",
  [
    "The classroom card is 21.99% APR with an $800 limit.",
    "Interest is the unpaid statement times that APR, divided by 12.",
    "The minimum is the greater of $35 or 2%, and not more than the statement.",
    "Unit 7 asks for interest on $600. The practice box starts at $400.",
    "The educational score is not a FICO score or a VantageScore.",
  ],
  "ELI5: APR is the yearly price of borrowing. Real life: paying only the minimum keeps the balance around so interest can be charged again. On $600 the interest is $11.00. Let them find it. Do not put the answer on the board before the second try.",
  "Find the interest on a statement and see why the minimum does not clear it.",
  timerLine(10),
);

add(
  "Emergency fund and car payment",
  [
    "Emergency target is essentials times the months, minus what is saved.",
    "Three months is a classroom target, not a law.",
    "The loan calculator asks for amount, APR, and months.",
    "Unit 8 borrows $8,000 at 7.99% for 48 months. Practice starts at $5,000.",
    "Fuel, insurance, and repairs are not inside the payment.",
  ],
  "ELI5: an emergency fund is money you do not touch until something breaks. A concert is not an emergency. Amortization means the payment slowly retires the loan. Early payments are mostly interest. Depreciation is the car becoming worth less. That drop is not cash leaving checking.",
  "Build an emergency target and read a loan payment.",
  timerLine(10),
);

add(
  "Budget, inflation, and subscriptions",
  [
    "Add the inflation percent to groceries before you subtract.",
    "Unit 5: $400 income, $100 of other bills, $220 groceries, 10% inflation.",
    "Ten percent of $220 is $22. Groceries become $242. Left is $58.",
    "StreamBox is $14 a month. Twelve months is $168.",
    "A small repeating charge is the one students forget to multiply.",
  ],
  "ELI5: inflation means the same cart costs more. A subscription charges you again until you cancel it. Real life: StreamBox looks like a snack on one bill and $168 across a year. If the plan is short, cut a want before rent or food.",
  "Apply inflation and a year of a subscription before the checkpoint.",
  timerLine(10),
);

add(
  "Plain words students will meet",
  [
    "Need: you get in trouble without it. Want: it is optional.",
    "Opportunity cost: the next best thing you do not get.",
    "Overdraft: spending money checking does not have. The fee here is $34.",
    "Deductible: what you pay before insurance pays.",
    "Phishing: a fake message that wants money or a password.",
  ],
  "Use the real-life line after the plain words. A $4 coffee can become a $34 fee. A $500 deductible on a $600 repair means insurance only helps with $100. A text from a 'boss' that wants gift cards is a stop sign. Pay nothing, then use a number you already had.",
  "Say need, want, opportunity cost, overdraft, deductible, and phishing in plain words.",
);

add(
  "Match, grants, and deposits",
  [
    "A match is extra pay when you contribute. It is not a stock gain.",
    "On a $1,600 check, 4% is $64. Half of a $64 contribution is $32.",
    "A grant does not get a monthly payment. A loan does.",
    "A security deposit is due once. Next month is rent, not rent plus deposit.",
    "Market performance stays N/A. Do not invent a return.",
  ],
  "If someone says the retirement balance 'made money in the market,' correct it. The balance is contributions plus match only. A grant is help you do not repay. The classroom loan in Unit 12 is an example, not a FAFSA result.",
  "Keep an employer match separate from a market return.",
);

add(
  "How active time is measured",
  [
    "Active time counts seconds while this tab is visible.",
    "The page must have been used within the last 2 minutes.",
    "Hidden tabs and longer pauses are left out.",
    "The certificate total is that active time, not the wall clock.",
    "Each category and the capstone keep their own totals.",
  ],
  "Read the sentence on the certificate with the class so the rule is not a surprise. A hidden tab does not count. Looking away for more than two minutes does not count. The demo roster says sample when the times were stamped for the fictional class.",
  "Explain which seconds the certificate counts.",
);

add(
  "The certificate students upload",
  [
    "Download certificate PDF. The file name includes the name and the ID.",
    "It is landscape US Letter, with selectable text and the VividLessons mark.",
    "Fields include class, SKU, start, end, active time, score, and achievement.",
    "Save the PDF. Upload that file to Classroom, Canvas, Schoology, or Blackboard.",
    "A drop box works the same way. A screenshot is optional.",
  ],
  "Show the button on the report and again in Teacher view. Example name: VividLife-Certificate-Avery-Chen-VL-PNBA-L6KD.pdf. The ID looks like VL-PNBA-L6KD. It is a verification code, not a login. You can download the same PDF from the learner card after you paste the save code.",
  "Students leave with a PDF they can upload.",
);

add(
  "Recommended video links",
  [
    "Introduction to interest. Khan Academy.",
    "https://www.youtube.com/watch?v=GtaoP0skPWc",
    "Compound interest introduction. Khan Academy.",
    "https://www.youtube.com/watch?v=Rm6UdfRs3gw",
    "Your video: paste a link you have opened. Leave it blank rather than guessing.",
  ],
  "Both Khan Academy links were opened as public YouTube videos: “Introduction to interest | Interest and debt | Finance & Capital Markets | Khan Academy” by Khan Academy, and “Compound interest introduction | Interest and debt | Finance & Capital Markets | Khan Academy” by Khan Academy. They are not VividLessons videos. Preview them before class. The third line is yours. Do not type a URL you have not opened.",
  "Use a real public video, or leave the blank until you have opened a link.",
);

add(
  "What is still a placeholder",
  [
    "The three job offers, wages, and benefits wait on Workbook v0.4.",
    "Insurance quotes and the savings rate are classroom fiction.",
    "The answer key is inside the app because there is no server.",
    "Do not publish this draft or turn on payments.",
    "This PowerPoint is not VL-LIFE-001-companion-v0.1.pptx.",
  ],
  "Name the limit: students can practice the decisions, and the verified workbook offers are not in this build yet. Keep the placeholder label visible.",
  "Know what is still a placeholder before you promise a feature.",
);

add(
  "How to run the class",
  [
    "Open with the rule: the grade is checkpoint mastery, not the fictional balance.",
    "Project the QR code and say the seed. Students use fictional names.",
    "Categories first. The 12-month year is the capstone.",
    "Calculator coaching: they type the numbers before you show the worked example.",
    "Pace with the in-app timer. A mini is 15–20 minutes. A lesson is 45. A block is 90.",
    "Download the certificate PDF. Upload that file, not only a screenshot.",
    "Google Classroom: Add or create, then File. Canvas, Schoology, or Blackboard: Submit or Upload file.",
    "Job offers stay Example / Placeholder Offers until Workbook v0.4. Leave checkout off.",
  ],
  "Stay for questions about the calculator, not about who finished with more fictional money. If the QR code is still the sample, swap in the PNG from Teacher view before you project this deck. Thank them for using fictional names.",
  "Leave class with a pace, a calculator plan, and the certificate upload.",
);

const outDir = "teacher-resources";
const publicDir = "public/teacher-resources";
mkdirSync(outDir, { recursive: true });
mkdirSync(publicDir, { recursive: true });
await pptx.writeFile({ fileName: `${outDir}/VL-LIFE-001-teacher-companion.pptx` });
await pptx.writeFile({ fileName: `${publicDir}/VL-LIFE-001-teacher-companion.pptx` });
console.log(`slides ${pptx.slides?.length ?? "written"}`);
