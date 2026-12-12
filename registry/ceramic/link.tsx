"use client";

import type { ComponentProps } from "react";
import "./link.css";

export function Link({
  external = false,
  children,
  onPointerMove,
  target,
  rel,
  ...props
}: ComponentProps<"a"> & { external?: boolean }) {
  return (
    <a
      {...props}
      data-oyn-link=""
      target={external ? "_blank" : target}
      rel={external ? "noopener noreferrer" : rel}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (event.pointerType === "touch") return;
        event.currentTarget.style.setProperty(
          "--oyn-link-light",
          `${event.clientX}px ${event.clientY}px`,
        );
      }}
    >
      {children}
      {external && (
        <span aria-hidden="true" data-oyn-link-arrow="">
          ↗
        </span>
      )}
    </a>
  );
}
