"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Tabs, TabsList, TabsTab } from "@registry/ceramic/tabs";
import { Recess } from "@registry/ceramic/recess";
import { CopyButton } from "./code-block";
import { TimeRangeTabs } from "./quick-start";

export function TimeRangeDemo() {
  return (
    <Recess className="docs-demo">
      <TimeRangeTabs />
    </Recess>
  );
}

export function Heading({
  id,
  step,
  children,
}: {
  id: string;
  step?: number;
  children: string;
}) {
  const Tag = step ? "h3" : "h2";
  const href = "#" + id;
  // A linked step may mount after the browser has already tried to scroll.
  useEffect(() => {
    if (location.hash === href) document.getElementById(id)?.scrollIntoView();
  }, [id, href]);
  return (
    <Tag id={id} className={step ? "guide-step" : "guide-section"}>
      {step && <span className="step-number">{step}.</span>}
      <a href={href} className="heading-link">
        {children}
      </a>
      <CopyButton
        href={href}
        label={"Copy link to " + children}
        read={() => new URL(href, location.href).href}
      />
    </Tag>
  );
}

export function SetupTabs({ children }: { children: ReactNode }) {
  const [route, select] = useState("sdk");
  useEffect(() => {
    function followStep() {
      const id = location.hash.slice(1);
      const route = id.split("-")[0];
      if (!["sdk", "base", "plain"].includes(route)) return;
      select(route);
      if (id === route) document.getElementById("setup")?.scrollIntoView();
    }
    followStep();
    window.addEventListener("hashchange", followStep);
    return () => window.removeEventListener("hashchange", followStep);
  }, []);
  return (
    <Tabs
      value={route}
      onValueChange={(value) => {
        if (!value) return;
        select(value);
        history.replaceState(history.state, "", "#" + value);
      }}
    >
      <TabsList id="setup" className="example-tabs" aria-label="React setup">
        <TabsTab value="sdk">UI SDK</TabsTab>
        <TabsTab value="base">Base UI</TabsTab>
        <TabsTab value="plain">Plain React</TabsTab>
      </TabsList>
      {children}
    </Tabs>
  );
}
