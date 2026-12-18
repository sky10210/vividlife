import { useState } from "react";
import { JOB_OFFERS_LABEL, JOB_OFFERS_NOTE } from "../data/jobOffers";
import { PRODUCT } from "../data/assumptions";
import { CAPSTONE, PATH_UNITS } from "../learn/units";
import { pageBaseHref } from "../teacher/classroomLink";
import { readTeacherProfile } from "../teacher/profile";
import { BrandLockup } from "./BrandLockup";
import { SharePanel } from "./SharePanel";

export function Storefront({
  hasSave,
  onPreview,
  onResume,
  onTeacher,
}: {
  hasSave: boolean;
  onPreview: () => void;
  onResume: () => void;
  onTeacher: () => void;
}) {
  const teacher = readTeacherProfile();
  const [baseHref, setBaseHref] = useState(pageBaseHref);
  const [seed, setSeed] = useState(teacher?.seed ?? "");

  return (
    <>
      <header className="hero">
        <div className="hero-inner store-band">
          <div>
            <BrandLockup tone="on-navy" />
            <p className="kicker">{PRODUCT.brand} · {PRODUCT.sku}</p>
            <h1>VividLife</h1>
            <p className="lede">{PRODUCT.subtitle}</p>
            <p>
              Thirteen category modules, then a 12-month capstone. Students practice the decision before the fictional money moves.
              The grade is checkpoint mastery, not the balance they finish with.
            </p>
            <div className="actions">
              <button type="button" className="btn primary" onClick={onPreview}>Preview this module</button>
              <button type="button" className="btn ghost" onClick={onTeacher}>Open teacher view</button>
            </div>
          </div>
        </div>
      </header>
      <main className="page" id="main">
        <section aria-labelledby="modules-title">
          <h2 id="modules-title">The modules</h2>
          <p>Each card is one lesson on the path. Assign one, a sequence, or skip ahead to the capstone. The year is where the pieces meet.</p>
          <ol className="module-grid">
            {PATH_UNITS.map((unit) => (
              <li key={unit.id} className="card module-card">
                <p className="kicker">Module {unit.number}</p>
                <h3>{unit.title}</h3>
                <p>{unit.goal}</p>
              </li>
            ))}
            <li className="card module-card">
              <p className="kicker">Module {CAPSTONE.number}</p>
              <h3>{CAPSTONE.title}</h3>
              <p>{CAPSTONE.goal}</p>
            </li>
          </ol>
        </section>
        <section className="store-start" aria-labelledby="start-title">
          <div>
            <h2 id="start-title">Getting started</h2>
            <ol className="start-list">
              <li>Open Teacher view and save your name, school, class block, and seed. This browser remembers that profile. It is not a server account, and it does not store student records.</li>
              <li>Show the QR code or read the link. A shared seed keeps one period on the same event order.</li>
              <li>Students enter the classroom password, use a fictional name, and start the assigned categories.</li>
              <li>Coach the calculator: they type the numbers, then you look at the worked example.</li>
              <li>When the year closes, they download the certificate PDF and upload that file to Google Classroom, Canvas, Schoology, or Blackboard.</li>
            </ol>
            {hasSave && (
              <p>
                <button type="button" className="btn ghost" onClick={onResume}>Resume saved year</button>
              </p>
            )}
          </div>
          <SharePanel baseHref={baseHref} onBaseHref={setBaseHref} seed={seed} onSeed={setSeed} />
        </section>
        <section className="card store-offer" aria-labelledby="preview-title">
          <h2 id="preview-title">Preview, not checkout</h2>
          <p>This copy opens the classroom. It does not take a card, and live checkout is not turned on.</p>
          <div className="actions">
            <button type="button" className="btn primary" onClick={onPreview}>Preview this module</button>
            <button type="button" className="btn ghost" disabled>Checkout is not available</button>
          </div>
          <p className="callout">
            <strong>{JOB_OFFERS_LABEL}.</strong> {JOB_OFFERS_NOTE}
          </p>
        </section>
      </main>
    </>
  );
}
