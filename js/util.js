// Ajudantes de tela usados pelo catálogo e pelo painel.
const ESPECIAIS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
class Pronto {
    constructor(texto) {
        this.texto = texto;
    }
    toString() {
        return this.texto;
    }
}
const inserir = (v) => {
    if (Array.isArray(v)) return v.map(inserir).join('');
    if (v instanceof Pronto) return v.texto;
    return v === false || v == null ? '' : String(v).replace(/[&<>"']/g, (c) => ESPECIAIS[c]);
};
/** Monta HTML escapando todo valor inserido, menos o que já veio de outro html``. */
export const html = (partes, ...valores) => new Pronto(partes.reduce((s, p, i) => s + inserir(valores[i - 1]) + p));

export const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
export const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

const formato = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
/** 1250 vira "R$ 12,50". */
export const real = (centavos) => formato.format(centavos / 100);
/** "12,50" vira 1250. Devolve NaN se não for um preço. */
export const lerPreco = (texto) => {
    const limpo = String(texto)
        .trim()
        .replace(/^R\$\s*/, '')
        .replace(/\.(?=\d{3})/g, '')
        .replace(',', '.');
    return /^\d+(\.\d{1,2})?$/.test(limpo) ? Math.round(Number(limpo) * 100) : NaN;
};
/** O preço como aparece no catálogo. Peça sem preço cadastrado fica sob consulta. */
export const precoDe = (p) => (p.preco ? `${p.aPartir ? 'a partir de ' : ''}${real(p.preco)}` : 'Valor sob consulta');

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
/** Texto sem acento e em minúsculas, para busca e endereço. */
export const simples = (t) =>
    t
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

/** Link do WhatsApp com a mensagem pronta. */
export const whats = (numero, mensagem) => `https://wa.me/${numero.replace(/\D/g, '')}?text=${encodeURIComponent(mensagem)}`;

/** Só aceita endereço https, para um link cadastrado nunca virar script. */
export const linkSeguro = (url) => (/^https:\/\//.test(url ?? '') ? url : '');

/** Mostra uma mensagem rápida no rodapé por alguns segundos. `seguir` é [texto, endereço] do próximo passo. */
export function avisar(mensagem, erro = false, seguir) {
    // Guardado aqui porque o diálogo onde ele apareceu pode ser redesenhado e levar o elemento junto.
    const el = (avisar.el ??= $('#aviso'));
    // Com um diálogo aberto, o link levaria para uma tela que está atrás dele.
    const link = seguir && !$('dialog[open]');
    const fazer = link && typeof seguir[1] === 'function' && seguir[1];
    el.innerHTML = html`${mensagem}${link && (fazer ? html` <button type="button">${seguir[0]}</button>` : html` <a href="${seguir[1]}">${seguir[0]}</a>`)}`;
    el.onclick = (e) => {
        if (!e.target.closest('a, button')) return;
        el.classList.remove('visivel');
        if (fazer) fazer();
    };
    el.className = erro ? 'aviso visivel erro' : 'aviso visivel';
    // Um diálogo aberto fica acima de tudo, então o aviso precisa entrar nele.
    ($$('dialog[open]').at(-1) ?? document.body).append(el);
    clearTimeout(avisar.relogio);
    avisar.relogio = setTimeout(() => el.classList.remove('visivel'), link ? 7000 : 4000);
}

/** Clicar fora ou no botão de fechar encerra o diálogo. */
export function prepararDialogo(dialogo) {
    let fora = false;
    dialogo.addEventListener('pointerdown', (e) => (fora = e.target === dialogo));
    dialogo.addEventListener('click', (e) => {
        if ((fora && e.target === dialogo) || e.target.closest('[data-fechar]')) dialogo.close();
    });
}

/** localStorage em JSON. Se o navegador bloquear, vale o padrão. */
export const guardado = {
    ler(nome, padrao) {
        try {
            return JSON.parse(localStorage.getItem(nome)) ?? padrao;
        } catch {
            return padrao;
        }
    },
    gravar(nome, valor) {
        try {
            localStorage.setItem(nome, JSON.stringify(valor));
        } catch {}
    },
};
