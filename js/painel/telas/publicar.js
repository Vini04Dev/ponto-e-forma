// Publicar: o que mudou, a chave, a cópia de segurança e as versões anteriores.
import { $, avisar, guardado, html, plural, simples } from '../../util.js';
import { apagarRascunho, gravarCaderno, gravarEnviado, guardarFoto, lerCaderno, lerFoto } from '../../dados.js';
import { conferirChave, Conflito, lerHistorico, lerVersao, publicar, repositorioDaqui } from '../../publicar.js';
import { copia, estado, mudancas, redesenhar, salvar } from '../estado.js';
import { entregar, perguntar } from '../comum.js';
import { pecaNova } from '../editor.js';

const repo = repositorioDaqui();
let enviando = false;

export function abrir(raiz) {
    const frases = mudancas();
    const chave = guardado.ler('chave', '');
    raiz.innerHTML = html`
        <section><h1>${frases.length ? plural(frases.length, 'mudança para publicar', 'mudanças para publicar') : 'O site está em dia'}</h1>
            ${
                frases.length
                    ? html`<ul class="frases">${frases.map((f) => html`<li>${f}</li>`)}</ul>
                      <p class="acoes"><button class="botao" type="button" id="publicar" ${enviando && 'disabled'}>Publicar no site</button><a class="botao claro" href="index.html">Ver como ficou</a><button class="link" type="button" id="descartar">Descartar tudo</button></p>
                      <p class="nota" id="andamento" role="status">${!chave && 'Por enquanto as mudanças aparecem só neste aparelho. Para irem ao site de todo mundo, ligue a chave abaixo.'}</p>`
                    : html`<p>Quando você mudar uma peça, ela aparece aqui antes de ir ao ar.</p>`
            }
        </section>
        <section><h2>Chave de publicação</h2>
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
        <section><h2>Cópia de segurança</h2><p>Um arquivo com todas as peças e as fotos ainda não publicadas. As encomendas e as contas de custo também entram, então guarde só para você.</p>
            <p class="acoes"><button class="botao claro" type="button" id="baixar">Baixar cópia</button><button class="botao claro" type="button" id="abrir">Abrir uma cópia</button></p>
        </section>
        <section class="larga"><h2>Publicações anteriores</h2><div id="historico"><p class="nota">Carregando</p></div></section>`;
    raiz.addEventListener('click', aoClicar);
    raiz.addEventListener('submit', ligarChave);
    mostrarHistorico(raiz);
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
        const enviados = estado.dados;
        estado.base = await publicar({ repo, chave, dados: estado.dados, resumo: mudancas(), versaoBase: estado.base.versao, lerFoto, porCima, andamento });
        estado.dados = copia(estado.base);
        const fotos = estado.base.produtos.flatMap((p, i) => p.fotos.map((f, j) => [f, enviados.produtos[i].fotos[j]])).filter(([f, ref]) => f !== ref);
        await gravarEnviado(estado.base, Object.fromEntries(fotos));
        await apagarRascunho();
        avisar('Publicado. Em cerca de um minuto aparece para todo mundo.');
    } catch (falha) {
        if (falha instanceof Conflito) conflito = true;
        else avisar(falha.message, true);
    } finally {
        enviando = false;
        redesenhar();
    }
    if (conflito && (await perguntar('O catálogo mudou em outro aparelho', 'Se publicar agora, as mudanças feitas lá são substituídas pelas daqui.', 'Publicar as daqui', true))) enviar(true);
}

async function aoClicar(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'publicar') enviar();
    if (b.id === 'descartar' && (await perguntar('Descartar todas as mudanças?', 'O painel volta a mostrar o que está no ar. Não dá para desfazer.', 'Descartar', true))) {
        estado.dados = copia(estado.base);
        await salvar();
        redesenhar();
    }
    if (b.id === 'desligar') {
        try {
            localStorage.removeItem('chave');
        } catch {}
        redesenhar();
    }
    if (b.id === 'baixar') baixarCopia();
    if (b.id === 'abrir') {
        $('#copia').value = '';
        $('#copia').click();
    }
    if (b.dataset.voltar) voltarPara(b.dataset.voltar, b);
}

async function ligarChave(e) {
    e.preventDefault();
    const chave = new FormData(e.target).get('chave').trim();
    const b = $('button', e.target);
    b.disabled = true;
    try {
        await conferirChave(repo, chave);
        guardado.gravar('chave', chave);
        redesenhar();
        avisar('Chave ligada.');
    } catch (falha) {
        b.disabled = false;
        avisar(falha.message, true);
    }
}

/* Versões anteriores */

const dia = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
async function mostrarHistorico(raiz) {
    const el = $('#historico', raiz);
    try {
        const lista = await lerHistorico(repo, guardado.ler('chave', ''));
        el.innerHTML = lista.length
            ? html`<ol class="historico">${lista.map((v, i) => html`<li><div><strong>${dia.format(new Date(v.quando))}</strong><span>${v.linhas.length ? v.linhas.slice(0, 4).join('. ') : v.titulo}${v.linhas.length > 4 && ` e mais ${v.linhas.length - 4}`}</span></div>${i === 0 ? html`<em>No ar</em>` : html`<button class="link" type="button" data-voltar="${v.sha}">Trazer de volta</button>`}</li>`)}</ol>`
            : html`<p class="nota">Nada foi publicado ainda.</p>`;
    } catch {
        el.innerHTML = html`<p class="nota">O histórico não carregou. Ele precisa de internet.</p>`;
    }
}

/** Traz o catálogo de uma publicação antiga como mudança, sem publicar. */
async function voltarPara(sha, botao) {
    if (!(await perguntar('Trazer esta versão de volta?', 'Ela entra no painel como mudança, no lugar do que está aqui. O site só muda quando você publicar.', 'Trazer de volta'))) return;
    botao.disabled = true;
    try {
        const { dados, raiz } = await lerVersao(repo, sha);
        const noAr = new Set(estado.base.produtos.flatMap((p) => p.fotos));
        for (const p of dados.produtos)
            for (const [i, f] of p.fotos.entries()) {
                if (noAr.has(f)) continue;
                // A foto já saiu do site: busca a daquela época e guarda aqui.
                const r = await fetch(raiz + f);
                if (r.ok) p.fotos[i] = await guardarFoto(await r.blob());
            }
        estado.dados = { ...dados, versao: estado.base.versao };
        await salvar();
        redesenhar();
        avisar('Versão de volta no painel. Confira e publique.');
    } catch (falha) {
        botao.disabled = false;
        avisar(falha.message, true);
    }
}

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
    for (const ref of estado.dados.produtos.flatMap((p) => p.fotos)) if (ref.startsWith('local:')) fotos[ref] = await paraTexto(ref);
    entregar(new File([JSON.stringify({ tipo: 'ponto-e-forma', dados: estado.dados, fotos, caderno: { encomendas: await lerCaderno('encomendas', []), custos: await lerCaderno('custos', {}) } })], `catalogo-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' }));
}
$('#copia').addEventListener('change', async (e) => {
    try {
        const c = JSON.parse(await e.target.files[0].text());
        if (c.tipo !== 'ponto-e-forma' || !Array.isArray(c.dados?.produtos) || !Array.isArray(c.dados.categorias)) throw 0;
        if (!(await perguntar('Trocar pelo que está na cópia?', `${plural(c.dados.produtos.length, 'peça', 'peças')} no arquivo. O que está neste aparelho e não foi publicado se perde, e as encomendas são trocadas pelas da cópia.`, 'Usar a cópia', true))) return;
        const troca = {};
        for (const [ref, url] of Object.entries(c.fotos ?? {})) if (/^data:image\/(jpeg|png|webp);/.test(url)) troca[ref] = await guardarFoto(await (await fetch(url)).blob());
        estado.dados = {
            versao: estado.base.versao,
            loja: { ...estado.base.loja, ...c.dados.loja },
            categorias: c.dados.categorias.map(String),
            produtos: c.dados.produtos.filter((p, i, l) => l.findIndex((o) => o.id === p.id) === i).map((p) => ({ ...pecaNova(), ...p, id: criarSeguro(p), fotos: (p.fotos ?? []).map((f) => troca[f] ?? f) })),
        };
        if (Array.isArray(c.caderno?.encomendas)) await gravarCaderno('encomendas', c.caderno.encomendas.map((e) => ({ cliente: '', telefone: '', pedido: '', peca: '', valor: null, prazo: '', nota: '', ...e, etapa: Math.min(3, Math.max(0, Number(e.etapa) || 0)) })));
        if (c.caderno?.custos) await gravarCaderno('custos', c.caderno.custos);
        await salvar();
        redesenhar();
        avisar('Cópia aberta. Confira e publique.');
    } catch {
        avisar('Este arquivo não é uma cópia do catálogo.', true);
    }
});
// O id vira nome de arquivo ao publicar, então só passa o que ele pode ter.
const criarSeguro = (p) => (/^[a-z0-9-]{1,60}$/.test(p.id) ? p.id : simples(String(p.nome)).replace(/[^a-z0-9]+/g, '-').slice(0, 50) || 'peca');
