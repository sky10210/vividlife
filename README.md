# VividLife: The Real World Simulator

Milestone 3 classroom build for VividLessons. SKU `VL-LIFE-001-INTERACTIVE`.

A fictional 12-month year in the browser. Paychecks, bills, savings buckets, and a learning card all post to one ledger. The grade is checkpoint mastery, not how much fictional money is left at the end. There is no wealth leaderboard.

VividBank, VividCover, the employers, and the rents are classroom fiction. They are not a bank, an insurer, or a job offer.

## Run it

```bash
npm install
npm test
npm run dev
```

Open the local Vite URL. The classroom gate asks for the shared password and remembers a correct entry until the tab closes. `npm run dev` is a local preview: the gate is in front, and the lesson files are still readable in this repository.

`npm run build` typechecks, writes a static site to `dist/`, and encrypts the application JavaScript, the stylesheet, and the teacher PowerPoint into `dist/gate-payload.json`. The page that `dist/` serves does not include the lesson text in the clear. Open `dist/index.html` in Chrome, Edge, or Firefox from the folder itself. Serve that folder only when a phone on the same network should open it. No server, no API key, and no student record leaves the browser.

## Host the sealed folder

Publish the contents of `dist/`, not this repository root. The root `index.html` is the Vite source entry and loads `/src/main.tsx`.

The sealed folder is ordinary static files: `index.html`, `gate.js`, `gate-payload.json`, font files under `assets/`, `favicon.svg`, and the teacher deck inside the encrypted payload. The host only has to serve those files and run JavaScript. This build does not call WordPress, a payment API, or a store.

Paths in the sealed page are relative to that folder (`assets/...`, `favicon.svg`, `gate-payload.json`). Vite stays on its default root base during the build. The seal step rewrites `/assets/` to `assets/`, so the script and stylesheet resolve from the page rather than from the domain root. A base of `/vividlife/` would pin the files to one prefix. The same folder works at a site root or in a subdirectory, including `https://<user>.github.io/vividlife/` and a directory on a host that can serve static files. Open `index.html` in that folder.

Use a fictional first name. Do not type a Social Security number, a real bank login, or another person’s information.

## What a year includes

- Setup for a fictional learner: name, class block, replay seed, and Guided, Standard, or Challenge. The mode changes hints and whether extra questions count. It does not change the events.
- Three **Example / Placeholder Offers** in `src/data/jobOffers.ts`. They are not the owner’s verified Workbook v0.4 offers.
- Housing, transportation, health, retirement, overdraft, a learning card, and insurance choices.
- Twelve months. Each month: paycheck stub, bills, a spending plan, sometimes a life event, sometimes a checkpoint, then a statement.
- 55 or more original life events, tagged to VividLessons units and to the six Jump$tart / CEE national standard domains.
- A learning path for Units 1–13, then Unit 14, the 12-month year, as the capstone. A teacher can assign one category, a sequence, or the capstone alone, and can pick a 15–20 minute mini-lesson, a 45-minute lesson, a 90-minute block, or the extended simulation.
- Each category has a goal, a short lesson, a worked example, plain-language terms, a calculator tied to the same money engine, and a two-attempt checkpoint. Budgeting and inflation, transportation, consumer protection, and subscriptions now have scored checkpoints.
- Active time: start, end, and seconds while the tab is visible and the page was used within the last 2 minutes. Hidden tabs and longer pauses are left out. Category time and capstone time are stored separately.
- A short Teacher screen. The teacher enters the teacher access code and gets one class link plus a QR code. Students who open that link, or scan the code, start the student lesson for that class. The link is a `class` query on the same static page, so it works without a server. The screen also keeps the classroom timer and local results: paste `VL1.` save codes or load a fictional demo class, then review checkpoint mastery and duration. It does not rank learners by wealth and it does not upload anything. Answer key, standards, and assignment options sit behind More class tools. Demo-class durations are labeled demo sample times. Start and finish times are a local date and time.
- The certificate shows one local date and time for the start and the finish. It does not print a raw timestamp, and it does not carry the placeholder-offers label.
- A landscape US Letter certificate PDF and a financial health report PDF. The certificate uses the VividLessons mark and is meant to be uploaded to an LMS or a drop box.
- A teacher PowerPoint at `teacher-resources/VL-LIFE-001-teacher-companion.pptx`. It is not the Drive file named `VL-LIFE-001-companion-v0.1.pptx`. Instructional slides carry a learning objective and a plain-language national standards footer. The student-access slide has a sample QR code to replace from Teacher view.
- The opening screen is the module overview: a short path in three steps, the 13 categories, the capstone, and a preview button. Checkout is not available. A `?class=` link skips that overview and opens the student lesson for that class.
- The teacher screen can remember a teacher name, optional school, class block, seed, and pace in this browser only, inside More class tools. The class QR code points at `?class=` plus a short code stored in this browser. That code is not the classroom password.
- Checking, high-yield savings with named buckets, and an optional learning card. Balances are the sum of the ledger in integer cents.
- An educational credit score estimate with the factor weights on screen. It is not a FICO® score or a VantageScore®.
- Auto-save in `localStorage` (`vividlife.vl1`) and a portable save code that starts with `VL1.`.
- A financial health report and a completion certificate. The capstone certificate id is a hash of the learner, seed, mode, mastery, ledger length, and net worth. The clock time is not part of the hash. A category-only assignment uses a separate path hash.

## Money rules (classroom model)

All money is integer cents. `divRound` rounds half away from zero. The ledger sum is the balance. There is no sub-cent carry.

Paycheck withholding is an **educational estimate for tax year 2026**, not IRS Publication 15-T withholding and not tax advice.

- Federal income tax uses the single standard deduction of $16,100 and the single brackets in IRS Rev. Proc. 2025-32, IRB 2025-45.
- Social Security is 6.2% up to the 2026 wage base of $184,500.
- Medicare is 1.45%, plus 0.9% Additional Medicare on FICA wages over $200,000.
- State withholding is a **fictional flat 3%**. It is not a claim about any state.
- In this classroom, a health premium reduces federal, state, and FICA wages. A traditional retirement contribution reduces federal and state wages and does not reduce FICA wages.
- A regular check is withheld by annualizing that check. A third biweekly check in January or July uses the same per-check withholding, so take-home is higher. The simulation year is mapped to 2026 only to count paydays. January 1, 2026 is a Thursday. Biweekly pay starts Friday, January 2.

The learning card is the fictional VividBank Learning Card: $800 limit, 21.99% APR. Interest is the unpaid prior statement times APR ÷ 12. Paying the statement in full keeps a grace period on new purchases. The minimum is the greater of $35 or 2% of the statement, and never more than the statement. A payment under the minimum adds a $29 late fee and a late mark. The payoff calculator assumes no grace, so students can see a minimum-payment trap. That calculator is separate from the simulation.

The auto loan, when chosen, is a 2015 Cedar Hatch example: $7,400 price, $500 down, 9.49% APR, 36 months. A missed payment becomes an arrear plus a $25 late fee. The next amortization bill waits until that arrear is paid. The car’s classroom value declines about 1.5% a month. That decline is not cash leaving checking.

Savings earn a fictional 4.00% APY, compounded monthly and rounded to the cent. Buckets are labels on one balance. Interest is shared in proportion to the buckets.

Overdraft, if on, spends unassigned savings, then the future goal, then the emergency fund. If savings cannot cover the debit, the item still posts and a $34 fee is charged, up to three times a month. If overdraft is off, the debit is declined. A transfer into savings does not use overdraft.

Card purchases count as spending when they are charged. Card payments and savings transfers are not counted again as expenses. A security deposit and a car down payment are balance-sheet moves, not monthly spending.

Checkpoints award 10 points on the first correct answer and 5 on the second. After two misses the points are 0 and the explanation is shown. Achievement bands: Distinction 90% and above, Proficient 80%, Developing 70%, otherwise Foundation.

## Source map

```text
src/domain/     cents, tax, payroll, calendar, card, loan, savings, claims, score, seeded RNG
src/data/       placeholder offers, housing, transport, insurance, events, checkpoints, standards, crosswalk
src/sim/        ledger, month loop, save codes, financial health report
src/teacher/    save-code roster, fictional demo class, gradebook CSV, classroom seed
src/learn/       category lessons, practice calculators, assignment codes, active time
src/gate/       classroom password gate and the production-build encryption
src/brand/      VividLessons mark, certificate PDF, financial health report PDF
src/ui/         setup wizard, learning path, banking dashboard, month flow, calculators, teacher view
src/styles/     VividLessons tokens
teacher-resources/  teacher PowerPoint and a sample certificate PDF
```

Brand tokens: deep navy `#0D1B2A`, vivid blue `#2563EB`, button blue `#1D4ED8`, cyan `#22D3EE`, emerald `#10B981` with text green `#047857`, background `#F8FAFC`, text `#102033`. Poppins throughout, self-hosted from Fontsource (SIL Open Font License). The page layout follows the owner’s portfolio card grid: a centered column, a rounded navy header, and two-column lesson cards that stack on a narrow screen.

## Tests

`npm test` covers paycheck tax math, card interest, minimums, utilization, and the payoff trap, the emergency-fund target, the 36-month auto loan, the 2026 payday calendar, insurance claims, savings interest, careful and tight 12-month years, seed replay, the 55+ event library, teacher save-code import and CSV export, the standards crosswalk, category checkpoints and active time, certificate PDF text, save-code round trip, the classroom gate, the sealed production files, and rendered setup, teacher, and month screens.

## Placeholder items waiting on the owner

These are labeled in the code and on screen. They are not verified workbook figures.

- The three job offers, wages, schedules, health premiums, and retirement matches.
- Rents, deposits, transit fare, insurance premiums, the 3% state rate, the 4% savings APY, the card terms, and the overdraft fee.
- The life-event library is original classroom fiction. It is not a workbook chapter.
- Investing shows contributions and employer match only. Market performance is marked N/A in the standards crosswalk.

Drop verified Workbook v0.4 offers into `src/data/jobOffers.ts` when they are available. The rest of the app reads that list.

## Production status

| Status | This build |
| --- | --- |
| Created | Yes. This repository is the Milestone 3 application, built on the Milestone 2 year. |
| Saved | In the browser only (`localStorage` and a portable code). The teacher view does not add a server database. |
| Tested | `npm test` and `npm run build` on this commit. Browser pass includes the classroom gate, the category path, a lesson with the glossary, teacher duration, the certificate PDF, and the teacher slides. |
| QA passed | Not a separate QA sign-off. |
| Rights cleared | Not claimed. Copy is original classroom fiction. Offers are placeholders pending the workbook. |
| Ready for review | The pull request is ready for the owner to read. |
| Approved | No. |
| Published | The working copy is this private Origin draft. A separate private GitHub repository is the share target. No public repository was updated. |
| Deployed | No. Nothing was deployed, GitHub Pages is not enabled, and no production site was changed. |

## Still not in this build

Accounts, a server-side class roster, Firebase, Stripe, and deployment. The teacher tools read save codes on this device only. The checkpoint answer key is hidden on student screens and sits behind the teacher access code. In the production build the lesson file is encrypted and opens with the shared classroom password. That password is not printed on the class QR code. A class link is the student entry after the password: it does not replace the seal. The password keeps the built files from being read as plain text, and it will not stop someone who already knows it or who can read this repository. `npm run dev` does not encrypt the source. Do not enter live payment details. There are none to enter.

If a production build reports that the verifier does not match, run `node scripts/run-bundled.mjs write-verifier-entry.ts` and keep the generated `src/gate/verifier.ts`. Do not write the classroom password into student handouts, the page, or commit messages.
