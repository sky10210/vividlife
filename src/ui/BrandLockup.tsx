export function BrandLockup({ tone, product }: { tone: "on-navy" | "on-light"; product?: string }) {
  return (
    <span className={`vl-brand ${tone}`}>
      <span className="vl-logo" aria-hidden="true" />
      <span className="vl-brand-copy">
        <span className="vl-brand-name">vividlessons</span>
        <span className="vl-brand-tagline">Learn. Apply. Succeed.</span>
        {product ? <span className="vl-brand-product">{product}</span> : null}
      </span>
    </span>
  );
}
