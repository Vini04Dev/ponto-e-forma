// Loja: contatos e categorias.
import { $, avisar, html, linkSeguro, plural, simples } from '../../util.js';
import { estado, redesenhar, salvar } from '../estado.js';

export function abrir(raiz) {
    const l = estado.dados.loja;
    const numero = l.whatsapp.replace(/^55/, '').replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
    raiz.innerHTML = html`
        <h1>Loja</h1>
        <div class="lado-a-lado"><section><h2>Contatos</h2>
            <form id="loja" class="campos">
                <label class="campo">WhatsApp dos pedidos<input name="whatsapp" inputmode="tel" value="${numero}" required></label>
                <label class="campo">Cidade<input name="cidade" value="${l.cidade}" maxlength="60"></label>
                <label class="campo">Link do Instagram<input name="instagram" type="url" value="${l.instagram}" placeholder="https://"></label>
                <label class="campo">Link da Shopee<input name="shopee" type="url" value="${l.shopee}" placeholder="https://"></label>
                <p class="acoes"><button class="botao">Guardar</button></p>
            </form>
        </section>
        <section><h2>Categorias</h2>
            <ul class="categorias">${estado.dados.categorias.map((c, i) => html`<li><label><span class="escondido">Nome da categoria</span><input data-categoria="${i}" value="${c}" maxlength="24"></label><small>${plural(estado.dados.produtos.filter((p) => p.categoria === c).length, 'peça', 'peças')}</small><button class="link" type="button" data-tira="${i}" aria-label="Excluir ${c}">Excluir</button></li>`)}</ul>
            <form id="nova-categoria" class="junto"><label><span class="escondido">Nova categoria</span><input name="nome" placeholder="Nova categoria" maxlength="24" required></label><button class="botao claro">Adicionar</button></form>
        </section></div>`;
    raiz.addEventListener('click', tirarCategoria);
    raiz.addEventListener('change', renomearCategoria);
    raiz.addEventListener('submit', enviarFormulario);
}

async function tirarCategoria(e) {
    const i = e.target.dataset.tira;
    if (i === undefined) return;
    const c = estado.dados.categorias[i];
    const n = estado.dados.produtos.filter((p) => p.categoria === c).length;
    if (n) return avisar(`${c} ainda tem ${plural(n, 'peça', 'peças')}. Mude a categoria delas antes.`, true);
    estado.dados.categorias.splice(i, 1);
    await salvar();
    redesenhar();
}

const repetida = (nome, menos = -1) => estado.dados.categorias.some((c, i) => i !== menos && simples(c) === simples(nome));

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
    salvar();
}

async function enviarFormulario(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    if (e.target.id === 'loja') {
        const numero = f.get('whatsapp').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
        if (!/^\d{10,11}$/.test(numero)) return avisar('Escreva o WhatsApp com DDD, como (35) 90000-0000.', true);
        for (const n of ['instagram', 'shopee']) if (f.get(n) && !linkSeguro(f.get(n))) return avisar('Os links precisam começar com https://', true);
        estado.dados.loja = { ...estado.dados.loja, whatsapp: `55${numero}`, cidade: f.get('cidade').trim(), instagram: f.get('instagram').trim(), shopee: f.get('shopee').trim() };
        await salvar();
        redesenhar();
        avisar('Dados guardados. Falta publicar.');
    } else {
        const nome = f.get('nome').trim();
        if (!nome || repetida(nome)) return avisar(nome ? 'Já existe uma categoria com esse nome.' : 'Escreva o nome da categoria.', true);
        estado.dados.categorias.push(nome);
        await salvar();
        redesenhar();
        $('#nova-categoria input').focus();
    }
}
