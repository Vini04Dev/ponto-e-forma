// Cadastro de uma peça: fotos, legenda colada, campos e arte.
import { $, avisar, html, lerPreco, plural, simples } from '../util.js';
import { enderecoDaFoto, guardarFoto } from '../dados.js';
import { abrirImagem, ajustarFoto } from '../foto.js';
import { lerLegenda } from '../legenda.js';
import { achar, copia, estado, redesenhar, salvar } from './estado.js';
import { mostrarFotos, perguntar } from './comum.js';

let editando; // cópia da peça aberta
const editor = $('#editor');
export const pecaNova = () => ({ id: '', nome: '', categoria: '', preco: null, aPartir: false, descricao: '', medidas: '', material: '', aviso: '', cores: [], personaliza: '', fotos: [], novo: true, visivel: true });

export function abrirEditor(peca) {
    editando = { ...pecaNova(), ...copia(peca) };
    const p = editando;
    const nova = !p.id;
    editor.innerHTML = html`<form class="folha" id="peca" novalidate>
        <header><h2 id="titulo-editor">${nova ? 'Peça nova' : 'Mudar a peça'}</h2><button class="fechar" type="button" data-fechar aria-label="Fechar sem guardar"></button></header>
        <div class="corpo">
            <fieldset><legend>Fotos</legend><div class="fotos" id="fotos"></div></fieldset>
            <details class="colar" ${nova && !p.nome && 'open'}><summary>Já escreveu a legenda do Instagram? Cole aqui</summary>
                <label><span class="escondido">Legenda</span><textarea id="legenda" rows="4" placeholder="Nome, medidas, material e preço são preenchidos sozinhos"></textarea></label>
                <button class="botao claro" type="button" id="ler">Preencher com a legenda</button>
            </details>
            <label class="campo">Nome<input name="nome" value="${p.nome}" maxlength="70" required autocomplete="off"></label>
            <div class="dois">
                <label class="campo">Categoria<select name="categoria"><option value="" ${!p.categoria && 'selected'}>Escolha</option>${estado.dados.categorias.map((c) => html`<option ${c === p.categoria && 'selected'}>${c}</option>`)}</select></label>
                <label class="campo">Preço<input name="preco" inputmode="decimal" value="${p.preco ? (p.preco / 100).toFixed(2).replace('.', ',') : ''}" placeholder="Vazio: sob consulta" autocomplete="off"></label>
            </div>
            <label class="chave"><input type="checkbox" name="aPartir" ${p.aPartir && 'checked'}><span>O preço é a partir desse valor</span></label>
            <label class="campo">Descrição<textarea name="descricao" rows="3" maxlength="400">${p.descricao}</textarea></label>
            <div class="dois">
                <label class="campo">Medidas<input name="medidas" value="${p.medidas}" maxlength="120" placeholder="12 cm de altura"></label>
                <label class="campo">Material<input name="material" value="${p.material}" maxlength="40" placeholder="PLA"></label>
            </div>
            <label class="campo">Cores<input name="cores" value="${p.cores.join(', ')}" maxlength="200" placeholder="Verde, branco, preto"><small>Separadas por vírgula. O cliente escolhe uma ao pedir.</small></label>
            <label class="campo">Atenção<input name="aviso" value="${p.aviso}" maxlength="160" placeholder="Use apenas vela de LED"></label>
            <label class="campo">O que o cliente pode personalizar<input name="personaliza" value="${p.personaliza}" maxlength="40" placeholder="Nome no chaveiro"><small>Vazio se a peça não é personalizada.</small></label>
            <div class="chaves"><label class="chave"><input type="checkbox" name="visivel" ${p.visivel && 'checked'}><span>Mostrar no site</span></label><label class="chave"><input type="checkbox" name="novo" ${p.novo && 'checked'}><span>Marcar como novidade</span></label></div>
            ${!nova && html`<div class="extras"><button class="link" type="button" id="divulgar">Divulgar no Instagram</button><button class="link" type="button" id="duplicar">Duplicar</button><button class="link vermelho" type="button" id="excluir">Excluir</button></div>`}
        </div>
        <footer><button class="botao">Guardar peça</button></footer>
    </form>`;
    desenharFotos();
    if (!editor.open) editor.showModal();
    $('.corpo', editor).scrollTop = 0;
    editor.inicial = retrato();
}

function desenharFotos() {
    const n = editando.fotos.length;
    $('#fotos').innerHTML = html`${editando.fotos.map(
        (f, i) => html`<figure><img data-ref="${f}" width="160" height="160" alt="Foto ${i + 1}">${i === 0 && html`<figcaption>Capa</figcaption>`}
            <div>${i > 0 && html`<button type="button" data-capa="${i}">Virar capa</button>`}<button type="button" data-ajusta="${i}">Ajustar</button><button type="button" data-apaga="${i}">Tirar</button></div></figure>`,
    )}${n < 8 && html`<div class="mais"><button class="botao" type="button" data-pega="camera">Tirar foto</button><button class="botao claro" type="button" data-pega="galeria">Galeria</button></div>`}`;
    return mostrarFotos($('#fotos'));
}

function lerFormulario() {
    const f = new FormData($('#peca'));
    const t = (n) => (f.get(n) ?? '').trim();
    const preco = t('preco') ? lerPreco(t('preco')) : null;
    return {
        ...editando,
        nome: t('nome'),
        categoria: t('categoria'),
        preco: preco || (Number.isNaN(preco) ? NaN : null),
        aPartir: f.has('aPartir'),
        descricao: t('descricao'),
        medidas: t('medidas'),
        material: t('material'),
        aviso: t('aviso'),
        personaliza: t('personaliza'),
        cores: [...new Set(t('cores').split(',').map((c) => c.trim()).filter(Boolean))],
        novo: f.has('novo'),
        visivel: f.has('visivel'),
    };
}

/** O formulário em texto, para saber se mudou. JSON puro trocaria preço inválido por vazio. */
const retrato = () => JSON.stringify(lerFormulario(), (_, v) => (Number.isNaN(v) ? 'inválido' : v));

/** Endereço da peça a partir do nome, sem repetir. */
export function criarId(nome) {
    const raiz = simples(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'peca';
    let id = raiz;
    for (let i = 2; achar(id); i++) id = `${raiz}-${i}`;
    return id;
}

/** Leva cada arquivo ao ajuste e junta as que forem aceitas à peça aberta. */
async function receberFotos(arquivos) {
    const lista = [...arquivos].slice(0, 8 - editando.fotos.length);
    let entrou = 0;
    for (const [i, a] of lista.entries()) {
        try {
            const blob = await ajustarFoto($('#foto'), await abrirImagem(a), lista.length > 1 ? `Foto ${i + 1} de ${lista.length}` : undefined);
            if (!blob) continue;
            editando.fotos.push(await guardarFoto(blob));
            entrou++;
        } catch (falha) {
            avisar(falha.message, true);
        }
    }
    if (editor.open) await desenharFotos();
    return entrou;
}

let destino = 'editor';
export const pegar = (de, para) => {
    destino = para;
    $(`#${de}`).value = '';
    $(`#${de}`).click();
};
for (const de of ['camera', 'galeria'])
    $(`#${de}`).addEventListener('change', async (e) => {
        if (!e.target.files.length) return;
        if (destino === 'nova') {
            editando = pecaNova();
            const arquivos = [...e.target.files];
            if (await receberFotos(arquivos)) abrirEditor(editando);
        } else await receberFotos(e.target.files);
    });

/** Fecha o editor, perguntando antes se houver mudança que se perderia. Devolve true se fechou. */
async function fecharEditor() {
    if (retrato() === editor.inicial || (await perguntar('Sair sem guardar?', 'O que você mudou nesta peça se perde.', 'Sair sem guardar', true))) {
        editor.close();
        return true;
    }
}
editor.addEventListener('cancel', (e) => {
    if (e.target !== editor) return;
    e.preventDefault();
    fecharEditor();
});

editor.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { pega, capa, ajusta, apaga } = b.dataset;
    if ('fechar' in b.dataset) fecharEditor();
    if (pega) pegar(pega, 'editor');
    if (capa) {
        editando.fotos.unshift(...editando.fotos.splice(capa, 1));
        desenharFotos();
    }
    if (apaga) {
        editando.fotos.splice(apaga, 1);
        desenharFotos();
    }
    if (ajusta) {
        try {
            const r = await fetch(await enderecoDaFoto(editando.fotos[ajusta]));
            const blob = await ajustarFoto($('#foto'), await abrirImagem(await r.blob()));
            if (blob) editando.fotos[ajusta] = await guardarFoto(blob);
            desenharFotos();
        } catch (falha) {
            avisar(falha.message, true);
        }
    }
    if (b.id === 'ler') {
        const texto = $('#legenda').value;
        if (!texto.trim()) return avisar('Cole a legenda primeiro.', true);
        const r = lerLegenda(texto, estado.dados.categorias);
        let n = 0;
        for (const [campo, valor] of Object.entries({ ...r, preco: r.preco && (r.preco / 100).toFixed(2).replace('.', ',') })) {
            const el = $('#peca').elements[campo];
            if (!valor || (el.value && campo !== 'nome' && campo !== 'descricao')) continue;
            el.value = valor;
            n++;
        }
        $('.colar', editor).open = false;
        avisar(n ? `${plural(n, 'campo preenchido', 'campos preenchidos')}. Confira antes de guardar.` : 'Não achei nada para preencher.', !n);
    }
    if (b.id === 'divulgar' && (await fecharEditor())) location.hash = `divulgar/${editando.id}`;
    if (b.id === 'duplicar') {
        const p = lerFormulario();
        abrirEditor({ ...p, id: '', nome: `${p.nome} (cópia)`.slice(0, 70) });
        editor.inicial = '';
    }
    if (b.id === 'excluir' && (await perguntar(`Excluir ${editando.nome}?`, 'Ela sai do catálogo na próxima publicação. Para só esconder, desligue Mostrar no site.', 'Excluir', true))) {
        estado.dados.produtos = estado.dados.produtos.filter((p) => p.id !== editando.id);
        editor.close();
        await salvar();
        redesenhar();
    }
});

editor.addEventListener('submit', async (e) => {
    e.preventDefault();
    const p = lerFormulario();
    const erro = !p.nome
        ? ['nome', 'Dê um nome para a peça.']
        : Number.isNaN(p.preco)
          ? ['preco', 'Escreva o preço só com números, como 12,50.']
          : !p.categoria
            ? ['categoria', 'Escolha uma categoria.']
            : null;
    if (erro) {
        avisar(erro[1], true);
        return $('#peca').elements[erro[0]].focus();
    }
    if (p.id) estado.dados.produtos[estado.dados.produtos.findIndex((x) => x.id === p.id)] = p;
    else estado.dados.produtos.unshift({ ...p, id: criarId(p.nome) });
    editor.close();
    await salvar();
    redesenhar();
    avisar(`${p.nome} guardada. Falta publicar.`);
});
