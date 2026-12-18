import { JOB_OFFERS_LABEL, JOB_OFFERS_NOTE } from "../data/jobOffers";
import { PRODUCT } from "../data/assumptions";
import { CAPSTONE, PATH_UNITS } from "../learn/units";
import { SiteHeader } from "./SiteHeader";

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
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader product="VividLife">
        <a className="nav-link" href="#modules">Modules</a>
        <button type="button" className="btn ghost small" onClick={onTeacher}>For teachers</button>
        <button type="button" className="btn primary small" onClick={onPreview}>Start the lesson</button>
      </SiteHeader>
      <main className="page" id="main">
        <header className="hero">
          <p className="kicker">{PRODUCT.brand} · {PRODUCT.sku}</p>
          <h1>VividLife</h1>
          <p className="lede">{PRODUCT.subtitle}</p>
          <p>
            Interactive personal finance for a real classroom. Students build mastery category by category.
            The 12-month simulation, the report, and the certificate are the capstone.
          </p>
          <div className="actions">
            <button type="button" className="btn primary" onClick={onPreview}>Preview this module</button>
          </div>
        </header>
        <section aria-labelledby="start-title">
          <h2 id="start-title">Getting started</h2>
          <p className="note">Choose a category, work the lesson, then bring the pieces together in the capstone.</p>
          <div className="module-grid step-grid">
            <article className="card module-card">
              <p className="eyebrow">01 / Path</p>
              <h3>Choose a category</h3>
              <p>Thirteen lessons, one decision at a time. The year waits until those categories are done.</p>
            </article>
            <article className="card module-card">
              <p className="eyebrow">02 / Practice</p>
              <h3>Students learn by doing</h3>
              <p>A short lesson, a worked example, a calculator, and a checkpoint. The grade is mastery, not the ending balance.</p>
            </article>
            <article className="card module-card">
              <p className="eyebrow">03 / Evidence</p>
              <h3>Collect the certificate</h3>
              <p>The capstone closes with a report and a certificate PDF students can upload to the school LMS.</p>
            </article>
          </div>
          {hasSave && (
            <p>
              <button type="button" className="btn ghost" onClick={onResume}>Resume saved year</button>
            </p>
          )}
        </section>
        <section aria-labelledby="modules-title" id="modules">
          <h2 id="modules-title">The modules</h2>
          <p className="note">Each card is one lesson. Assign one, a sequence, or go on to the capstone when the categories are complete.</p>
          <ol className="module-grid">
            {PATH_UNITS.map((unit) => (
              <li key={unit.id} className="card module-card">
                <p className="eyebrow">{String(unit.number).padStart(2, "0")} / Category</p>
                <h3>{unit.title}</h3>
                <p>{unit.goal}</p>
                <div className="tags"><span>{unit.activity}</span></div>
              </li>
            ))}
            <li className="card module-card">
              <p className="eyebrow">{String(CAPSTONE.number).padStart(2, "0")} / Capstone</p>
              <h3>{CAPSTONE.title}</h3>
              <p>{CAPSTONE.goal}</p>
              <div className="tags"><span>Full simulation</span><span>Certificate</span></div>
            </li>
          </ol>
        </section>
        <section className="card store-offer" aria-labelledby="preview-title">
          <p className="eyebrow">Preview</p>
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
        <footer className="site-footer">© 2026 Vivid Lessons. All rights reserved. | VividLessons.com</footer>
      </main>
    </>
  );
}
