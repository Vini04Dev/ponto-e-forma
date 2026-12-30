// Peças de tela que mais de uma parte do painel usa.
import { $, $$, html, prepararDialogo } from '../util.js';
import { enderecoDaFoto } from '../dados.js';

/** Pergunta de sim ou não. Devolve true só se a pessoa confirmar. */
export function perguntar(titulo, texto, sim, perigo = false) {
    const d = $('#pergunta');
    d.innerHTML = html`<form class="folha" method="dialog"><h2 id="titulo-pergunta">${titulo}</h2><p>${texto}</p><p class="acoes"><button class="botao ${perigo && 'perigo'}" value="sim">${sim}</button><button class="botao claro" value="nao" autofocus>Cancelar</button></p></form>`;
    d.returnValue = '';
    d.showModal();
    return new Promise((ok) => d.addEventListener('close', () => ok(d.returnValue === 'sim'), { once: true }));
}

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
