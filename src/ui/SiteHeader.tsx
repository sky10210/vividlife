import { forwardRef, type ReactNode } from "react";
import { BrandLockup } from "./BrandLockup";

export const SiteHeader = forwardRef<HTMLElement, { product?: string; children?: ReactNode }>(function SiteHeader(
  { product, children },
  ref,
) {
  return (
    <header className="site-nav" ref={ref}>
      <div className="site-nav-inner">
        <BrandLockup tone="on-light" product={product} />
        {children ? <div className="site-nav-actions">{children}</div> : null}
      </div>
    </header>
  );
});
