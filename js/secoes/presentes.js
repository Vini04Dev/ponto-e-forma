// Quem vai ganhar o presente escolhe as peças: as fotos se abrem em leque.
import { $, $$, html, precoDe, simples } from '../util.js';
import { pronto } from '../loja.js';

const GOSTOS = [
    ['quem lê', (p) => /leitura|marcador|livro/.test(p.busca)],
    ['quem joga', (p) => /controle|ps5|xbox|videogame/.test(p.busca)],
    ['quem cozinha', (p) => p.categoria === 'Cozinha'],
    ['quem é criança', (p) => /criancas|colorir/.test(p.busca)],
    ['quem ama Natal', (p) => p.categoria === 'Natal'],
    ['alguém pelo nome', (p) => p.personaliza],
];
const LIMITE = 5;

pronto.then(({ produtos }) => {
    const todas = produtos.map((p) => ({ ...p, busca: simples(`${p.nome} ${p.categoria}`) }));
    const gostos = GOSTOS.map(([nome, teste]) => ({ nome, pecas: todas.filter(teste) })).filter((g) => g.pecas.length);
    if (!gostos.length) return $('#presentes').remove();

    function abrir(n) {
        const { pecas } = gostos[n];
        // Uma foto de cada peça e depois as seguintes, até encher o leque.
        const fotos = [0, 1, 2, 3].flatMap((i) => pecas.filter((p) => p.vistas[i]).map((p) => [p, p.vistas[i]])).slice(0, LIMITE);
        const meio = (fotos.length - 1) / 2;
        $('#leque').innerHTML = html`${fotos.map(([p, v], i) => html`<a href="#peca/${p.id}" tabindex="-1" aria-hidden="true" style="--i:${i - meio};--d:${Math.abs(i - meio)};--o:${i}"><img src="${v}" width="480" height="480" alt=""></a>`)}`;
        $('#sugestoes').innerHTML = html`${pecas.map((p) => html`<li><a href="#peca/${p.id}">${p.nome}</a> <span>${precoDe(p)}</span></li>`)}`;
        for (const [i, b] of $$('#quem button').entries()) b.setAttribute('aria-pressed', i === n);
    }
    $('#quem').innerHTML = html`${gostos.map((g, i) => html`<button type="button" data-n="${i}">${g.nome}</button>`)}`;
    $('#quem').addEventListener('click', (e) => e.target.dataset.n && abrir(Number(e.target.dataset.n)));
    abrir(0);
});
