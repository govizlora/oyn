# [![oyn wordmark above a raised Ceramic tab in a recessed track](assets/oyn-ceramic.png)](https://oyn.dev/)

**OYN — Tactile UI for React and HTML**

OYN is an open-source WebGPU UI library for building interfaces that look and feel like physical objects. Its shaders draw materials, reflections and shadows directly on HTML controls.

[Try the field recorder](https://oyn.dev/). Move the pointer across the play button and watch the highlight follow its edge. Turn off **Material layer** to see the HTML underneath.

## What can I build?

- **Skeuomorphic controls.** Press a [Ceramic button](https://oyn.dev/components/button/) or [switch tabs](https://oyn.dev/components/tabs/) to see the raised indicator glide along a recessed track.
- **Physical details.** Show shortcuts with [concave keycaps](https://oyn.dev/components/kbd/) or set a display into a [control panel](https://oyn.dev/docs/ceramic/).
- **Your own components.** Apply Ceramic to an existing element with [React or the DOM API](packages/react/README.md). Keep your event handlers and use [CSS or Tailwind](https://oyn.dev/docs/styling/) to control depth.

OYN uses WebGPU with WGSL shaders. If WebGPU is unavailable, the components keep working with CSS. There is no WebGL dependency or fallback.

## Try the components

Browse the [component gallery](https://oyn.dev/components/) for live previews, source and shadcn CLI commands. [Getting started](https://oyn.dev/docs/) shows how to install Tabs and set up the provider in a React 19 project.

## Architecture

- **Your app** owns semantics, layout, interaction and animation. HTML and UI SDK handle activation; CSS selectors and transitions set the host’s signed relief in `--oyn-elevation`.
- **Material** defines how a surface looks. Ceramic samples that one CSS length before a draw and uses its lighting settings to calculate reflections and shadows. It measures the corner radius separately.
- **Core** binds materials to DOM elements and renders them with WebGPU. Each surface carries its canvas inside its host. Core follows input and CSS playback on demand. It skips canvases entirely outside the viewport, including their shadow padding. The first frame back uses the current position and inputs.

Each host owns one material instance. Core supplies canvas dimensions, pixel scale, the content rectangle and HDR mode. The material owns its parameter layout and writes. Its instance exposes a read-only view. Browser observations wake the engine; sampling the current frame does not schedule another one.

## Develop

```sh
pnpm install
pnpm dev
```

Docs and Lab load workspace source directly. Use `pnpm pack` or `pnpm publish` from a package directory so pnpm builds the package and switches its entry point to `dist/`.

## Website

See the [website guide](apps/docs/README.md) to add a component or example.
Run `pnpm build:site` to export the site to `apps/docs/out/` for Vercel.

## Material Lab

With the local `apps/lab/` workspace installed, run `pnpm dev:lab` and open
[Material Lab](http://127.0.0.1:7457/). **Save as default** writes only the selected
preset: Ceramic to `packages/materials/src/ceramic/finish-defaults.ts`, Button or
Card to its registry preset, and Palette to `registry/ceramic/colors.css`.
Sample geometry, pigments, background and light placement stay in the browser.
