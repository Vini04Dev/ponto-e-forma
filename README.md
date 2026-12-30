# Ponto & Forma

Product catalog for Ponto & Forma, a 3D printing studio in São Sebastião do Paraíso, Brazil. Customers browse the pieces, build a list and send it by WhatsApp. The owner photographs and registers products from a phone, with no server and no monthly cost.

![The catalog's opening screen, with a tree being printed](docs/preview.webp)

[Catalog](https://vini04dev.github.io/ponto-e-forma/) · [Studio panel](https://vini04dev.github.io/ponto-e-forma/painel.html)

## What it does

- **Catalog:** search, categories, piece details with photos, sizes and colors, and a list that becomes a WhatsApp message.
- **Name keychain:** customers type a name, choose lettering and colors, and see the piece before asking for a price.
- **Printer:** a small WebGL scene, written without libraries, that prints four pieces layer by layer. Further down, scrolling the page prints a vase.
- **Gift finder and custom orders:** pick who the gift is for, or describe an idea and see its size next to a phone, to scale.
- **Photo first:** the panel opens the phone camera, then crops, rotates and corrects light and color on the device.
- **Instagram captions:** paste a caption and the panel fills in name, description, size, material, price and category. It also writes captions and draws post images.
- **Publishing:** the panel commits products and photos to this repository through the GitHub API, in a single commit, and warns when another device published first.

## How publishing works

`catalogo/produtos.json` is the database, and GitHub Pages serves it. Unpublished changes stay in the browser (IndexedDB). Publishing needs a fine-grained token limited to this repository with *Contents: read and write*. It is typed once in the panel and stored only on that device. Without a token, the panel still works as a demo.

Since the panel commits to `main`, run `git pull` before pushing code.

## Running

Plain HTML, CSS and JavaScript modules, with no build step or dependencies.

```bash
npx serve .
npm test
```
