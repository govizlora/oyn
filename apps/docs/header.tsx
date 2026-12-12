"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/oyn/button";
import { ThemeSwitch } from "../theme-switch";

import { profiles, repository } from "./project-profiles";

export function Header() {
  const path = usePathname();
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function loadStars() {
      try {
        const response = await fetch(
          `https://api.github.com/repos/${repository}`,
          { signal: controller.signal },
        );
        if (!response.ok) return;
        const { stargazers_count: count } = await response.json();
        if (Number.isSafeInteger(count) && count >= 0) setStars(count);
      } catch {
        // Keep the repository link available when GitHub is unreachable.
      }
    }
    void loadStars();
    return () => controller.abort();
  }, []);
  return (
    <header className="site-header">
      <nav aria-label="Main navigation" className="main-nav">
        <Button
          variant="ghost"
          render={<Link href="/" />}
          aria-label="oyn home"
          className="brand-link"
        >
          <span className="header-wordmark" />
        </Button>
        {[
          ["Docs", "/docs/"],
          ["Components", "/components/"],
        ].map(([label, href]) => {
          const current =
            path === href
              ? "page"
              : path.startsWith(href)
                ? "location"
                : undefined;
          return (
            <Button
              key={href}
              variant={current ? "secondary" : "ghost"}
              render={<Link href={href} />}
              aria-current={current}
              className="nav-link"
            >
              {label}
            </Button>
          );
        })}
      </nav>
      <div className="header-actions">
        {path !== "/" && <ThemeSwitch />}
        <nav aria-label="Project links" className="project-links">
          {profiles.map(({ name, label, href, path }) => (
            <Button
              key={name}
              variant="ghost"
              render={
                <a href={href} target="_blank" rel="noopener noreferrer" />
              }
              aria-label={
                name === "GitHub"
                  ? `Star oyn on GitHub${stars === null ? "" : `, ${stars} stars`}`
                  : label
              }
              className="project-link"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="project-icon"
                aria-hidden="true"
              >
                <path d={path} />
              </svg>
              {name === "GitHub" &&
                stars !== null &&
                stars.toLocaleString("en", {
                  notation: "compact",
                  maximumFractionDigits: 1,
                })}
            </Button>
          ))}
        </nav>
      </div>
    </header>
  );
}
