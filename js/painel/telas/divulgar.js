// Divulgar: a arte e a legenda de uma peça, prontas para o Instagram.
import { $, avisar, html } from '../../util.js';
import { enderecoDaFoto } from '../../dados.js';
import { FORMATOS, montarArte, paraArquivo, TEMAS } from '../../arte.js';
import { escreverLegenda } from '../../legenda.js';
import { achar, estado } from '../estado.js';
import { entregar, mostrarFotos } from '../comum.js';
import { abrirEditor } from '../editor.js';

const op = { formato: 'post', tema: 0, preco: true, frase: '', foto: 0 };
let id = '';

export async function abrir(raiz, pedida) {
    const { produtos } = estado.dados;
    if (!produtos.length) return void (raiz.innerHTML = html`<h1>Divulgar</h1><p>Cadastre uma peça para montar a arte dela.</p><p class="acoes"><a class="botao" href="#pecas/nova">Nova peça</a></p>`);
    const p = achar(pedida ?? id) ?? produtos[0];
    if (p.id !== id) op.foto = 0;
    id = p.id;
    const opcoes = (nome, lista, atual) => html`<div class="escolha">${lista.map(([v, r]) => html`<label><input type="radio" name="${nome}" value="${v}" ${v === atual && 'checked'}><span>${r}</span></label>`)}</div>`;
    raiz.innerHTML = html`
        <h1>Divulgar</h1>
        <div class="estudio">
            <figure class="arte" aria-label="Prévia da arte"></figure>
            <form class="campos">
                <label class="campo">Peça<select name="peca">${produtos.map((x) => html`<option value="${x.id}" ${x === p && 'selected'}>${x.nome}</option>`)}</select></label>
                <button class="link" type="button" id="mudar">Mudar a peça</button>
                ${p.fotos.length > 1 && html`<fieldset><legend>Foto</legend><div class="tiras">${p.fotos.map((f, i) => html`<label><input type="radio" name="foto" value="${i}" ${i === op.foto && 'checked'} aria-label="Foto ${i + 1}"><img data-ref="${f}" width="64" height="64" alt=""></label>`)}</div></fieldset>`}
                <fieldset><legend>Formato</legend>${opcoes('formato', Object.entries(FORMATOS).map(([k, f]) => [k, f.nome]), op.formato)}</fieldset>
                <fieldset><legend>Fundo</legend>${opcoes('tema', TEMAS.map((t, i) => [i, t.nome]), op.tema)}</fieldset>
                <label class="campo">Frase acima do nome<input name="frase" value="${op.frase}" maxlength="36" placeholder="Novidade no ateliê" autocomplete="off"></label>
                ${p.preco ? html`<label class="chave"><input type="checkbox" name="preco" ${op.preco && 'checked'}><span>Mostrar o preço</span></label>` : html`<p class="nota">Esta peça está sem preço. <a href="#precos/${p.id}">Pôr preço</a></p>`}
                <p class="acoes"><button class="botao" type="button" id="levar">${matchMedia('(pointer: coarse)').matches ? 'Compartilhar a arte' : 'Baixar a arte'}</button></p>
                <label class="campo">Legenda<textarea id="texto" rows="9">${escreverLegenda(p)}</textarea></label>
                <p class="acoes"><button class="botao claro" type="button" id="copiar">Copiar legenda</button></p>
            </form>
        </div>`;
    let arte;
    let vez = 0;
    async function pintar() {
        const minha = ++vez;
        try {
            const c = await montarArte(p, await enderecoDaFoto(p.fotos[op.foto] ?? 'img/sem-foto.svg'), op);
            if (minha !== vez) return; // outra escolha chegou antes desta terminar
            arte = c;
            $('.arte', raiz).replaceChildren(c);
        } catch {
            avisar('Não deu para montar a arte com esta foto.', true);
        }
    }
    $('form', raiz).addEventListener('submit', (e) => e.preventDefault());
    $('form', raiz).addEventListener('input', (e) => {
        const c = e.target;
        if (c.name === 'peca') return void (location.hash = `divulgar/${c.value}`);
        if (!(c.name in op)) return;
        op[c.name] = c.type === 'checkbox' ? c.checked : ['tema', 'foto'].includes(c.name) ? Number(c.value) : c.value;
        pintar();
    });
    $('#mudar', raiz).addEventListener('click', () => abrirEditor(p));
    $('#levar', raiz).addEventListener('click', async () => arte && entregar(await paraArquivo(arte, `${p.id}-${op.formato}.jpg`)));
    $('#copiar', raiz).addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText($('#texto', raiz).value);
            avisar('Legenda copiada.');
        } catch {
            $('#texto', raiz).select();
            avisar('O navegador não deixou copiar. O texto está selecionado.', true);
        }
    });
    await Promise.all([mostrarFotos(raiz), pintar()]);
}
