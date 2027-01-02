// Loja: contatos e categorias.
import { $, avisar, html, linkSeguro, plural } from '../../util.js';
import { estado, redesenhar, salvar, soATela } from '../estado.js';
import { criarCategoria, problema, repetida } from '../categorias.js';

const daCategoria = (c) => estado.dados.produtos.filter((p) => p.categoria === c).length;

/** Com "nova" no endereço, já pergunta o nome da categoria. */
export function abrir(raiz, pedida) {
    const l = estado.dados.loja;
    const numero = l.whatsapp.replace(/^55/, '').replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
    raiz.innerHTML = html`
        <h1>Loja</h1>
        <div class="lado-a-lado"><section><h2>Contatos</h2>
            <form id="loja" class="campos" novalidate>
                <label class="campo">WhatsApp dos pedidos<input name="whatsapp" inputmode="tel" value="${numero}" required></label>
                <label class="campo">Cidade<input name="cidade" value="${l.cidade}" maxlength="60"></label>
                <label class="campo">Link do Instagram<input name="instagram" type="url" value="${l.instagram}" placeholder="https://"></label>
                <label class="campo">Link da Shopee<input name="shopee" type="url" value="${l.shopee}" placeholder="https://"></label>
            </form>
        </section>
        <section><h2>Categorias</h2>
            <ul class="categorias">${estado.dados.categorias.map((c, i) => html`<li><label><span class="escondido">Nome da categoria</span><input data-categoria="${i}" value="${c}" maxlength="24"></label><small>${daCategoria(c) ? html`<a href="#pecas/categoria/${encodeURIComponent(c)}" aria-label="Ver ${plural(daCategoria(c), 'peça', 'peças')} de ${c}">${plural(daCategoria(c), 'peça', 'peças')}</a>` : 'Sem peças'}</small><button class="link" type="button" data-tira="${i}" aria-label="Excluir ${c}">Excluir</button></li>`)}</ul>
            <form id="nova-categoria" class="junto"><label><span class="escondido">Nova categoria</span><input name="nome" placeholder="Nova categoria" maxlength="24" required></label><button class="botao claro">Adicionar</button></form>
        </section></div>`;
    raiz.addEventListener('click', tirarCategoria);
    raiz.addEventListener('change', renomearCategoria);
    $('#loja', raiz).addEventListener('change', guardarContato);
    raiz.addEventListener('submit', enviarFormulario);
    if (pedida === 'nova') {
        soATela('loja');
        criarCategoria().then((nome) => nome && redesenhar());
    }
}

async function tirarCategoria(e) {
    const i = e.target.dataset.tira;
    if (i === undefined) return;
    const c = estado.dados.categorias[i];
    const n = daCategoria(c);
    if (n) return avisar(`${c} ainda tem ${plural(n, 'peça', 'peças')}. Mude a categoria delas antes.`, true, ['Ver peças', `#pecas/categoria/${encodeURIComponent(c)}`]);
    estado.dados.categorias.splice(i, 1);
    await salvar();
    redesenhar();
}

function renomearCategoria(e) {
    const { categoria } = e.target.dataset;
    if (categoria === undefined) return;
    const antes = estado.dados.categorias[categoria];
    const nome = e.target.value.trim();
    if (!nome || repetida(nome, Number(categoria))) {
        e.target.value = antes;
        return avisar(nome ? 'Já existe uma categoria com esse nome.' : 'A categoria precisa de um nome.', true);
    }
    estado.dados.categorias[categoria] = nome;
    for (const p of estado.dados.produtos) if (p.categoria === antes) p.categoria = nome;
    const pecas = $('small a', e.target.closest('li'));
    if (pecas) pecas.hash = `pecas/categoria/${encodeURIComponent(nome)}`;
    salvar();
    guardou();
}

const guardou = () => avisar('Guardado. Falta publicar.', false, ['Publicar', '#publicar']);

/** Cada contato se guarda ao sair do campo. O que não serve fica na tela para corrigir, mas não entra. */
async function guardarContato({ target: { name, value } }) {
    let novo = value.trim();
    if (name === 'whatsapp') {
        const numero = novo.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
        if (!/^\d{10,11}$/.test(numero)) return avisar('Escreva o WhatsApp com DDD, como (35) 90000-0000.', true);
        novo = `55${numero}`;
    } else if (name !== 'cidade' && novo && !linkSeguro(novo)) return avisar('O link precisa começar com https://', true);
    estado.dados.loja = { ...estado.dados.loja, [name]: novo };
    await salvar();
    guardou();
}

async function enviarFormulario(e) {
    e.preventDefault();
    // Nos contatos, Enter só sai do campo, e isso já guarda.
    if (e.target.id === 'loja') return document.activeElement.blur();
    const nome = new FormData(e.target).get('nome').trim();
    if (problema(nome)) return avisar(problema(nome), true);
    estado.dados.categorias.push(nome);
    await salvar();
    redesenhar();
    $('#nova-categoria input').focus();
}
