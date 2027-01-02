// Casca do painel: menu lateral, troca de telas e início.
import { $, $$, html, plural } from './util.js';
import { lerCaderno, lerPublicado, lerRascunho } from './dados.js';
import { aoMudar, copia, estado, mesma, mudancas } from './painel/estado.js';
import { buscar } from './painel/buscar.js';
import * as inicio from './painel/telas/inicio.js';
import * as pecas from './painel/telas/pecas.js';
import * as precos from './painel/telas/precos.js';
import * as encomendas from './painel/telas/encomendas.js';
import * as relatorios from './painel/telas/relatorios.js';
import * as divulgar from './painel/telas/divulgar.js';
import * as loja from './painel/telas/loja.js';
import * as publicar from './painel/telas/publicar.js';

const TELAS = { inicio, pecas, precos, encomendas, relatorios, divulgar, loja, publicar };
const main = $('#tela');

/** O endereço diz a tela e, às vezes, um detalhe: #pecas/medidas, #pecas/ficha/id-da-peca, #precos/id-da-peca. */
const onde = () => {
    const [nome, ...resto] = decodeURIComponent(location.hash.slice(1)).split('/');
    return TELAS[nome] ? [nome, resto.join('/') || undefined] : ['inicio'];
};

let vez = 0;
async function desenhar(trocou = false) {
    const minha = ++vez;
    const [nome, detalhe] = onde();
    // Cada desenho ganha uma raiz nova: os ouvintes da tela anterior vão embora com ela.
    const raiz = document.createElement('div');
    raiz.className = `tela ${nome}`;
    await TELAS[nome].abrir(raiz, trocou || ['divulgar', 'precos'].includes(nome) ? detalhe : undefined);
    if (minha !== vez) return;
    main.replaceChildren(raiz);
    // No celular a fileira de etapas rola para o lado: a escolhida fica à vista.
    const aba = $('.etapas-abas [aria-pressed=true]', raiz);
    if (aba) aba.parentElement.scrollLeft = aba.offsetLeft - (aba.parentElement.clientWidth - aba.offsetWidth) / 2;
    for (const a of $$('.lateral nav a, .doca a')) a.hash === `#${nome}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    contar();
}

/** Números do menu e o cartão de publicação. */
async function contar() {
    const n = mudancas().length;
    const abertas = (await lerCaderno('encomendas', [])).filter((e) => e.etapa < 3).length;
    for (const [k, v] of Object.entries({ pecas: estado.dados.produtos.length, encomendas: abertas, mudancas: n }))
        for (const b of $$(`[data-conta=${k}]`)) {
            b.hidden = !v;
            b.textContent = v;
        }
    $('#situacao').innerHTML = html`<p>${n ? plural(n, 'mudança pronta', 'mudanças prontas') : 'Tudo publicado'}</p>${n > 0 && html`<a class="botao" href="#publicar">Publicar</a>`}<a class="link" href="index.html">Ver a loja</a>`;
}
aoMudar(contar);
addEventListener('redesenhar', () => desenhar());

/* Menu lateral: fixo no computador, gaveta no celular */

const lateral = $('#lateral');
const estreito = matchMedia('(max-width: 1000px)');
function gaveta(aberta) {
    lateral.classList.toggle('aberta', aberta);
    lateral.inert = estreito.matches && !aberta;
    $('#veu').hidden = !aberta;
    $('#abrir-lateral').setAttribute('aria-expanded', aberta);
    // O foco só entra depois que a gaveta deixa de estar invisível.
    if (aberta) setTimeout(() => $('a', lateral).focus({ preventScroll: true }), 60);
}
estreito.addEventListener('change', () => gaveta(false));
$('#abrir-lateral').addEventListener('click', () => gaveta(true));
$('#veu').addEventListener('click', () => {
    gaveta(false);
    $('#abrir-lateral').focus();
});
addEventListener('keydown', (e) => e.key === 'Escape' && lateral.classList.contains('aberta') && gaveta(false));
lateral.addEventListener('click', (e) => {
    if (e.target.closest('a, [data-buscar]')) gaveta(false);
    if (e.target.closest('[data-buscar]')) buscar();
});
gaveta(false);

addEventListener('hashchange', async () => {
    if (!estado.dados || location.hash === '#tela') return;
    await desenhar(true);
    scrollTo({ top: 0, behavior: 'instant' });
});

async function comecar() {
    const [noAr, rascunho] = await Promise.all([lerPublicado(), lerRascunho()]);
    estado.base = rascunho?.base ?? noAr;
    estado.dados = rascunho?.dados ?? copia(noAr);
    // Se o site mudou por fora e aqui não há nada diferente, vale o do site.
    if (rascunho && estado.base.versao !== noAr.versao && mesma(estado.base, estado.dados)) [estado.base, estado.dados] = [noAr, copia(noAr)];
    await desenhar(true);
}
comecar().catch(() => {
    main.innerHTML = html`<div class="tela"><h1>O catálogo não abriu</h1><p>Confira a internet e tente de novo.</p><p class="acoes"><button class="botao" type="button" id="de-novo">Tentar de novo</button></p></div>`;
    $('#de-novo').addEventListener('click', () => location.reload());
});
