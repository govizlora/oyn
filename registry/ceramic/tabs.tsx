"use client";

import type { ComponentProps } from "react";
import { mergeProps } from "@ui-sdk/react/primitive";
import {
  TabsIndicator,
  TabsList as List,
  TabsTab as Tab,
} from "@ui-sdk/react/tabs";
import { ceramic, useMaterial } from "@oyn/react";
import { useButtonSurface } from "./button-surface";
import { useHostRef } from "./use-host-ref";
import "./colors.css";
import "./tabs.css";

export * from "@ui-sdk/react/tabs";

export function CeramicTabsList({
  radius,
  ref,
  children,
  ...props
}: ComponentProps<typeof List> & { radius?: number }) {
  const track = useMaterial({ material: ceramic });
  const indicator = useMaterial({ material: ceramic });
  const style =
    radius === undefined ? undefined : { "--oyn-track-radius": radius + "px" };
  return (
    <List
      {...mergeProps({ style }, props)}
      ref={useHostRef(track, ref)}
      data-oyn-track=""
    >
      {(state) => (
        <>
          <TabsIndicator
            ref={indicator}
            data-slot="tabs-indicator"
            data-oyn-indicator=""
            aria-hidden
          />
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </List>
  );
}

export { CeramicTabsList as TabsList };

function GhostTabFace({ ref, ...props }: ComponentProps<"button">) {
  const face = useButtonSurface("ghost", ref);
  const selected = props["aria-selected"];
  if (selected === true || selected === "true") {
    return <button {...props} ref={ref} />;
  }
  return (
    <button {...props} {...face} style={{ ...face.style, ...props.style }} />
  );
}

export function TabsTab({
  render = <GhostTabFace />,
  ...props
}: ComponentProps<typeof Tab>) {
  return <Tab {...props} render={render} />;
}

/** One raised surface behind the SDK panels, independent of their presence. */
export function TabsPanels({ ref, ...props }: ComponentProps<"div">) {
  const surface = useMaterial({ material: ceramic });
  return (
    <div {...props} ref={useHostRef(surface, ref)} data-oyn-tab-panels="" />
  );
}
