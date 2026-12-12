"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Tabs, TabsPanel, TabsTab, TabsList } from "@/components/ui/oyn/tabs";
import { Recess } from "@/components/ui/oyn/recess";
import { CodeBlock, CopyButton, RecessedCode } from "./code-block";

export function ExampleTabs({
  label,
  title,
  source,
  code,
  children,
}: {
  label: string;
  title?: string;
  source: string;
  code: ReactNode;
  children: ReactNode;
}) {
  return (
    <Tabs defaultValue="preview" className="example">
      <div className="example-heading">
        {title && (
          <h2
            id={title.toLowerCase().replaceAll(" ", "-")}
            className="example-title"
          >
            {title}
          </h2>
        )}
        <TabsList aria-label={label} className="example-tabs">
          <TabsTab value="preview">Preview</TabsTab>
          <TabsTab value="code">Code</TabsTab>
        </TabsList>
        <CopyButton read={() => source} />
      </div>
      <Recess className="example-frame">
        <TabsPanel value="preview" keepMounted>
          <div className="preview-content">{children}</div>
        </TabsPanel>
        <TabsPanel value="code" className="source-panel">
          <CodeBlock className="source-code">{code}</CodeBlock>
        </TabsPanel>
      </Recess>
    </Tabs>
  );
}

export function InstallCommandPicker({
  commands,
}: {
  commands: { name: string; code: ReactNode }[];
}) {
  const [manager, select] = useState("npm");
  useEffect(() => {
    try {
      const name = localStorage.getItem("oyn.manager");
      if (name && commands.some((c) => c.name === name)) select(name);
    } catch {}
  }, [commands]);
  return (
    <div className="installer">
      <Tabs
        value={manager}
        onValueChange={(value) => {
          if (!value) return;
          select(value);
          try {
            localStorage.setItem("oyn.manager", value);
          } catch {}
        }}
      >
        <TabsList aria-label="Package manager" className="example-tabs">
          {commands.map(({ name }) => (
            <TabsTab key={name} value={name}>
              {name}
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
      <RecessedCode>
        {commands.find((c) => c.name === manager)?.code}
      </RecessedCode>
    </div>
  );
}
