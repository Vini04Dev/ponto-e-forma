// Publicar: a lista do que mudou e um botão.
import { avisar, html, plural } from '../../util.js';
import { publicar, voltarAoOriginal } from '../../dados.js';
import { copia, estado, mudancas, redesenhar, salvar } from '../estado.js';
import { perguntar } from '../comum.js';

let acabou = false;

export function abrir(raiz) {
    const frases = mudancas();
    raiz.innerHTML = frases.length
        ? html`<h1>${plural(frases.length, 'mudança pronta', 'mudanças prontas')}</h1>
            <ul class="frases">${frases.map(([f, para]) => html`<li>${para ? html`<a href="#${para}">${f}</a>` : f}</li>`)}</ul>
            <p class="acoes"><button class="botao" type="button" id="publicar">Publicar</button><a class="botao claro" href="index.html">Ver antes</a><button class="link" type="button" id="descartar">Descartar</button></p>`
        : html`<h1>${acabou ? 'Publicado' : 'Tudo publicado'}</h1>
            <p>${acabou ? 'A loja já está com as mudanças.' : 'Mude uma peça e ela aparece aqui.'}</p>
            <p class="acoes"><a class="botao" href="index.html">Ver a loja</a><a class="botao claro" href="#pecas">Ir para as peças</a></p>`;
    raiz.insertAdjacentHTML('beforeend', html`<p class="nota demo">Demonstração: o que você publica aparece só neste aparelho. <button class="link" type="button" id="original">Voltar ao catálogo original</button></p>`);
    acabou = false;
    raiz.addEventListener('click', async (e) => {
        const { id } = e.target;
        if (id === 'publicar') {
            e.target.disabled = true;
            try {
                estado.base = await publicar(estado.dados);
                estado.dados = copia(estado.base);
                acabou = true;
            } catch {
                avisar('Este navegador não deixou guardar. Saia do modo anônimo ou libere espaço.', true);
            }
            redesenhar();
        }
        if (id === 'descartar' && (await perguntar('Descartar as mudanças?', 'O painel volta a mostrar o que está na loja.', 'Descartar', true))) {
            estado.dados = copia(estado.base);
            await salvar();
            redesenhar();
        }
        if (id === 'original' && (await perguntar('Voltar ao catálogo original?', 'As peças e as fotos mudadas neste aparelho se perdem.', 'Voltar', true))) {
            await voltarAoOriginal();
            location.reload();
        }
    });
}
