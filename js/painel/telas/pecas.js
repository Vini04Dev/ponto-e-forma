// Peças: busca, filtros, ordem e mudanças em várias de uma vez.
import { $, $$, avisar, guardado, html, plural, precoDe, simples } from '../../util.js';
import { guardarFoto } from '../../dados.js';
import { abrirImagem, prepararFoto } from '../../foto.js';
import { achar, estado, redesenhar, salvar, soATela } from '../estado.js';
import { criarCategoria, OUTRA } from '../categorias.js';
import { mostrarFotos, perguntar } from '../comum.js';
import { abrirEditor, criarId, pecaNova } from '../editor.js';

const FALTAS = {
    fora: ['fora do site', (p) => !p.visivel],
    preco: ['sem preço', (p) => !p.preco],
    medidas: ['sem medidas', (p) => !p.medidas],
    fotos: ['com uma foto só', (p) => p.fotos.length < 2],
};
let busca = '';
let falta = '';
let categoria = '';
let modo = guardado.ler('painel-modo', 'lista');
const marcadas = new Set();
/** O que se está fazendo com a lista: nada, "marcar" várias ou "ordem". */
let fazendo = '';

/** `pedida` vem do endereço: uma falta, "categoria/Natal", "ficha/id-da-peca" ou "nova". */
export function abrir(raiz, pedida) {
    const [acao, alvo] = [pedida?.split('/')[0], pedida?.split('/').slice(1).join('/')];
    const ficha = acao === 'nova' || acao === 'ficha';
    if (pedida !== undefined && !ficha) [busca, falta, categoria] = ['', FALTAS[acao] ? acao : '', acao === 'categoria' ? alvo : ''];
    for (const id of marcadas) if (!achar(id)) marcadas.delete(id);
    const { categorias } = estado.dados;
    if (!categorias.includes(categoria)) categoria = '';
    raiz.innerHTML = html`
        <div class="cabeca"><h1>Peças</h1><p class="acoes"><button class="botao claro" type="button" id="varias">Cadastrar várias fotos</button><button class="botao" type="button" id="nova">Nova peça</button></p></div>
        <div class="ferramentas">
            <label class="procura"><span class="escondido">Buscar peça</span><input id="busca" type="search" placeholder="Buscar" value="${busca}" autocomplete="off"></label>
            <label><span class="escondido">Categoria</span><select id="categoria"><option value="">Todas as categorias</option>${categorias.map((c) => html`<option ${c === categoria && 'selected'}>${c}</option>`)}</select></label>
            <div class="modos" role="group" aria-label="Como mostrar">${['lista', 'grade'].map((m) => html`<button type="button" data-modo="${m}" aria-pressed="${m === modo}">${m === 'lista' ? 'Lista' : 'Grade'}</button>`)}</div>
        </div>
        <div class="linha"><div class="faltas" role="group" aria-label="O que falta"></div><div class="arrumar" role="group" aria-label="Arrumar a lista"></div></div>
        <ul></ul>
        <div class="lote" role="group" aria-label="Mudar as peças marcadas" hidden></div>
        <input id="muitas" type="file" accept="image/*" multiple hidden>`;

    const vistas = () => {
        const alvo = simples(busca.trim());
        return estado.dados.produtos.filter((p) => simples(`${p.nome} ${p.categoria}`).includes(alvo) && (!categoria || p.categoria === categoria) && (!falta || FALTAS[falta][1](p)));
    };
    function lote() {
        const el = $('.lote', raiz);
        el.hidden = !marcadas.size;
        if (!marcadas.size) return;
        el.innerHTML = html`<b>${plural(marcadas.size, 'peça', 'peças')}</b><button type="button" data-lote="mostrar">Mostrar</button><button type="button" data-lote="esconder">Esconder</button><label><span class="escondido">Mudar categoria</span><select data-lote="categoria"><option value="">Categoria</option>${categorias.map((c) => html`<option>${c}</option>`)}<option value="${OUTRA}">+ Outra categoria</option></select></label><button type="button" data-lote="excluir">Excluir</button><button type="button" data-lote="soltar">Desmarcar</button>`;
    }
    function desenhar() {
        const { produtos } = estado.dados;
        const lista = vistas();
        const inteira = lista.length === produtos.length;
        if (!inteira && fazendo === 'ordem') fazendo = '';
        $('.faltas', raiz).innerHTML = html`${Object.entries(FALTAS).map(([k, [nome, teste]]) => {
            const n = produtos.filter(teste).length;
            return (n > 0 || falta === k) && html`<button type="button" data-falta="${k}" aria-pressed="${falta === k}">${n} ${nome}</button>`;
        })}`;
        $('.arrumar', raiz).innerHTML = html`${[['marcar', 'Selecionar'], ['ordem', 'Ordenar']].map(([k, nome]) => (!fazendo || fazendo === k) && produtos.length > 1 && html`<button class="link" type="button" data-fazer="${k}">${fazendo === k ? 'Concluir' : nome}</button>`)}`;
        const ul = $('ul', raiz);
        ul.className = modo === 'grade' ? 'pecas em-grade' : 'pecas';
        ul.innerHTML = lista.length
            ? html`${lista.map(
                  (p) => html`<li class="${!p.visivel && 'fora'}">
                    ${fazendo === 'marcar' && html`<label class="marcar"><input type="checkbox" data-marca="${p.id}" ${marcadas.has(p.id) && 'checked'} aria-label="Marcar ${p.nome}"></label>`}
                    <button class="abrir" type="button" data-editar="${p.id}"><img data-ref="${p.fotos[0] ?? 'img/sem-foto.svg'}" width="84" height="84" alt=""><span><strong>${p.nome}</strong><small>${p.categoria || 'Sem categoria'}</small><small>${precoDe(p)}</small></span></button>
                    <div class="lado">
                        <label class="chave"><input type="checkbox" data-visivel="${p.id}" ${p.visivel && 'checked'}><span>No site</span></label>
                        ${fazendo === 'ordem' && inteira && html`<span class="ordem"><button type="button" data-sobe="${p.id}" aria-label="Subir ${p.nome}" ${p === produtos[0] && 'disabled'}></button><button type="button" data-desce="${p.id}" aria-label="Descer ${p.nome}" ${p === produtos.at(-1) && 'disabled'}></button></span>`}
                    </div>
                </li>`,
              )}`
            : html`<li class="nada"><p>${produtos.length ? 'Nenhuma peça com esse filtro.' : 'Nenhuma peça ainda. Comece por uma foto.'}</p></li>`;
        lote();
        return mostrarFotos(ul);
    }

    async function mudarOrdem(id, passo, lado) {
        const l = estado.dados.produtos;
        const i = l.findIndex((p) => p.id === id);
        l.splice(i + passo, 0, l.splice(i, 1)[0]);
        await salvar();
        if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) await document.startViewTransition(desenhar).updateCallbackDone;
        else await desenhar();
        const de = $(`[data-${lado}="${id}"]`, raiz);
        (de.disabled ? $(`[data-${lado === 'sobe' ? 'desce' : 'sobe'}="${id}"]`, raiz) : de).focus();
    }
    async function mudarLote(acao, valor) {
        const alvo = estado.dados.produtos.filter((p) => marcadas.has(p.id));
        if (acao === 'excluir') {
            if (!(await perguntar(`Excluir ${plural(alvo.length, 'peça', 'peças')}?`, 'Elas saem do catálogo na próxima publicação. Para só esconder, use Esconder.', 'Excluir', true))) return;
            estado.dados.produtos = estado.dados.produtos.filter((p) => !marcadas.has(p.id));
        }
        for (const p of alvo) {
            if (acao === 'mostrar' || acao === 'esconder') p.visivel = acao === 'mostrar';
            if (acao === 'categoria') p.categoria = valor;
        }
        const semCategoria = acao === 'mostrar' && alvo.filter((p) => !p.categoria).length;
        marcadas.clear();
        if (acao !== 'soltar') {
            await salvar();
            avisar(semCategoria ? `${plural(semCategoria, 'peça foi ao site', 'peças foram ao site')} sem categoria. Complete a ficha.` : 'Mudanças guardadas. Falta publicar.');
        }
        desenhar();
    }
    /** Uma peça escondida para cada foto, já ajustada, para completar depois com calma. */
    async function cadastrarVarias(arquivos) {
        const botao = $('#varias', raiz);
        botao.disabled = true;
        let feitas = 0;
        const erros = [];
        for (const a of arquivos) {
            botao.textContent = `Foto ${feitas + erros.length + 1} de ${arquivos.length}`;
            try {
                const ref = await guardarFoto(await prepararFoto(await abrirImagem(a)));
                const nome = `Peça sem nome ${feitas + 1}`;
                estado.dados.produtos.unshift({ ...pecaNova(), id: criarId(nome), nome, fotos: [ref], visivel: false });
                feitas++;
            } catch {
                erros.push(a.name);
            }
        }
        botao.disabled = false;
        botao.textContent = 'Cadastrar várias fotos';
        if (feitas) await salvar();
        [busca, categoria, falta] = ['', '', feitas ? 'fora' : falta];
        avisar(erros.length ? `${plural(feitas, 'peça criada', 'peças criadas')}. Não abriram: ${erros.join(', ')}.` : `${plural(feitas, 'peça criada, escondida', 'peças criadas, escondidas')} até você completar.`, erros.length > 0);
        abrir(raiz.isConnected ? novaRaiz(raiz) : raiz);
    }

    raiz.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const d = b.dataset;
        if (b.id === 'nova') abrirEditor();
        if (b.id === 'varias') $('#muitas', raiz).click();
        if (d.editar) abrirEditor(achar(d.editar));
        if (d.falta) {
            falta = falta === d.falta ? '' : d.falta;
            desenhar();
            $(`[data-falta="${d.falta}"]`, raiz)?.focus();
        }
        if (d.modo) {
            modo = d.modo;
            guardado.gravar('painel-modo', modo);
            for (const o of $$('[data-modo]', raiz)) o.setAttribute('aria-pressed', o === b);
            desenhar();
        }
        if (d.fazer) {
            fazendo = fazendo ? '' : d.fazer;
            marcadas.clear();
            // A ordem é a do catálogo inteiro: com filtro não dá para saber entre quais peças ela fica.
            if (fazendo === 'ordem') {
                [busca, falta, categoria] = ['', '', ''];
                $('#busca', raiz).value = '';
                $('#categoria', raiz).value = '';
            }
            desenhar();
            $(`[data-fazer="${d.fazer}"]`, raiz).focus();
        }
        if (d.sobe) mudarOrdem(d.sobe, -1, 'sobe');
        if (d.desce) mudarOrdem(d.desce, 1, 'desce');
        if (d.lote) mudarLote(d.lote);
    });
    raiz.addEventListener('input', (e) => {
        if (e.target.id !== 'busca') return;
        busca = e.target.value;
        desenhar();
    });
    raiz.addEventListener('change', async (e) => {
        const { visivel, marca, lote: acao } = e.target.dataset;
        if (e.target.id === 'categoria') {
            categoria = e.target.value;
            desenhar();
        }
        if (e.target.id === 'muitas' && e.target.files.length) cadastrarVarias([...e.target.files]);
        if (marca) {
            marcadas[e.target.checked ? 'add' : 'delete'](marca);
            lote();
        }
        if (acao && e.target.value) {
            const outra = e.target.value === OUTRA;
            const nome = outra ? await criarCategoria() : e.target.value;
            if (!nome) return void (e.target.value = '');
            await mudarLote(acao, nome);
            if (outra) redesenhar();
        }
        if (visivel) {
            achar(visivel).visivel = e.target.checked;
            e.target.closest('li').classList.toggle('fora', !e.target.checked);
            await salvar();
        }
    });
    if (ficha) {
        soATela('pecas');
        if (acao === 'nova' || achar(alvo)) abrirEditor(achar(alvo));
    }
    return desenhar();
}
/** Troca a raiz por uma limpa, sem os ouvintes da anterior. */
function novaRaiz(velha) {
    const n = velha.cloneNode(false);
    velha.replaceWith(n);
    return n;
}
