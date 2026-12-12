"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/oyn/button";
import { Recess } from "@/components/ui/oyn/recess";
import { Check, Copy, Warning } from "@phosphor-icons/react";

export function CopyButton({ read }: { read: () => string }) {
  const [status, show] = useState("Copy code");
  useEffect(() => {
    if (status === "Copy code") return;
    const timer = setTimeout(() => show("Copy code"), 2000);
    return () => clearTimeout(timer);
  }, [status]);
  return (
    <Button
      size="icon"
      title={status}
      className="copy-code"
      aria-label={status}
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(read());
          show("Copied");
        } catch {
          show("Select to copy");
        }
      }}
    >
      {status === "Copied" ? (
        <Check />
      ) : status === "Copy code" ? (
        <Copy />
      ) : (
        <Warning />
      )}
    </Button>
  );
}

export function CodeBlock({ className = "", ...props }: ComponentProps<"pre">) {
  return <pre {...props} className={`code-block ${className}`} />;
}

export function RecessedCode(props: ComponentProps<"pre">) {
  const ref = useRef<HTMLPreElement>(null);
  return (
    <Recess className="code-recess">
      <CodeBlock {...props} ref={ref} />
      <CopyButton read={() => ref.current?.textContent ?? ""} />
    </Recess>
  );
}
