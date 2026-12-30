// Início: o que falta fazer no ateliê, em ordem.
import { html, plural } from '../../util.js';
import { lerCaderno } from '../../dados.js';
import { diasAte, dizerPrazo } from '../../encomendas.js';
import { achar, estado, mudancas } from '../estado.js';
import { abrirEditor, pegar } from '../editor.js';

const CAMPOS = [(p) => p.fotos.length > 0, (p) => p.fotos.length > 1, (p) => p.preco, (p) => p.descricao, (p) => p.medidas, (p) => p.material];
/** De 0 a 1, quanto da ficha da peça está preenchido. */
const completa = (p) => CAMPOS.filter((c) => c(p)).length / CAMPOS.length;

export async function abrir(raiz) {
    const { produtos } = estado.dados;
    const abertas = (await lerCaderno('encomendas', [])).filter((e) => e.etapa < 3);
    const perto = abertas.filter((e) => e.prazo).sort((a, b) => a.prazo.localeCompare(b.prazo));
    const urgentes = perto.filter((e) => diasAte(e.prazo) <= 2).length;
    const conta = (f) => produtos.filter(f).length;
    const tarefas = [
        [urgentes, 'encomenda com prazo chegando', 'encomendas com prazo chegando', 'encomendas'],
        [mudancas().length, 'mudança esperando publicação', 'mudanças esperando publicação', 'publicar'],
        [conta((p) => !p.visivel), 'peça escondida do site', 'peças escondidas do site', 'pecas/fora'],
        [conta((p) => !p.preco), 'peça sem preço', 'peças sem preço', 'precos'],
        [conta((p) => !p.medidas), 'peça sem medidas', 'peças sem medidas', 'pecas/medidas'],
        [conta((p) => p.fotos.length < 2), 'peça com uma foto só', 'peças com uma foto só', 'pecas/fotos'],
    ].filter(([n]) => n);
    const total = produtos.length ? Math.round((produtos.reduce((s, p) => s + completa(p), 0) / produtos.length) * 100) : 0;
    raiz.innerHTML = html`
        <section class="nova">
            <div><h1>Tire uma foto para cadastrar uma peça</h1><p>A foto é enquadrada e clareada aqui mesmo. Depois é só dar o nome.</p></div>
            <p class="acoes"><button class="botao" type="button" data-nova="camera">Tirar foto</button><button class="botao claro" type="button" data-nova="galeria">Escolher da galeria</button></p>
        </section>
        <div class="mesa">
            <section aria-labelledby="titulo-tarefas"><h2 id="titulo-tarefas">Para fazer</h2>
                ${tarefas.length ? html`<ul class="tarefas">${tarefas.map(([n, um, varios, para]) => html`<li><a href="#${para}"><b>${n}</b><span>${n === 1 ? um : varios}</span></a></li>`)}</ul>` : html`<p>Tudo em dia por aqui.</p>`}
            </section>
            <section class="pilha" aria-labelledby="titulo-pilha"><h2 id="titulo-pilha">Fichas ${total}% completas</h2>
                <p>Cada camada é uma peça. Toque numa camada curta para completar.</p>
                <ul>${produtos.map((p) => html`<li><button type="button" data-peca="${p.id}" style="--c:${completa(p)}" aria-label="${p.nome}, ${Math.round(completa(p) * 100)}% completa"><span>${p.nome}</span></button></li>`)}</ul>
            </section>
        </div>
        <section aria-labelledby="titulo-entregas"><div class="cabeca"><h2 id="titulo-entregas">Próximas entregas</h2><a class="link" href="#encomendas">Ver encomendas</a></div>
            ${perto.length ? html`<ul class="entregas">${perto.slice(0, 4).map((e) => html`<li><strong>${e.cliente || 'Sem nome'}</strong><span>${e.pedido.split('\n')[0]}</span><em class="${diasAte(e.prazo) < 0 && 'atrasada'}">${dizerPrazo(e.prazo)}</em></li>`)}</ul>` : html`<p class="nota">${abertas.length ? `${plural(abertas.length, 'encomenda aberta', 'encomendas abertas')}, nenhuma com prazo marcado.` : 'Nenhuma encomenda anotada. Cole a mensagem do WhatsApp em Encomendas e ela aparece aqui.'}</p>`}
        </section>`;
    raiz.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (b?.dataset.nova) pegar(b.dataset.nova, 'nova');
        if (b?.dataset.peca) abrirEditor(achar(b.dataset.peca));
    });
}
