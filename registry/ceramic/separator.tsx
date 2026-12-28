import type { ComponentProps } from "react";
import { Recess } from "./recess";
import "./separator.css";

export function Separator(props: ComponentProps<"div">) {
  return <Recess role="separator" {...props} data-oyn-separator="" />;
}
