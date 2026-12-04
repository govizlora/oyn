"use client";
import { useState, type ReactNode } from "react";
import { Tabs, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { TabsList } from "@/components/ui/oyn/tabs";
import { ButtonDemo } from "./button-demo";
import { TabsDemo } from "./tabs-demo";
import { CodeBlock, RecessedCode } from "./code-block";
import { Recess } from "./recess";

const examples = { button: ButtonDemo, tabs: TabsDemo };
export type ExampleItem = keyof typeof examples;

export function ExampleTabs({
  item,
  source,
}: {
  item: ExampleItem;
  source: ReactNode;
}) {
  const Demo = examples[item];
  return (
    <Tabs defaultValue="preview">
      <TabsList
        aria-label={item === "button" ? "Button example" : "Tabs example"}
        className="example-tabs"
      >
        <TabsTab value="preview">Preview</TabsTab>
        <TabsTab value="code">Code</TabsTab>
      </TabsList>
      <Recess className="example-frame">
        <TabsPanel value="preview" className="preview-panel" keepMounted>
          <div className="preview-content">
            <Demo />
          </div>
        </TabsPanel>
        <TabsPanel value="code" className="source-panel">
          <CodeBlock className="source-code">{source}</CodeBlock>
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
  const [index, setIndex] = useState(0);
  return (
    <div>
      <select
        className="package-manager"
        aria-label="Package manager"
        value={commands[index].name}
        onChange={(event) => setIndex(event.currentTarget.selectedIndex)}
      >
        {commands.map(({ name }) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      <RecessedCode>{commands[index].code}</RecessedCode>
    </div>
  );
}
