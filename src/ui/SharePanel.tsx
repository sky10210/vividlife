import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { classroomUrl } from "../teacher/classroomLink";

export function SharePanel({
  baseHref,
  onBaseHref,
  seed,
  onSeed,
}: {
  baseHref: string;
  onBaseHref: (value: string) => void;
  seed: string;
  onSeed: (value: string) => void;
}) {
  const link = classroomUrl(baseHref, seed);
  const [svg, setSvg] = useState("");
  const [png, setPng] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancel = false;
    setError("");
    QRCode.toString(link, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0D1B2A", light: "#FFFFFF" } })
      .then((nextSvg) => {
        if (!cancel) setSvg(nextSvg);
      })
      .catch(() => {
        if (!cancel) setError("This browser could not draw the QR code. Copy the link instead.");
      });
    QRCode.toDataURL(link, { margin: 1, width: 512, errorCorrectionLevel: "M", color: { dark: "#0D1B2A", light: "#FFFFFF" } })
      .then((nextPng) => {
        if (!cancel) setPng(nextPng);
      })
      .catch(() => {
        if (!cancel) setPng("");
      });
    return () => {
      cancel = true;
    };
  }, [link]);

  function download(contents: BlobPart, type: string, filename: string) {
    const url = URL.createObjectURL(new Blob([contents], { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="share-panel" aria-labelledby="share-title" data-testid="share-panel">
      <h2 id="share-title">Student access</h2>
      <p>Show this QR code or read the link. A seed keeps one class on the same event order. The code is a link, not a login.</p>
      <label className="field">
        <span>Classroom link</span>
        <input value={baseHref} onChange={(event) => onBaseHref(event.target.value)} aria-label="Classroom link" spellCheck={false} />
      </label>
      <label className="field">
        <span>Classroom seed</span>
        <input value={seed} onChange={(event) => onSeed(event.target.value)} aria-label="Classroom seed" placeholder="Optional, such as a class code" spellCheck={false} />
      </label>
      <p className="share-link">
        <a href={link}>{link}</a>
      </p>
      <div className="qr-frame">
        {svg ? (
          <img alt="QR code for the classroom link" data-testid="classroom-qr" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} />
        ) : (
          <p className="muted">Preparing the QR code…</p>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button
          type="button"
          className="btn ghost"
          disabled={!png}
          onClick={() => {
            const comma = png.indexOf(",");
            const bytes = Uint8Array.from(atob(png.slice(comma + 1)), (char) => char.charCodeAt(0));
            download(bytes, "image/png", "vividlife-classroom-qr.png");
          }}
        >
          Download QR code PNG
        </button>
        <button
          type="button"
          className="btn ghost"
          disabled={!svg}
          onClick={() => download(svg, "image/svg+xml", "vividlife-classroom-qr.svg")}
        >
          Download QR code SVG
        </button>
      </div>
    </section>
  );
}
