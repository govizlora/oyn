"use client";

import { useState, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Tag,
  Keyboard,
  Minus,
  ChatText,
  LinkIcon,
  BookOpen,
  PaintBrush,
  GridFour,
  CursorClick,
  SquaresFour,
  SidebarSimple,
  ToggleRight,
  TextAa,
  Rows,
  Square,
  Stack,
  CaretDown,
  Info,
  type Icon,
} from "@phosphor-icons/react";
import { SideNav, SideNavItem } from "@registry/ceramic/side-nav";
import { useButtonSurface } from "@registry/ceramic/button-surface";
import { Badge } from "@registry/ceramic/badge";
import { Input } from "@registry/ceramic/input";
import type { componentsIndex } from "./catalog";

const icons: Record<string, Icon> = {
  badge: Tag,
  button: CursorClick,
  "button-group": SquaresFour,
  card: Stack,
  input: TextAa,
  kbd: Keyboard,
  link: LinkIcon,
  separator: Minus,
  recess: Square,
  "side-nav": SidebarSimple,
  switch: ToggleRight,
  tabs: Rows,
  tooltip: ChatText,
};
export function GuideNav({ items }: { items: typeof componentsIndex }) {
  const path = usePathname();
  const router = useRouter();
  const [query, filter] = useState("");
  const toggle = useButtonSurface("secondary");
  const menu = useRef<HTMLDetailsElement>(null);
  const links = items.filter((item) =>
    item.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function navigate(href: string) {
    if (menu.current) menu.current.open = false;
    filter("");
    router.push(href);
  }
  return (
    <aside className="guide-nav">
      <details className="guide-menu" ref={menu}>
        <summary {...toggle} data-oyn-button="secondary">
          <SidebarSimple />
          Browse docs
          <CaretDown />
        </summary>
      </details>
      <div className="guide-list">
        <SideNav aria-label="Guides" currentHref={path} onNavigate={navigate}>
          <SideNavItem href="/docs/" icon={<BookOpen />}>
            Getting started
          </SideNavItem>
          <SideNavItem href="/docs/styling/" icon={<PaintBrush />}>
            Styling
          </SideNavItem>
          <SideNavItem href="/docs/ceramic/" icon={<Stack />}>
            Ceramic
          </SideNavItem>
          <SideNavItem href="/about/" icon={<Info />}>
            About oyn
          </SideNavItem>
        </SideNav>
        <h2 className="nav-category">
          Components <Badge>{items.length}</Badge>
        </h2>
        <Input
          type="search"
          aria-label="Find a component"
          placeholder="Find a component"
          value={query}
          onChange={(e) => filter(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && links.length === 1)
              navigate(links[0].href);
          }}
        />
        <SideNav
          aria-label="Component library"
          currentHref={path}
          onNavigate={navigate}
        >
          {!query && (
            <SideNavItem href="/components/" icon={<GridFour />}>
              All components
            </SideNavItem>
          )}
          {links.map(({ slug, href, title }) => {
            const Glyph = icons[slug] ?? Square;
            return (
              <SideNavItem key={slug} href={href} icon={<Glyph />}>
                {title}
              </SideNavItem>
            );
          })}
        </SideNav>
        {!links.length && (
          <p className="empty-list" role="status">
            No matches
          </p>
        )}
      </div>
    </aside>
  );
}
