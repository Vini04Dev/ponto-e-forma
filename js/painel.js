import { $, $$, avisar, guardado, html, lerPreco, linkSeguro, plural, precoDe, prepararDialogo, simples } from './util.js';
import { apagarRascunho, enderecoDaFoto, gravarEnviado, gravarRascunho, guardarFoto, lerFoto, lerPublicado, lerRascunho } from './dados.js';
import { abrirImagem, ajustarFoto } from './foto.js';
import { escreverLegenda, lerLegenda } from './legenda.js';
import { montarArte } from './arte.js';
import { conferirChave, Conflito, publicar, repositorioDaqui } from './publicar.js';

let base; // o que está no ar
let dados; // o que está sendo editado
let busca = '';
let falta = '';
let editando; // cópia da peça aberta no editor
let enviando = false;
const repo = repositorioDaqui();

const copia = (v) => structuredClone(v);
// Compara o conteúdo: ordem dos campos e campo vazio não contam como mudança.
const arrumar = (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().filter((k) => v[k] && v[k].length !== 0).map((k) => [k, v[k]])) : v);
const mesma = (a, b) => JSON.stringify(a, arrumar) === JSON.stringify(b, arrumar);
const achar = (id) => dados.produtos.find((p) => p.id === id);

/** O que ainda não foi ao ar, em frases. */
function mudancas() {
    const antes = new Map(base.produtos.map((p) => [p.id, p]));
    const depois = new Map(dados.produtos.map((p) => [p.id, p]));
    const frases = [];
    for (const p of dados.produtos) {
        const a = antes.get(p.id);
        if (!a) frases.push(`${p.nome}: peça nova`);
        else if (!mesma(a, p)) frases.push(`${p.nome}: ${a.visivel !== p.visivel ? (p.visivel ? 'volta ao site' : 'sai do site') : 'mudou'}`);
    }
    for (const p of base.produtos) if (!depois.has(p.id)) frases.push(`${p.nome}: excluída`);
    const ordem = (l, outro) => l.filter((p) => outro.has(p.id)).map((p) => p.id);
    if (!mesma(ordem(base.produtos, depois), ordem(dados.produtos, antes))) frases.push('A ordem das peças mudou');
    if (!mesma(base.loja, dados.loja)) frases.push('Os dados da loja mudaram');
    if (!mesma(base.categorias, dados.categorias)) frases.push('As categorias mudaram');
    return frases;
}

async function salvar() {
    try {
        if (mudancas().length) await gravarRascunho({ base, dados });
        else await apagarRascunho();
    } catch {
        avisar('Este navegador não deixou guardar as mudanças. Saia do modo anônimo ou libere espaço.', true);
    }
    contar();
}
function contar() {
    const n = mudancas().length;
    $('#mudancas').hidden = !n;
    $('#mudancas').textContent = n;
}

/** Pergunta de sim ou não. Devolve true só se a pessoa confirmar. */
function perguntar(titulo, texto, sim, perigo = false) {
    const d = $('#pergunta');
    d.innerHTML = html`<form class="folha" method="dialog"><h2 id="titulo-pergunta">${titulo}</h2><p>${texto}</p><p class="acoes"><button class="botao ${perigo && 'perigo'}" value="sim">${sim}</button><button class="botao claro" value="nao" autofocus>Cancelar</button></p></form>`;
    d.returnValue = '';
    d.showModal();
    return new Promise((ok) => d.addEventListener('close', () => ok(d.returnValue === 'sim'), { once: true }));
}

/** Preenche as fotos que moram neste aparelho depois de desenhar. */
const mostrarFotos = (raiz) => Promise.all($$('[data-ref]', raiz).map(async (i) => (i.src = await enderecoDaFoto(i.dataset.ref))));

/* Peças */

const FALTAS = {
    preco: ['sem preço', (p) => !p.preco],
    medidas: ['sem medidas', (p) => !p.medidas],
    fotos: ['com uma foto só', (p) => p.fotos.length < 2],
};

function telaPecas() {
    const alvo = simples(busca.trim());
    const vistas = dados.produtos.filter((p) => simples(`${p.nome} ${p.categoria}`).includes(alvo) && (!falta || FALTAS[falta][1](p)));
    const inteira = !alvo && !falta;
    $('#tela').innerHTML = html`
        <section class="nova">
            <div><h1>Tire uma foto para cadastrar uma peça</h1><p>A foto é enquadrada e clareada aqui mesmo. Depois é só dar o nome.</p></div>
            <p class="acoes"><button class="botao" type="button" data-nova="camera">Tirar foto</button><button class="botao claro" type="button" data-nova="galeria">Escolher da galeria</button></p>
        </section>
        <section aria-labelledby="titulo-pecas">
            <div class="cabeca"><h2 id="titulo-pecas">Peças <small>${dados.produtos.length}</small></h2><label><span class="escondido">Buscar peça</span><input id="busca" type="search" placeholder="Buscar" value="${busca}" autocomplete="off"></label></div>
            <div class="faltas" role="group" aria-label="O que falta">${Object.entries(FALTAS).map(([k, [nome, teste]]) => {
                const n = dados.produtos.filter(teste).length;
                return n > 0 && html`<button type="button" data-falta="${k}" aria-pressed="${falta === k}">${n} ${nome}</button>`;
            })}</div>
            <ul class="pecas">${vistas.map(
                (p) => html`<li class="${!p.visivel && 'fora'}">
                    <button class="abrir" type="button" data-editar="${p.id}"><img data-ref="${p.fotos[0] ?? 'img/sem-foto.svg'}" width="84" height="84" alt=""><span><strong>${p.nome}</strong><small>${p.categoria}</small><small>${precoDe(p)}</small></span></button>
                    <div class="lado">
                        <label class="chave"><input type="checkbox" data-visivel="${p.id}" ${p.visivel && 'checked'}><span>No site</span></label>
                        ${inteira && html`<span class="ordem"><button type="button" data-sobe="${p.id}" aria-label="Subir ${p.nome}" ${p === dados.produtos[0] && 'disabled'}></button><button type="button" data-desce="${p.id}" aria-label="Descer ${p.nome}" ${p === dados.produtos.at(-1) && 'disabled'}></button></span>`}
                    </div>
                </li>`,
            )}</ul>
            ${!vistas.length && html`<p class="nota">Nenhuma peça aqui.</p>`}
        </section>`;
    return mostrarFotos($('#tela'));
}

/* Loja */

function telaLoja() {
    const l = dados.loja;
    const numero = l.whatsapp.replace(/^55/, '').replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
    $('#tela').innerHTML = html`
        <section class="estreita"><h1>Dados da loja</h1>
            <form id="loja" class="campos">
                <label class="campo">WhatsApp dos pedidos<input name="whatsapp" inputmode="tel" value="${numero}" required></label>
                <label class="campo">Cidade<input name="cidade" value="${l.cidade}" maxlength="60"></label>
                <label class="campo">Link do Instagram<input name="instagram" type="url" value="${l.instagram}" placeholder="https://"></label>
                <label class="campo">Link da Shopee<input name="shopee" type="url" value="${l.shopee}" placeholder="https://"></label>
                <p class="acoes"><button class="botao">Guardar</button></p>
            </form>
        </section>
        <section class="estreita"><h2>Categorias</h2>
            <ul class="categorias">${dados.categorias.map((c, i) => html`<li><label><span class="escondido">Nome da categoria</span><input data-categoria="${i}" value="${c}" maxlength="24"></label><small>${plural(dados.produtos.filter((p) => p.categoria === c).length, 'peça', 'peças')}</small><button class="link" type="button" data-tira="${i}" aria-label="Excluir ${c}">Excluir</button></li>`)}</ul>
            <form id="nova-categoria" class="junto"><label><span class="escondido">Nova categoria</span><input name="nome" placeholder="Nova categoria" maxlength="24" required></label><button class="botao claro">Adicionar</button></form>
        </section>`;
}

/* Publicar */

function telaPublicar() {
    const frases = mudancas();
    const chave = guardado.ler('chave', '');
    $('#tela').innerHTML = html`
        <section class="estreita"><h1>${frases.length ? plural(frases.length, 'mudança para publicar', 'mudanças para publicar') : 'O site está em dia'}</h1>
            ${
                frases.length
                    ? html`<ul class="frases">${frases.map((f) => html`<li>${f}</li>`)}</ul>
                      <p class="acoes"><button class="botao" type="button" id="publicar" ${enviando && 'disabled'}>Publicar no site</button><a class="botao claro" href="index.html">Ver como ficou</a><button class="link" type="button" id="descartar">Descartar tudo</button></p>
                      <p class="nota" id="andamento" role="status">${!chave && 'Por enquanto as mudanças aparecem só neste aparelho. Para irem ao site de todo mundo, ligue a chave abaixo.'}</p>`
                    : html`<p>Quando você mudar uma peça, ela aparece aqui antes de ir ao ar.</p>`
            }
        </section>
        <section class="estreita"><h2>Chave de publicação</h2>
            ${
                chave
                    ? html`<p>Ligada neste aparelho. Ela publica em ${repo}.</p><p class="acoes"><button class="botao claro" type="button" id="desligar">Desligar deste aparelho</button></p>`
                    : html`<p>Ligada uma única vez, por quem cuida do site. Depois é só tocar em Publicar.</p>
                      <details><summary>Como criar a chave</summary><ol>
                          <li>Na conta do GitHub dona do site, abra <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">a página de chaves</a>.</li>
                          <li>Em Repository access, escolha Only select repositories e marque só ${repo.split('/')[1]}.</li>
                          <li>Em Permissions, dê a Contents a opção Read and write. Mais nenhuma.</li>
                          <li>Escolha a validade, gere a chave e cole aqui.</li>
                      </ol></details>
                      <form id="ligar" class="junto"><label><span class="escondido">Chave</span><input name="chave" type="password" placeholder="Cole a chave" autocomplete="off" required></label><button class="botao claro">Ligar</button></form>
                      <p class="nota">Ela fica guardada só neste aparelho. Não use em computador emprestado.</p>`
            }
        </section>
        <section class="estreita"><h2>Cópia de segurança</h2><p>Um arquivo com todas as peças e as fotos ainda não publicadas.</p>
            <p class="acoes"><button class="botao claro" type="button" id="baixar">Baixar cópia</button><button class="botao claro" type="button" id="abrir">Abrir uma cópia</button></p>
        </section>`;
}

async function enviar(porCima = false) {
    const chave = guardado.ler('chave', '');
    if (!chave) {
        avisar('Falta ligar a chave de publicação, logo abaixo.', true);
        $('#ligar input')?.focus();
        return;
    }
    if (enviando) return;
    enviando = true;
    $('#publicar').disabled = true;
    const andamento = (t) => {
        const el = $('#andamento');
        if (el) el.textContent = `${t}…`;
    };
    let conflito = false;
    try {
        const enviados = dados;
        base = await publicar({ repo, chave, dados, versaoBase: base.versao, lerFoto, porCima, andamento });
        dados = copia(base);
        const fotos = base.produtos.flatMap((p, i) => p.fotos.map((f, j) => [f, enviados.produtos[i].fotos[j]])).filter(([f, ref]) => f !== ref);
        await gravarEnviado(base, Object.fromEntries(fotos));
        await apagarRascunho();
        avisar('Publicado. Em cerca de um minuto aparece para todo mundo.');
    } catch (falha) {
        if (falha instanceof Conflito) conflito = true;
        else avisar(falha.message, true);
    } finally {
        enviando = false;
        desenhar();
    }
    if (conflito && (await perguntar('O catálogo mudou em outro aparelho', 'Se publicar agora, as mudanças feitas lá são substituídas pelas daqui.', 'Publicar as daqui', true))) enviar(true);
}

/* Editor de uma peça */

const editor = $('#editor');
const pecaNova = () => ({ id: '', nome: '', categoria: '', preco: null, aPartir: false, descricao: '', medidas: '', material: '', aviso: '', cores: [], personaliza: '', fotos: [], novo: true, visivel: true });

function abrirEditor(peca) {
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
                <label class="campo">Categoria<select name="categoria"><option value="" ${!p.categoria && 'selected'}>Escolha</option>${dados.categorias.map((c) => html`<option ${c === p.categoria && 'selected'}>${c}</option>`)}</select></label>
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
            ${!nova && html`<div class="extras"><button class="link" type="button" id="arte">Arte para o Instagram</button><button class="link" type="button" id="copiar">Copiar legenda pronta</button><button class="link" type="button" id="duplicar">Duplicar</button><button class="link vermelho" type="button" id="excluir">Excluir</button></div>`}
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
function criarId(nome) {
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
const pegar = (de, para) => {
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

/** Fecha o editor, perguntando antes se houver mudança que se perderia. */
async function fecharEditor() {
    if (retrato() === editor.inicial || (await perguntar('Sair sem guardar?', 'O que você mudou nesta peça se perde.', 'Sair sem guardar', true))) editor.close();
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
        const r = lerLegenda(texto, dados.categorias);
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
    if (b.id === 'copiar') {
        try {
            await navigator.clipboard.writeText(escreverLegenda(lerFormulario()));
            avisar('Legenda copiada.');
        } catch {
            avisar('O navegador não deixou copiar.', true);
        }
    }
    if (b.id === 'arte') {
        const p = lerFormulario();
        try {
            const blob = await montarArte(p, await enderecoDaFoto(p.fotos[0] ?? 'img/sem-foto.svg'));
            await entregar(new File([blob], `${p.id}.jpg`, { type: 'image/jpeg' }));
        } catch {
            avisar('Não deu para montar a arte com esta foto.', true);
        }
    }
    if (b.id === 'duplicar') {
        const p = lerFormulario();
        abrirEditor({ ...p, id: '', nome: `${p.nome} (cópia)`.slice(0, 70) });
        editor.inicial = '';
    }
    if (b.id === 'excluir' && (await perguntar(`Excluir ${editando.nome}?`, 'Ela sai do catálogo na próxima publicação. Para só esconder, desligue Mostrar no site.', 'Excluir', true))) {
        dados.produtos = dados.produtos.filter((p) => p.id !== editando.id);
        editor.close();
        await salvar();
        desenhar();
    }
});

/** No celular abre o menu de compartilhar; no computador baixa. */
async function entregar(arquivo) {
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
    if (p.id) dados.produtos[dados.produtos.findIndex((x) => x.id === p.id)] = p;
    else dados.produtos.unshift({ ...p, id: criarId(p.nome) });
    editor.close();
    await salvar();
    desenhar();
    avisar(`${p.nome} guardada. Falta publicar.`);
});

/* Cópia de segurança */

const paraTexto = async (ref) => {
    const f = await lerFoto(ref);
    return (
        f &&
        new Promise((ok) => {
            const l = new FileReader();
            l.onload = () => ok(l.result);
            l.readAsDataURL(new Blob([f.bytes], { type: f.tipo }));
        })
    );
};
async function baixarCopia() {
    const fotos = {};
    for (const ref of dados.produtos.flatMap((p) => p.fotos)) if (ref.startsWith('local:')) fotos[ref] = await paraTexto(ref);
    entregar(new File([JSON.stringify({ tipo: 'ponto-e-forma', dados, fotos })], `catalogo-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' }));
}
$('#copia').addEventListener('change', async (e) => {
    try {
        const c = JSON.parse(await e.target.files[0].text());
        if (c.tipo !== 'ponto-e-forma' || !Array.isArray(c.dados?.produtos) || !Array.isArray(c.dados.categorias)) throw 0;
        if (!(await perguntar('Trocar pelo que está na cópia?', `${plural(c.dados.produtos.length, 'peça', 'peças')} no arquivo. O que está neste aparelho e não foi publicado se perde.`, 'Usar a cópia', true))) return;
        const troca = {};
        for (const [ref, url] of Object.entries(c.fotos ?? {})) if (/^data:image\/(jpeg|png|webp);/.test(url)) troca[ref] = await guardarFoto(await (await fetch(url)).blob());
        dados = {
            versao: base.versao,
            loja: { ...base.loja, ...c.dados.loja },
            categorias: c.dados.categorias.map(String),
            produtos: c.dados.produtos.filter((p, i, l) => l.findIndex((o) => o.id === p.id) === i).map((p) => ({ ...pecaNova(), ...p, id: criarSeguro(p), fotos: (p.fotos ?? []).map((f) => troca[f] ?? f) })),
        };
        await salvar();
        desenhar();
        avisar('Cópia aberta. Confira e publique.');
    } catch {
        avisar('Este arquivo não é uma cópia do catálogo.', true);
    }
});
// O id vira nome de arquivo ao publicar, então só passa o que ele pode ter.
const criarSeguro = (p) => (/^[a-z0-9-]{1,60}$/.test(p.id) ? p.id : simples(String(p.nome)).replace(/[^a-z0-9]+/g, '-').slice(0, 50) || 'peca');

/* Cliques e campos das telas */

const tela = $('#tela');
tela.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.nova) pegar(d.nova, 'nova');
    if (d.editar) abrirEditor(achar(d.editar));
    if (d.falta) {
        falta = falta === d.falta ? '' : d.falta;
        await telaPecas();
        $(`[data-falta="${d.falta}"]`)?.focus();
    }
    if (d.sobe || d.desce) {
        const id = d.sobe ?? d.desce;
        const i = dados.produtos.findIndex((p) => p.id === id);
        dados.produtos.splice(d.sobe ? i - 1 : i + 1, 0, dados.produtos.splice(i, 1)[0]);
        await salvar();
        const troca = () => telaPecas();
        if (document.startViewTransition) await document.startViewTransition(troca).updateCallbackDone;
        else await troca();
        const de = $(`[data-${d.sobe ? 'sobe' : 'desce'}="${id}"]`);
        (de.disabled ? $(`[data-${d.sobe ? 'desce' : 'sobe'}="${id}"]`) : de).focus();
    }
    if (d.tira) {
        const c = dados.categorias[d.tira];
        const n = dados.produtos.filter((p) => p.categoria === c).length;
        if (n) return avisar(`${c} ainda tem ${plural(n, 'peça', 'peças')}. Mude a categoria delas antes.`, true);
        dados.categorias.splice(d.tira, 1);
        await salvar();
        telaLoja();
    }
    if (b.id === 'publicar') enviar();
    if (b.id === 'descartar' && (await perguntar('Descartar todas as mudanças?', 'O painel volta a mostrar o que está no ar. Não dá para desfazer.', 'Descartar', true))) {
        dados = copia(base);
        await salvar();
        desenhar();
    }
    if (b.id === 'desligar') {
        try {
            localStorage.removeItem('chave');
        } catch {}
        telaPublicar();
    }
    if (b.id === 'baixar') baixarCopia();
    if (b.id === 'abrir') {
        $('#copia').value = '';
        $('#copia').click();
    }
});
tela.addEventListener('input', async (e) => {
    if (e.target.id !== 'busca') return;
    busca = e.target.value;
    const ponto = e.target.selectionStart;
    await telaPecas();
    $('#busca').focus();
    $('#busca').setSelectionRange(ponto, ponto);
});
tela.addEventListener('change', async (e) => {
    const { visivel, categoria } = e.target.dataset;
    if (visivel) {
        achar(visivel).visivel = e.target.checked;
        e.target.closest('li').classList.toggle('fora', !e.target.checked);
        salvar();
    }
    if (categoria) {
        const antes = dados.categorias[categoria];
        const nome = e.target.value.trim();
        if (!nome || dados.categorias.some((c, i) => i !== Number(categoria) && simples(c) === simples(nome))) {
            e.target.value = antes;
            return avisar(nome ? 'Já existe uma categoria com esse nome.' : 'A categoria precisa de um nome.', true);
        }
        dados.categorias[categoria] = nome;
        for (const p of dados.produtos) if (p.categoria === antes) p.categoria = nome;
        salvar();
    }
});
tela.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (e.target.id === 'loja') {
        const numero = f.get('whatsapp').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
        if (!/^\d{10,11}$/.test(numero)) return avisar('Escreva o WhatsApp com DDD, como (35) 90000-0000.', true);
        for (const n of ['instagram', 'shopee']) if (f.get(n) && !linkSeguro(f.get(n))) return avisar('Os links precisam começar com https://', true);
        dados.loja = { ...dados.loja, whatsapp: `55${numero}`, cidade: f.get('cidade').trim(), instagram: f.get('instagram').trim(), shopee: f.get('shopee').trim() };
        await salvar();
        telaLoja();
        avisar('Dados guardados. Falta publicar.');
    }
    if (e.target.id === 'nova-categoria') {
        const nome = f.get('nome').trim();
        if (!nome || dados.categorias.some((c) => simples(c) === simples(nome))) return avisar('Já existe uma categoria com esse nome.', true);
        dados.categorias.push(nome);
        await salvar();
        telaLoja();
        $('#nova-categoria input').focus();
    }
    if (e.target.id === 'ligar') {
        const chave = f.get('chave').trim();
        const b = $('button', e.target);
        b.disabled = true;
        try {
            await conferirChave(repo, chave);
            guardado.gravar('chave', chave);
            telaPublicar();
            avisar('Chave ligada.');
        } catch (falha) {
            b.disabled = false;
            avisar(falha.message, true);
        }
    }
});

prepararDialogo($('#pergunta'));

/* Início */

const TELAS = { pecas: telaPecas, loja: telaLoja, publicar: telaPublicar };
function desenhar() {
    const nome = TELAS[location.hash.slice(1)] ? location.hash.slice(1) : 'pecas';
    for (const a of $$('.barra nav a')) a.toggleAttribute('aria-current', a.hash === `#${nome}`);
    contar();
    return TELAS[nome]();
}
addEventListener('hashchange', () => {
    if (!dados) return;
    desenhar();
    scrollTo(0, 0);
});

async function comecar() {
    const [noAr, rascunho] = await Promise.all([lerPublicado(), lerRascunho()]);
    base = rascunho?.base ?? noAr;
    dados = rascunho?.dados ?? copia(noAr);
    // Se o site mudou por fora e aqui não há nada diferente, vale o do site.
    if (rascunho && base.versao !== noAr.versao && mesma(base, dados)) [base, dados] = [noAr, copia(noAr)];
    await desenhar();
}
comecar().catch(() => ($('#tela').innerHTML = html`<section class="estreita"><h1>O catálogo não abriu</h1><p>Confira a internet e tente de novo.</p><p class="acoes"><button class="botao" type="button" onclick="location.reload()">Tentar de novo</button></p></section>`));
