// Relatórios: quanto vendeu, quanto falta receber, o que mais sai e o que há em estoque.
import { $, avisar, html, plural, real } from '../../util.js';
import { gravarCaderno, lerCaderno } from '../../dados.js';
import { ENTREGUE, ETAPAS } from '../../encomendas.js';
import { exemplo, PERIODOS, relatorio } from '../../relatorios.js';
import { achar, estado } from '../estado.js';
import { mostrarFotos } from '../comum.js';
import { abrirEditor } from '../editor.js';

let periodo = 'mes';
let comExemplo = false;

const nomeDoMes = (m, tamanho = 'short') => new Date(`${m}-02T12:00`).toLocaleDateString('pt-BR', { month: tamanho }).replace('.', '');
/** Valor curto para caber em cima da barra: R$ 1.250. */
const curto = (centavos) => `R$ ${Math.round(centavos / 100).toLocaleString('pt-BR')}`;

const numero = (nome, valor, nota) => html`<div><dt>${nome}</dt><dd>${valor}</dd><p>${nota}</p></div>`;
const barras = (lista, nome) => {
    const maior = Math.max(...lista.map((l) => l.n));
    return html`<ol class="barras">${lista.map((l) => html`<li><span>${nome(l.quem)}</span><b>${l.n}</b><i style="--v:${l.n / maior}"></i></li>`)}</ol>`;
};

export async function abrir(raiz) {
    const encomendas = await lerCaderno('encomendas', []);
    const estoque = await lerCaderno('estoque', {});

    function desenhar() {
        const { produtos } = estado.dados;
        const fonte = comExemplo ? exemplo(produtos) : { encomendas, estoque };
        const r = relatorio({ ...fonte, produtos, meses: PERIODOS.find(([k]) => k === periodo)[2] });
        const topo = Math.max(...r.porMes.map((m) => m.valor), 1);
        const semVendas = !comExemplo && !encomendas.some((e) => e.etapa >= ENTREGUE);
        const mostrar = !semVendas || r.receber.length > 0;
        raiz.innerHTML = html`
            <div class="cabeca"><h1>Relatórios</h1>${mostrar && html`<div class="periodos" role="group" aria-label="Período">${PERIODOS.map(([k, n]) => html`<button type="button" data-periodo="${k}" aria-pressed="${k === periodo}">${n}</button>`)}</div>`}</div>
            ${(semVendas || comExemplo) && html`<div class="amostra"><p>${comExemplo ? html`<strong>Dados de exemplo.</strong> Nada disto foi gravado.` : html`<strong>Ainda não há vendas.</strong> Uma encomenda entra aqui quando passa para Entregue. <a href="#encomendas">Ver encomendas</a>`}</p><button class="botao claro" type="button" data-exemplo>${comExemplo ? 'Ver os meus dados' : 'Ver com um exemplo'}</button></div>`}
            ${mostrar && html`<dl class="numeros">
                ${numero('Vendido', real(r.vendido), r.quantas ? `${plural(r.quantas, 'encomenda entregue', 'encomendas entregues')}, média de ${real(r.media)}` : 'Nenhuma entrega no período')}
                ${numero('A receber', real(r.aReceber), r.receber.length ? `${plural(r.receber.length, 'encomenda', 'encomendas')} sem pagamento` : r.conversando ? `Mais ${real(r.conversando)} em conversa` : 'Tudo em dia')}
                ${numero('Em estoque', real(r.valorEstoque), r.unidades ? `${plural(r.unidades, 'peça pronta', 'peças prontas')}${r.semPreco ? `, ${plural(r.semPreco, 'modelo', 'modelos')} sem preço` : ''}` : 'Conte as peças prontas abaixo')}
            </dl>
            <div class="paineis">
                <section class="meses" aria-labelledby="titulo-meses"><h2 id="titulo-meses">Vendas por mês</h2>
                    <ol>${r.porMes.map((m, i) => html`<li class="${i === 5 && 'atual'}" title="${nomeDoMes(m.mes, 'long')}: ${real(m.valor)}"><b>${m.valor > 0 && curto(m.valor)}</b><i style="--v:${m.valor / topo}"></i><span>${nomeDoMes(m.mes)}</span></li>`)}</ol>
                </section>
                <section aria-labelledby="titulo-categorias"><h2 id="titulo-categorias">Categorias que mais saem</h2>${r.categorias.length ? barras(r.categorias, (c) => (estado.dados.categorias.includes(c) ? html`<a class="abre" href="#pecas/categoria/${encodeURIComponent(c)}">${c}</a>` : c)) : html`<p class="nota">Aparece com a primeira venda do período.</p>`}</section>
                <section aria-labelledby="titulo-saem"><h2 id="titulo-saem">Peças que mais saem</h2>${r.pecas.length ? html`<ol class="lideres">${r.pecas.map(({ quem, n }) => { const p = achar(quem); return html`<li><img data-ref="${p.fotos[0] ?? 'img/sem-foto.svg'}" width="56" height="56" alt=""><strong><button class="abre" type="button" data-peca="${p.id}">${p.nome}</button></strong><b>${n}</b></li>`; })}</ol>` : html`<p class="nota">Aparece com a primeira venda do período.</p>`}</section>
                <section aria-labelledby="titulo-receber"><h2 id="titulo-receber">Para receber</h2>${r.receber.length ? html`<ul class="receber">${r.receber.map((e) => html`<li><div><strong>${comExemplo ? e.cliente : html`<a class="abre" href="#encomendas/${e.id}">${e.cliente || 'Sem nome'}</a>`}</strong><small>${ETAPAS[e.etapa]}</small></div><b>${real(e.valor)}</b>${!comExemplo && html`<button class="botao claro" type="button" data-recebi="${e.id}">Recebi</button>`}</li>`)}</ul>` : html`<p class="nota">Nenhum pagamento pendente.</p>`}</section>
            </div>`}
            <section class="estoque" aria-labelledby="titulo-estoque"><h2 id="titulo-estoque">Estoque</h2><p>${!mostrar && r.unidades ? `${plural(r.unidades, 'peça pronta', 'peças prontas')}, ${real(r.valorEstoque)}.` : 'Quantas peças prontas você tem agora.'}</p>
                <ul>${produtos.map((p) => { const n = fonte.estoque[p.id] ?? 0; return html`<li><img data-ref="${p.fotos[0] ?? 'img/sem-foto.svg'}" width="56" height="56" alt=""><div><strong><button class="abre" type="button" data-peca="${p.id}">${p.nome}</button></strong><small>${p.preco ? (n ? `${real(n * p.preco)} em peças` : `${real(p.preco)} cada`) : html`<a href="#precos/${p.id}">Pôr preço</a>`}</small></div><span class="contador"><button type="button" data-tira="${p.id}" aria-label="Tirar uma de ${p.nome}" ${(comExemplo || !n) && 'disabled'}>−</button><b>${n}</b><button type="button" data-poe="${p.id}" aria-label="Pôr mais uma de ${p.nome}" ${comExemplo && 'disabled'}>+</button></span></li>`; })}</ul>
            </section>`;
        return mostrarFotos(raiz);
    }
    const gravar = (nome, valor) => gravarCaderno(nome, valor).catch(() => avisar('Este navegador não deixou guardar.', true));

    raiz.addEventListener('click', async (ev) => {
        const b = ev.target.closest('button');
        if (!b) return;
        const { periodo: novo, recebi, tira, poe, peca } = b.dataset;
        if (peca) return abrirEditor(achar(peca));
        if (novo) periodo = novo;
        if ('exemplo' in b.dataset) comExemplo = !comExemplo;
        if (recebi) {
            encomendas.find((e) => e.id === recebi).pago = true;
            await gravar('encomendas', encomendas);
            avisar('Pagamento anotado.');
        }
        if (tira || poe) {
            estoque[tira || poe] = Math.max(0, (estoque[tira || poe] ?? 0) + (poe ? 1 : -1));
            await gravar('estoque', estoque);
        }
        await desenhar();
        // O foco volta para o mesmo botão depois de redesenhar.
        const chave = novo ? `[data-periodo="${novo}"]` : tira ? `[data-tira="${tira}"]:enabled, [data-poe="${tira}"]` : poe ? `[data-poe="${poe}"]` : 'exemplo' in b.dataset ? '[data-exemplo]' : '';
        if (chave) $(chave, raiz)?.focus({ preventScroll: true });
    });
    return desenhar();
}
