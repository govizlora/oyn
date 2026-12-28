"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Button } from "@registry/ceramic/button";
import { Tooltip } from "@registry/ceramic/tooltip";
import { Recess } from "@registry/ceramic/recess";
import { Check, Copy, Warning } from "@phosphor-icons/react";

export function CopyButton({ read }: { read: () => string }) {
  const [status, show] = useState("Copy code");
  useEffect(() => {
    if (status === "Copy code") return;
    const timer = setTimeout(() => show("Copy code"), 2000);
    return () => clearTimeout(timer);
  }, [status]);
  return (
    <Tooltip content={status} closeOnPress={false}>
      <Button
        size="icon"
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
    </Tooltip>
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
      <CopyButton read={() => ref.current?.innerText ?? ""} />
    </Recess>
  );
}
