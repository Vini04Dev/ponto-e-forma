// Busca do painel: telas, peças e encomendas num campo só, com Ctrl K.
import { $, $$, html, prepararDialogo, simples } from '../util.js';
import { lerCaderno } from '../dados.js';
import { ETAPAS } from '../encomendas.js';
import { achar, estado } from './estado.js';
import { mostrarFotos } from './comum.js';
import { abrirEditor } from './editor.js';

const TELAS = [
    ['inicio', 'Início'],
    ['pecas', 'Peças'],
    ['precos', 'Preços e custo'],
    ['encomendas', 'Encomendas'],
    ['encomendas/finalizadas', 'Encomendas finalizadas'],
    ['relatorios', 'Relatórios, vendas e estoque'],
    ['divulgar', 'Divulgar no Instagram'],
    ['loja', 'Contatos e categorias'],
    ['publicar', 'Publicar'],
];
const ACOES = [
    ['pecas/nova', 'Nova peça'],
    ['encomendas/nova', 'Nova encomenda'],
    ['loja/nova', 'Nova categoria'],
];
const d = $('#procurar');
prepararDialogo(d);

export async function buscar() {
    if (!estado.dados || $('dialog[open]')) return;
    const encomendas = await lerCaderno('encomendas', []);
    d.innerHTML = html`<div class="folha"><label><span class="escondido">Buscar</span><input type="search" placeholder="Peça, cliente ou tela" autocomplete="off" autofocus></label><ul></ul></div>`;
    const ul = $('ul', d);
    let marcado = 0;
    const marcar = (n) => {
        const l = $$('button', ul);
        if (!l.length) return;
        marcado = (n + l.length) % l.length;
        for (const [i, b] of l.entries()) b.toggleAttribute('data-marcado', i === marcado);
        l[marcado].scrollIntoView({ block: 'nearest' });
    };
    const listar = () => {
        const t = simples($('input', d).value.trim());
        const bate = (...v) => simples(v.join(' ')).includes(t);
        ul.innerHTML = html`
            ${TELAS.filter(([, n]) => bate(n)).map(([k, n]) => html`<li><button type="button" data-tela="${k}"><strong>${n}</strong><small>Tela</small></button></li>`)}
            ${ACOES.filter(([, n]) => bate(n)).map(([k, n]) => html`<li><button type="button" data-tela="${k}"><strong>${n}</strong><small>Criar</small></button></li>`)}
            ${t && estado.dados.produtos.filter((p) => bate(p.nome, p.categoria)).slice(0, 8).map((p) => html`<li><button type="button" data-peca="${p.id}"><img data-ref="${p.fotos[0] ?? 'img/sem-foto.svg'}" width="44" height="44" alt=""><strong>${p.nome}</strong><small>Peça</small></button></li>`)}
            ${t && encomendas.filter((e) => bate(e.cliente, e.pedido)).slice(0, 5).map((e) => html`<li><button type="button" data-tela="encomendas/${e.id}"><strong>${e.cliente || e.pedido.split('\n')[0]}</strong><small>${ETAPAS[e.etapa]}</small></button></li>`)}`;
        if (!ul.querySelector('button')) ul.innerHTML = html`<li class="nota">Nada com esse nome.</li>`;
        mostrarFotos(ul);
        marcar(0);
    };
    d.oninput = listar;
    d.onkeydown = (e) => {
        const passo = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (passo) {
            e.preventDefault();
            marcar(marcado + passo);
        }
        if (e.key === 'Enter' && e.target.matches('input')) {
            e.preventDefault();
            $$('button', ul)[marcado]?.click();
        }
    };
    d.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        d.close();
        if (b.dataset.tela) location.hash = b.dataset.tela;
        if (b.dataset.peca) abrirEditor(achar(b.dataset.peca));
    };
    d.showModal();
    listar();
}
addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
    e.preventDefault();
    buscar();
});
