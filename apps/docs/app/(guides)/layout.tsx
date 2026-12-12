import type { ReactNode } from "react";
import { GuideNav } from "../../guide-nav";
import { componentsIndex } from "../../catalog";

export default function GuideLayout({ children }: { children: ReactNode }) {
  return (
    <div className="guide-layout">
      <GuideNav items={componentsIndex} />
      <main className="docs-article">{children}</main>
    </div>
  );
}
