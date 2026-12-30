// Encomendas: as etapas e a leitura da mensagem que chega pelo WhatsApp.
import { simples } from './util.js';

export const ETAPAS = ['Conversando', 'Imprimindo', 'Pronta', 'Entregue'];

/** Acha a peça do catálogo cujo nome começa a linha. O nome mais longo ganha. */
const acharPeca = (texto, produtos) => {
    const t = simples(texto);
    return produtos.filter((p) => t.startsWith(simples(p.nome))).sort((a, b) => b.nome.length - a.nome.length)[0];
};

/** Transforma a mensagem montada pelo site em encomenda. Texto comum entra inteiro como pedido. */
export function lerPedido(texto, produtos) {
    const linhas = texto
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean);
    const itens = linhas.map((l) => l.match(/^(\d{1,3})x (.+)$/)).filter(Boolean);
    if (itens.length) {
        const pecas = itens.map(([, n, resto]) => ({ n: Number(n), peca: acharPeca(resto, produtos) }));
        const fechado = pecas.every(({ peca }) => peca?.preco && !peca.aPartir);
        return {
            pedido: itens.map(([, n, resto]) => `${n}x ${resto.replace(/,? (?:a partir de )?R\$\s?[\d.,]+$/, '')}`).join('\n'),
            peca: pecas.find(({ peca }) => peca)?.peca.id ?? '',
            valor: fechado ? pecas.reduce((s, { n, peca }) => s + n * peca.preco, 0) : null,
        };
    }
    const uteis = linhas.filter((l) => !/^(?:oi|ol[aá]|bom dia|boa tarde|boa noite)\b/i.test(l) && !/^(?:quanto fica|pode me passar)/i.test(l));
    const chaveiro = /chaveiro/i.test(texto) && produtos.find((p) => /chaveiro/i.test(p.nome));
    return { pedido: [chaveiro && '1x ' + chaveiro.nome, ...(uteis.length ? uteis : linhas)].filter(Boolean).join('\n'), peca: chaveiro ? chaveiro.id : '', valor: null };
}

/** Dias inteiros até o prazo (AAAA-MM-DD). Negativo quando passou. */
export const diasAte = (prazo, hoje = new Date()) => {
    const [a, m, d] = prazo.split('-').map(Number);
    return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) / 864e5);
};
export function dizerPrazo(prazo, hoje) {
    if (!prazo) return '';
    const n = diasAte(prazo, hoje);
    if (n === 0) return 'para hoje';
    if (n === 1) return 'para amanhã';
    if (n === -1) return 'atrasada desde ontem';
    return n < 0 ? `atrasada há ${-n} dias` : `em ${n} dias`;
}

/** O recado de cada etapa, para mandar a quem encomendou. */
export const recado = (e) => {
    const oi = `Oi${e.cliente ? `, ${e.cliente.split(' ')[0]}` : ''}!`;
    return [`${oi} Sobre a sua encomenda:\n\n${e.pedido}`, `${oi} A sua encomenda já está na impressora.`, `${oi} A sua encomenda ficou pronta. Como fica melhor a entrega?`, `${oi} Chegou tudo certo com a sua encomenda?`][e.etapa];
};
