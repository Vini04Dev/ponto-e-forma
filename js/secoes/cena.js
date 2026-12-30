// O presépio na rolagem: a luz nasce na vela e abre a sala em volta.
import { $, $$ } from '../util.js';
import { pronto } from '../loja.js';
import { acompanhar } from '../rolar.js';

const cena = $('#destaque');
acompanhar(
    cena,
    (p) => {
        cena.style.setProperty('--p', p.toFixed(4));
        cena.style.setProperty('--luz', Math.max(0, Math.min(1, (p - 0.52) / 0.34)).toFixed(4));
        cena.dataset.fase = p < 0.27 ? 0 : p < 0.58 ? 1 : 2;
    },
    $('.preso', cena),
);
// Se o kit sair do catálogo, a cena sai junto.
pronto.then(({ produtos }) => {
    const id = $('a', cena).hash.slice(6);
    cena.hidden = !produtos.some((p) => p.id === id);
    for (const a of $$('[href="#destaque"]')) a.hidden = cena.hidden;
});
