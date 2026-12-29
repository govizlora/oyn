"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Button } from "@registry/ceramic/button";
import { Tooltip } from "@registry/ceramic/tooltip";
import { Recess } from "@registry/ceramic/recess";
import { Check, Copy, LinkIcon, Warning } from "@phosphor-icons/react";

export function CopyButton({
  read,
  label = "Copy code",
  href,
}: {
  read: () => string;
  label?: string;
  href?: string;
}) {
  const [status, show] = useState(label);
  useEffect(() => {
    if (status === label) return;
    const timer = setTimeout(() => show(label), 2000);
    return () => clearTimeout(timer);
  }, [status, label]);
  return (
    <Tooltip content={status} closeOnPress={false}>
      <Button
        size={href ? "icon-sm" : "icon"}
        variant={href ? "ghost" : "secondary"}
        className={href ? "guide-anchor" : "copy-code"}
        aria-label={status}
        aria-live="polite"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(read());
            show("Copied");
          } catch {
            if (href) location.hash = href;
            else show("Select to copy");
          }
        }}
      >
        {status === "Copied" ? (
          <Check />
        ) : status === label ? (
          href ? (
            <LinkIcon />
          ) : (
            <Copy />
          )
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

export function RecessedCode({
  copyLabel,
  ...props
}: ComponentProps<"pre"> & { copyLabel?: string }) {
  const ref = useRef<HTMLPreElement>(null);
  return (
    <Recess className="code-recess">
      <CopyButton label={copyLabel} read={() => ref.current?.innerText ?? ""} />
      <CodeBlock {...props} ref={ref} />
    </Recess>
  );
}
