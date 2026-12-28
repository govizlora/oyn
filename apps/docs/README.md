# Website

[Run locally](../../README.md#develop) · [Homepage](app/page.tsx) · [Guides](app/%28guides%29/docs/) · [Recorder](recorder/)

## Add a component

Start with the [registry](../../registry/ceramic/) and [register the files](../../registry.json). Use the same name for the registry item, the MDX page and the gallery example.

For example, [Button](../../registry/ceramic/button.tsx) pairs [button.mdx](content/components/button.mdx) with [button.tsx](examples/button.tsx). For a variant, reference a separate example such as [button-loading.tsx](examples/button-loading.tsx) from the same page.

## Check your changes

Run `pnpm test` to check the registry and packages. Run `pnpm test:browser` to build the site and test interactions in headless Chrome.
