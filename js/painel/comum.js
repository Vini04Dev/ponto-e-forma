// Peças de tela que mais de uma parte do painel usa.
import { $, $$, avisar, html, prepararDialogo } from '../util.js';
import { enderecoDaFoto } from '../dados.js';

/** Pergunta de sim ou não. Devolve true só se a pessoa confirmar. */
export function perguntar(titulo, texto, sim, perigo = false) {
    const d = $('#pergunta');
    d.innerHTML = html`<form class="folha" method="dialog"><h2 id="titulo-pergunta">${titulo}</h2><p>${texto}</p><p class="acoes"><button class="botao ${perigo && 'perigo'}" value="sim">${sim}</button><button class="botao claro" value="nao" autofocus>Cancelar</button></p></form>`;
    d.returnValue = '';
    d.showModal();
    return new Promise((ok) => d.addEventListener('close', () => ok(d.returnValue === 'sim'), { once: true }));
}

/** Pergunta um texto curto. Devolve o que foi escrito, ou vazio se a pessoa desistir. `problema` diz o que está errado. */
export function perguntarTexto(titulo, rotulo, botao, { maximo, exemplo, problema }) {
    const d = $('#pergunta');
    d.innerHTML = html`<form class="folha" novalidate><h2 id="titulo-pergunta">${titulo}</h2><label class="campo">${rotulo}<input name="texto" maxlength="${maximo}" placeholder="Ex: ${exemplo}" autocomplete="off" autofocus></label><p class="acoes"><button class="botao">${botao}</button><button class="botao claro" type="button" data-fechar>Cancelar</button></p></form>`;
    let resposta = '';
    $('form', d).addEventListener('submit', (e) => {
        e.preventDefault();
        const campo = e.target.elements.texto;
        const erro = problema(campo.value.trim());
        if (erro) {
            avisar(erro, true);
            return campo.focus();
        }
        resposta = campo.value.trim();
        d.close();
    });
    d.showModal();
    return new Promise((ok) => d.addEventListener('close', () => ok(resposta), { once: true }));
}

/** Tela ou parte sem nada ainda: o que é, o que fazer e o botão. */
export const vazio = (titulo, texto, botao) => html`<div class="sem-nada"><p><strong>${titulo}</strong>${texto}</p>${botao}</div>`;

/** Preenche as fotos que moram neste aparelho depois de desenhar. */
export const mostrarFotos = (raiz) => Promise.all($$('[data-ref]', raiz).map(async (i) => (i.src = await enderecoDaFoto(i.dataset.ref))));

/** No celular abre o menu de compartilhar; no computador baixa. */
export async function entregar(arquivo) {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] })) {
        try {
            return await navigator.share({ files: [arquivo] });
        } catch (falha) {
            if (falha.name === 'AbortError') return;
        }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(arquivo);
    a.download = arquivo.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

prepararDialogo($('#pergunta'));
