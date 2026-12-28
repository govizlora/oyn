# [![oyn wordmark above a raised Ceramic tab in a recessed track](assets/oyn-ceramic.png)](https://oyn.dev/)

**UI you can feel**

OYN is a WebGPU UI library for React and native HTML. Its Ceramic Button lifts on hover and sinks on press. Ceramic Tabs move a raised indicator along a recessed track. The controls keep working with CSS when WebGPU is unavailable.

## Try the components

Browse the [component gallery](https://oyn.dev/components/) for live previews, source and shadcn CLI commands. [Getting started](https://oyn.dev/docs/) shows how to install Tabs and set up the provider in a React 19 project.

To apply a material to an existing element, use [the React bindings or the plain DOM API](packages/react/README.md).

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

The [oyn website](https://oyn.dev/) lives in `apps/docs/`. Its Next.js App Router
pages use the public oyn packages. Run `pnpm build:site` to export the homepage,
guides and component examples to `apps/docs/out/` for Vercel.

## Material Lab

With the local `apps/lab/` workspace installed, run `pnpm dev:lab` and open
[Material Lab](http://127.0.0.1:7457/). **Save as default** writes only the selected
preset: Ceramic to `packages/materials/src/ceramic/finish-defaults.ts`, Button or
Card to its registry preset, and Palette to `registry/ceramic/colors.css`.
Sample geometry, pigments, background and light placement stay in the browser.
