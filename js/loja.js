import { $, $$, avisar, guardado, html, linkSeguro, plural, precoDe, prepararDialogo, simples, whats } from './util.js';
import { comEnderecos, lerPublicado, lerRascunho } from './dados.js';
import { FILAMENTOS, ligarImpressora } from './impressora.js';
import { CORES, desenharChaveiro, LETRAS } from './chaveiro.js';

let loja = { whatsapp: '5519993838416' };
let produtos = [];
let categoria = '';
let lista = guardado.ler('lista', []);
// Nome e data vão na mensagem, para o ateliê não precisar perguntar.
const quem = guardado.ler('quem', { nome: '', prazo: '' });

/** Resolve quando o catálogo chega; as seções da página esperam por ele. */
let avisarPronto;
export const pronto = new Promise((ok) => (avisarPronto = ok));

const achar = (id) => produtos.find((p) => p.id === id);

/* Catálogo */

const cartao = (p, i, grande) => html`<li class="${grande && 'grande'}">
    <a href="#peca/${p.id}">
        <span class="foto"><img src="${p.vistas[0]}" width="800" height="800" alt="" ${i > 3 && 'loading=lazy'} decoding="async">${p.vistas[1] && html`<img class="outra" src="${p.vistas[1]}" width="800" height="800" alt="" loading="lazy" decoding="async">`}${p.novo && html`<em>Novidade</em>`}</span>
        <strong>${p.nome}</strong>
        <span class="${p.preco ? 'preco' : 'preco sem'}">${precoDe(p)}</span>
    </a>
</li>`;

function desenharGrade() {
    const busca = simples($('#busca').value.trim());
    const vistos = produtos.filter(
        (p) =>
            (!categoria || p.categoria === categoria) &&
            busca.split(/\s+/).every((t) => simples(`${p.nome} ${p.categoria} ${p.descricao} ${p.material}`).includes(t)),
    );
    $('#grade').innerHTML = vistos.length
        ? html`${vistos.map((p, i) => cartao(p, i, !categoria && !busca && vistos.length > 7 && (i === 0 || i === 5)))}`
        : html`<li class="vazio"><p>Nenhuma peça com esse nome por aqui.</p><button class="botao claro" type="button" id="limpar">Ver todas</button></li>`;
    $('#achados').textContent = plural(vistos.length, 'peça encontrada', 'peças encontradas');
}

function desenharFiltros() {
    const usadas = loja.categorias.filter((c) => produtos.some((p) => p.categoria === c));
    const foto = (c) => (c ? produtos.find((p) => p.categoria === c).vistas[0] : 'img/marca.svg');
    $('#filtros').innerHTML = html`${['', ...usadas].map((c) => html`<button type="button" data-categoria="${c}" aria-pressed="${c === categoria}"><img src="${foto(c)}" width="83" height="83" alt="">${c || 'Tudo'}</button>`)}`;
}

$('#busca').addEventListener('input', desenharGrade);
$('#filtros').addEventListener('click', (e) => {
    const b = e.target.closest('[data-categoria]');
    if (!b) return;
    categoria = b.dataset.categoria;
    for (const outro of $$('[data-categoria]')) outro.setAttribute('aria-pressed', outro === b);
    b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(desenharGrade);
    else desenharGrade();
});
$('#grade').addEventListener('click', (e) => {
    if (e.target.id !== 'limpar') return;
    $('#busca').value = '';
    categoria = '';
    desenharFiltros();
    desenharGrade();
});

/* Uma peça */

const peca = $('#peca');
let rolagem = 0;

function abrirPeca(p) {
    const ficha = [
        ['Medidas', p.medidas],
        ['Material', p.material],
        ['Atenção', p.aviso],
    ].filter(([, v]) => v);
    // As da mesma categoria vêm primeiro.
    const outras = produtos.filter((o) => o !== p).sort((a, b) => (b.categoria === p.categoria) - (a.categoria === p.categoria)).slice(0, 4);
    peca.innerHTML = html`<div class="folha">
        <button class="fechar" type="button" data-fechar aria-label="Fechar"></button>
        <div class="galeria">
            <div class="fotos" tabindex="0" aria-label="Fotos de ${p.nome}">${p.vistas.map((v, i) => html`<img src="${v}" width="800" height="800" alt="${p.nome}, foto ${i + 1} de ${p.vistas.length}" ${i && 'loading=lazy'} decoding="async">`)}</div>
            ${p.vistas.length > 1 && html`<div class="miudas">${p.vistas.map((v, i) => html`<button type="button" data-foto="${i}" aria-label="Foto ${i + 1}" aria-current="${i === 0}"><img src="${v}" width="80" height="80" alt=""></button>`)}</div>`}
        </div>
        <form class="ficha" id="pedir" data-id="${p.id}">
            <h2 id="titulo-peca">${p.nome}</h2>
            <p class="${p.preco ? 'preco' : 'preco sem'}">${precoDe(p)}</p>
            <p>${p.descricao}</p>
            ${ficha.length > 0 && html`<dl>${ficha.map(([t, v]) => html`<div><dt>${t}</dt><dd>${v}</dd></div>`)}</dl>`}
            ${p.cores?.length > 0 && html`<fieldset><legend>Cor</legend><div class="escolha">${p.cores.map((c, i) => html`<label><input type="radio" name="cor" value="${c}" ${i === 0 && 'checked'}><span>${c}</span></label>`)}</div></fieldset>`}
            ${p.personaliza && html`<label class="campo">${p.personaliza}<input name="texto" maxlength="40" autocomplete="off" enterkeyhint="done"></label>`}
            <p class="acoes"><button class="botao" type="submit" value="whats">Pedir no WhatsApp</button><button class="botao claro" type="submit" value="lista">Guardar na lista</button></p>
            <button class="link" type="button" id="mandar">Enviar esta peça para alguém</button>
        </form>
        ${outras.length > 0 && html`<div class="outras"><h3>Veja também</h3><ul>${outras.map((o) => html`<li><a href="#peca/${o.id}"><img src="${o.vistas[0]}" width="240" height="240" alt="" loading="lazy"><span>${o.nome}</span></a></li>`)}</ul></div>`}
    </div>`;
    if (!peca.open) {
        rolagem = scrollY;
        peca.showModal();
    }
    peca.scrollTop = 0;
    const fotos = $('.fotos', peca);
    fotos.addEventListener(
        'scroll',
        () => {
            const n = Math.round(fotos.scrollLeft / fotos.clientWidth);
            for (const [i, b] of $$('[data-foto]', peca).entries()) b.setAttribute('aria-current', i === n);
        },
        { passive: true },
    );
}

prepararDialogo(peca);
peca.addEventListener('close', () => {
    // O endereço volta a ser o do catálogo sem mexer na rolagem.
    if (location.hash.startsWith('#peca/')) history.replaceState(null, '', location.pathname + location.search);
    scrollTo({ top: rolagem, behavior: 'instant' });
});
peca.addEventListener('click', async (e) => {
    const foto = e.target.closest('[data-foto]');
    if (foto) {
        const fotos = $('.fotos', peca);
        fotos.scrollTo({ left: foto.dataset.foto * fotos.clientWidth, behavior: 'smooth' });
    }
    if (e.target.id === 'mandar') {
        const p = achar($('#pedir').dataset.id);
        const url = `${location.origin}${location.pathname}#peca/${p.id}`;
        try {
            if (navigator.share) await navigator.share({ title: p.nome, url });
            else {
                await navigator.clipboard.writeText(url);
                avisar('Link copiado.');
            }
        } catch (falha) {
            if (falha.name !== 'AbortError') avisar('Não deu para copiar o link.', true);
        }
    }
});
peca.addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = new FormData(e.target);
    const item = { id: e.target.dataset.id, cor: dados.get('cor') ?? '', texto: (dados.get('texto') ?? '').trim(), quantidade: 1 };
    if (e.submitter?.value === 'lista') {
        guardar(item);
        peca.close();
    } else conversar(`Oi! Gostei desta peça do catálogo:\n\n${linha(item)}`);
});

const verEndereco = () => {
    const id = location.hash.startsWith('#peca/') && decodeURIComponent(location.hash.slice(6));
    const p = id && achar(id);
    if (p) abrirPeca(p);
    else if (peca.open) peca.close();
};
addEventListener('hashchange', verEndereco);

/* Lista e WhatsApp */

export const conversar = (mensagem) => open(whats(loja.whatsapp, mensagem), '_blank', 'noopener');
const nomeDo = (item) => item.nome ?? achar(item.id)?.nome;
const linha = (item) => {
    const p = achar(item.id);
    return [
        `${item.quantidade}x ${nomeDo(item)}`,
        item.texto && `(${item.texto})`,
        item.cor && `na cor ${item.cor}`,
        p?.preco && `, ${precoDe(p)}`,
    ]
        .filter(Boolean)
        .join(' ')
        .replace(' ,', ',');
};

function guardar(item) {
    const igual = lista.find((i) => i.id === item.id && i.cor === item.cor && i.texto === item.texto);
    if (igual) igual.quantidade++;
    else lista.push(item);
    salvarLista();
    avisar(`${nomeDo(item)} está na sua lista.`);
}
function salvarLista() {
    guardado.gravar('lista', lista);
    const total = lista.reduce((s, i) => s + i.quantidade, 0);
    $('#quantos').hidden = !total;
    $('#quantos').textContent = total;
}

/** As linhas com o nome e a data de quem pede, quando preenchidos. */
const assinar = () => [quem.nome.trim() && `\nMeu nome: ${quem.nome.trim()}`, quem.prazo && `\nPreciso para: ${quem.prazo.split('-').reverse().join('/')}`, '\n'].filter(Boolean).join('');

const janela = $('#lista');
prepararDialogo(janela);
function desenharLista() {
    janela.innerHTML = html`<div class="folha">
        <button class="fechar" type="button" data-fechar aria-label="Fechar"></button>
        <h2 id="titulo-lista">Minha lista</h2>
        ${
            lista.length
                ? html`<ul>${lista.map(
                      (item, i) => html`<li>
                          <img src="${achar(item.id)?.vistas[0] ?? 'img/marca.svg'}" width="72" height="72" alt="">
                          <div><strong>${nomeDo(item)}</strong><span>${[item.texto, item.cor, achar(item.id) && precoDe(achar(item.id))].filter(Boolean).join(', ')}</span></div>
                          <div class="conta"><button type="button" data-menos="${i}" aria-label="Tirar um de ${nomeDo(item)}">−</button><b>${item.quantidade}</b><button type="button" data-mais="${i}" aria-label="Mais um de ${nomeDo(item)}">+</button></div>
                      </li>`,
                  )}</ul>
                  <div class="dados"><label class="campo">Seu nome<input name="nome" value="${quem.nome}" maxlength="60" autocomplete="name"></label><label class="campo">Para quando?<input name="prazo" type="date" value="${quem.prazo}"></label></div>
                  <p class="acoes"><button class="botao" type="button" id="enviar">Enviar no WhatsApp</button></p>
                  <p class="nota">Nada é cobrado aqui. O valor e a entrega são combinados na conversa.</p>`
                : html`<p>Sua lista está vazia. Abra uma peça e toque em Guardar na lista.</p><p class="acoes"><button class="botao" type="button" data-fechar>Ver o catálogo</button></p>`
        }
    </div>`;
}
janela.addEventListener('input', (e) => {
    quem[e.target.name] = e.target.value;
    guardado.gravar('quem', quem);
});
$('#abrir-lista').addEventListener('click', () => {
    desenharLista();
    janela.showModal();
});
janela.addEventListener('click', (e) => {
    const { mais, menos } = e.target.dataset;
    if (mais) lista[mais].quantidade++;
    if (menos && --lista[menos].quantidade < 1) lista.splice(menos, 1);
    if (mais || menos) {
        salvarLista();
        desenharLista();
        ($(`[data-${mais ? 'mais' : 'menos'}="${mais ?? menos}"]`, janela) ?? $('.fechar', janela)).focus();
    }
    if (e.target.id === 'enviar') conversar(`Oi! Fiz esta lista no site da Ponto & Forma:\n\n${lista.map(linha).join('\n')}\n${assinar()}\nPode me passar os valores?`);
});

/* Chaveiro com nome */

const chaveiro = { nome: 'Ana', letra: 0, cor: CORES[0], contorno: CORES[6] };
const verChaveiro = () => {
    desenharChaveiro($('#chaveiro'), { ...chaveiro, cor: chaveiro.cor[1], contorno: chaveiro.contorno[1] });
    $('#campo-contorno').hidden = !LETRAS[chaveiro.letra].contorno;
};
const amostras = (nome, atual) =>
    html`${CORES.map(([rotulo, cor], i) => html`<label title="${rotulo}"><input type="radio" name="${nome}" value="${i}" aria-label="${rotulo}" ${CORES[i] === atual && 'checked'}><span style="--c:${cor}"></span></label>`)}`;
$('#letras').innerHTML = html`${LETRAS.map((l, i) => html`<label><input type="radio" name="letra" value="${i}" ${i === 0 && 'checked'}><span style="font-family:${l.fonte}">${l.nome}</span></label>`)}`;
$('#cor-nome').innerHTML = amostras('cor', chaveiro.cor);
$('#cor-contorno').innerHTML = amostras('contorno', chaveiro.contorno);
$('#form-nome').addEventListener('input', (e) => {
    if (e.target.id === 'qual') chaveiro.nome = e.target.value;
    if (e.target.name === 'letra') chaveiro.letra = Number(e.target.value);
    if (e.target.name === 'cor') chaveiro.cor = CORES[e.target.value];
    if (e.target.name === 'contorno') chaveiro.contorno = CORES[e.target.value];
    verChaveiro();
});
$('#form-nome').addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = chaveiro.nome.trim();
    if (!nome) {
        avisar('Escreva um nome primeiro.', true);
        return $('#qual').focus();
    }
    const l = LETRAS[chaveiro.letra];
    conversar(
        `Oi! Montei um chaveiro no site:\n\nNome no chaveiro: ${nome}\nLetra: ${l.nome.toLowerCase()}\nCor do nome: ${chaveiro.cor[0].toLowerCase()}${l.contorno ? `\nContorno: ${chaveiro.contorno[0].toLowerCase()}` : ''}\n\nQuanto fica?`,
    );
});
// A peça inclina de leve com o cursor.
const palco = $('.palco');
palco.addEventListener('pointermove', (e) => {
    const r = palco.getBoundingClientRect();
    palco.style.setProperty('--x', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    palco.style.setProperty('--y', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
});
palco.addEventListener('pointerleave', () => palco.removeAttribute('style'));
verChaveiro();
Promise.all(LETRAS.map((l) => document.fonts.load(`600 100px ${l.fonte}`))).then(verChaveiro);

/* Impressora */

const maquina = ligarImpressora($('#impressora'), (forma, filamento) => {
    $('#imprimindo').textContent = `Imprimindo: ${forma.nome}`;
    const b = $(`[name=filamento][value="${filamento}"]`);
    if (b) b.checked = true;
});
if (maquina) {
    $('#controle').hidden = false;
    $('#filamentos').innerHTML = html`${FILAMENTOS.map((f, i) => html`<label title="${f.nome}"><input type="radio" name="filamento" value="${i}" aria-label="${f.nome}" ${i === 0 && 'checked'}><span style="--c:rgb(${f.cor.map((c) => Math.round(c * 255)).join(' ')})"></span></label>`)}`;
    $('#filamentos').addEventListener('change', (e) => maquina.tingir(Number(e.target.value)));
    $('#outra').addEventListener('click', maquina.outra);
    window.maquina = maquina;
} else $('.maquina').classList.add('sem');

/* Início */

// No celular a barra só aparece depois do perfil.
new IntersectionObserver(([e]) => document.documentElement.classList.toggle('no-perfil', e.isIntersecting), { rootMargin: '-45% 0px 0px' }).observe($('#inicio'));

async function comecar() {
    const rascunho = await lerRascunho();
    const dados = rascunho?.dados ?? (await lerPublicado());
    $('#rascunho').hidden = !rascunho;
    loja = { ...dados.loja, categorias: dados.categorias };
    produtos = await comEnderecos(dados.produtos.filter((p) => p.visivel));
    lista = lista.filter((i) => achar(i.id));
    salvarLista();
    $('#cidade').textContent = loja.cidade;
    for (const a of $$('[data-link]')) {
        const url = linkSeguro(loja[a.dataset.link]);
        a.parentElement.hidden = !url;
        a.href = url || '#';
    }
    for (const a of $$('[data-whats]')) {
        a.href = whats(loja.whatsapp, a.dataset.whats);
        [a.target, a.rel] = ['_blank', 'noopener'];
    }
    desenharFiltros();
    desenharGrade();
    avisarPronto({ loja, produtos });
    verEndereco();
}
comecar().catch(() => {
    $('#grade').innerHTML = html`<li class="vazio"><p>O catálogo não carregou. Confira a internet e tente de novo.</p><button class="botao claro" type="button" onclick="location.reload()">Tentar de novo</button></li>`;
});
