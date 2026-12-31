# Ponto & Forma

Product catalog for Ponto & Forma, a 3D printing studio in São Sebastião do Paraíso, Brazil. Customers browse the pieces, build a list and send it by WhatsApp. The owner photographs and registers products from a phone, with no server and no monthly cost.

![The catalog's opening screen, with the studio's animated logo](docs/preview.webp)

[Catalog](https://vini04dev.github.io/ponto-e-forma/) · [Studio panel](https://vini04dev.github.io/ponto-e-forma/painel.html)

## What it does

- **Catalog:** search, categories, piece details with photos, sizes and colors, and a list that becomes a WhatsApp message.
- **Name keychain:** customers type a name, choose lettering and colors, and see the piece before asking for a price.
- **Animated logo:** the studio's badge redrawn as SVG. It prints its own cube once, then a ribbon keeps circling it, and it shrinks into the navigation bar as the page scrolls.
- **Five pieces in 3D:** a pencil holder, a cat, a house, a tree and a gift box, modeled in code with Three.js. Scrolling prints one after the other, with the infill visible at the cut. Each one can be recolored before asking for it.
- **Consistent catalog photos:** every piece is cut out onto the same backdrop, and the original photos stay inside its page.
- **Custom orders:** describe an idea and see its size next to a phone, to scale.
- **Photo first:** the panel opens the phone camera, then crops, rotates and corrects light and color on the device.
- **Instagram captions:** paste a caption and the panel fills in name, description, size, material, price and category. It also writes captions and draws post images.
- **Publishing:** the panel commits products and photos to this repository through the GitHub API, in a single commit, and warns when another device published first.

## How publishing works

`catalogo/produtos.json` is the database, and GitHub Pages serves it. Unpublished changes stay in the browser (IndexedDB). Publishing needs a fine-grained token limited to this repository with *Contents: read and write*. It is typed once in the panel and stored only on that device. Without a token, the panel still works as a demo.

Since the panel commits to `main`, run `git pull` before pushing code.

## Running

Plain HTML, CSS and JavaScript modules, with no build step. Three.js is the only library, bundled in `vendor/` and loaded only when the 3D section is near.

```bash
npx serve .
npm test
```
