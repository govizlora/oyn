"use client";

import type { ComponentProps } from "react";
import { Recess } from "./recess";
import "./input.css";

type TextType =
  "text" | "search" | "email" | "url" | "tel" | "password" | "number";

export function Input({
  type = "text",
  ...props
}: ComponentProps<"input"> & { type?: TextType }) {
  return (
    <Recess data-oyn-input="">
      <input {...props} type={type} data-oyn-field="" />
    </Recess>
  );
}
