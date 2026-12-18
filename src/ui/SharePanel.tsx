import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function SharePanel({ link }: { link: string }) {
  const [svg, setSvg] = useState("");
  const [png, setPng] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancel = false;
    setError("");
    setCopied(false);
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
    <section className="share-panel card" aria-labelledby="share-title" data-testid="share-panel">
      <p className="eyebrow">Class link</p>
      <h2 id="share-title">Show this to the class</h2>
      <p>Students who open this link, or scan the QR code, start the lesson for this class. They do not see this teacher screen.</p>
      <label className="field">
        <span>Unique class URL</span>
        <input readOnly value={link} aria-label="Class link" spellCheck={false} />
      </label>
      <p className="share-link">
        <a href={link} data-testid="class-link">{link}</a>
      </p>
      <div className="qr-frame">
        {svg ? (
          <img alt="QR code for the class link" data-testid="classroom-qr" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} />
        ) : (
          <p className="muted">Preparing the QR code…</p>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {copied && <p role="status">Class link copied.</p>}
      <div className="actions">
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            void navigator.clipboard?.writeText(link).then(
              () => setCopied(true),
              () => setCopied(false),
            );
          }}
        >
          Copy class link
        </button>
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
        <button
          type="button"
          className="btn ghost"
          onClick={() => {
            document.body.classList.add("printing-qr");
            window.print();
            window.setTimeout(() => document.body.classList.remove("printing-qr"), 500);
          }}
        >
          Print QR code
        </button>
      </div>
    </section>
  );
}
