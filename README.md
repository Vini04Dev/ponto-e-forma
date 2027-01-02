# Ponto & Forma

Product catalog for Ponto & Forma, a 3D printing studio in São Sebastião do Paraíso, Brazil. Customers browse the pieces, build a list and send it by WhatsApp. The owner photographs and registers products from a phone.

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
- **Many at once:** drop a batch of photos and each one becomes a hidden draft to finish later.
- **Pricing:** filament, energy, labor and margin turn into a suggested price, next to the whole price table.
- **Orders:** paste the customer's WhatsApp message to fill in name, phone, items, total and date, then track the order from chat to delivery. Delivered orders can be closed one by one or all at once, and stay in a list by month. Customer data never leaves the device.
- **Publishing:** the panel lists what changed and publishes with one tap. In this demo it applies to the current browser only.

## Data

`catalogo/produtos.json` is the catalog. Changes, photos and orders made in the panel stay in the browser (IndexedDB), so anyone can try it without affecting the site. A real backend would replace `publicar` and `lerPublicado` in `js/dados.js`.

## Running

Plain HTML, CSS and JavaScript modules, with no build step. Three.js is the only library, bundled in `vendor/` and loaded only when the 3D section is near.

```bash
npx serve .
npm test
```
