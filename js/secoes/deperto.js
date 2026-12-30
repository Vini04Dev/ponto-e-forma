// Duas fileiras de detalhes que deslizam em sentidos opostos com a rolagem.
import { $, html } from '../util.js';
import { pronto } from '../loja.js';
import { acompanhar } from '../rolar.js';

pronto.then(({ produtos }) => {
    // A capa já aparece no catálogo; aqui entram as outras fotos, alternando as peças.
    const fotos = [1, 2, 3].flatMap((i) => produtos.filter((p) => p.vistas[i]).map((p) => [p, p.vistas[i]]));
    if (fotos.length < 6) return $('#deperto').remove();
    const meio = Math.ceil(fotos.length / 2);
    $('#trilhos').innerHTML = html`${[fotos.slice(0, meio), fotos.slice(meio)].map(
        (l) => html`<ul>${l.map(([p, v]) => html`<li><a href="#peca/${p.id}"><img src="${v}" width="480" height="480" alt="${p.nome}" loading="lazy" decoding="async"><span>${p.nome}</span></a></li>`)}</ul>`,
    )}`;
    acompanhar($('#deperto'), (p) => $('#trilhos').style.setProperty('--p', p.toFixed(4)));
});
