// As contas do relatório, a partir das encomendas e do estoque deste aparelho.
import { ENTREGUE, itensDe } from './encomendas.js';

export const PERIODOS = [
    ['mes', 'Este mês', 1],
    ['trimestre', '3 meses', 3],
    ['ano', '12 meses', 12],
];
const mesDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
/** Os últimos n meses, do mais antigo ao atual, como AAAA-MM. */
export const ultimosMeses = (n, hoje = new Date()) => Array.from({ length: n }, (_, i) => mesDe(new Date(hoje.getFullYear(), hoje.getMonth() - (n - 1 - i), 1)));

const somar = (lista, de) => lista.reduce((s, x) => s + (de(x) ?? 0), 0);
/** Soma unidades por chave e devolve da maior para a menor. */
function agrupar(itens, chave) {
    const conta = new Map();
    for (const i of itens) conta.set(chave(i.peca), (conta.get(chave(i.peca)) ?? 0) + i.n);
    return [...conta].map(([quem, n]) => ({ quem, n })).sort((a, b) => b.n - a.n);
}

export function relatorio({ encomendas, produtos, estoque, meses, hoje = new Date() }) {
    const janela = new Set(ultimosMeses(meses, hoje));
    // Vendido é o que foi entregue, finalizado ou não. Encomenda antiga, sem o dia anotado, usa o prazo.
    const dia = (e) => e.entregue || e.prazo || '';
    const entregues = encomendas.filter((e) => e.etapa >= ENTREGUE);
    const vendas = entregues.filter((e) => janela.has(dia(e).slice(0, 7)));
    const itens = vendas.flatMap((e) => itensDe(e, produtos));
    // A receber não depende do período: é tudo que foi combinado e ainda não foi pago.
    const receber = encomendas.filter((e) => !e.pago && e.etapa > 0 && e.valor > 0).sort((a, b) => b.etapa - a.etapa || (a.prazo || '9').localeCompare(b.prazo || '9'));
    const guardadas = produtos.map((p) => ({ peca: p, n: estoque[p.id] ?? 0 }));
    return {
        vendido: somar(vendas, (e) => e.valor),
        quantas: vendas.length,
        media: vendas.length ? Math.round(somar(vendas, (e) => e.valor) / vendas.length) : 0,
        receber,
        aReceber: somar(receber, (e) => e.valor),
        conversando: somar(encomendas.filter((e) => e.etapa === 0 && !e.pago), (e) => e.valor),
        porMes: ultimosMeses(6, hoje).map((mes) => ({ mes, valor: somar(entregues.filter((e) => dia(e).startsWith(mes)), (e) => e.valor) })),
        categorias: agrupar(itens, (p) => p.categoria),
        pecas: agrupar(itens, (p) => p.id).slice(0, 5),
        unidades: somar(guardadas, (g) => g.n),
        valorEstoque: somar(guardadas, (g) => g.n * (g.peca.preco ?? 0)),
        semPreco: guardadas.filter((g) => g.n && !g.peca.preco).length,
    };
}

/** Encomendas inventadas, para ver o relatório cheio antes da primeira venda. Nada disto é gravado. */
export function exemplo(produtos, hoje = new Date()) {
    const dia = (meses, d) => {
        const x = new Date(hoje.getFullYear(), hoje.getMonth() - meses, d);
        return `${mesDe(x)}-${String(x.getDate()).padStart(2, '0')}`;
    };
    const vendas = [[5, 9, 4, 2, 6800], [5, 21, 2, 3, 7500], [4, 12, 3, 4, 5000], [3, 5, 1, 1, 8900], [3, 18, 2, 4, 9600], [3, 26, 7, 2, 7200], [2, 8, 0, 1, 11000], [2, 19, 7, 5, 12500], [1, 4, 8, 1, 9800], [1, 13, 0, 2, 21000], [1, 22, 9, 3, 13500], [0, 1, 2, 2, 5000], [0, 1, 0, 1, 11000], [0, 1, 7, 6, 15000]];
    const encomendas = vendas.map(([m, d, p, n, valor], i) => ({ id: `ex${i}`, cliente: `Cliente ${i + 1}`, pedido: `${n}x ${(produtos[p] ?? produtos[0]).nome}`, valor, etapa: 3, entregue: dia(m, d), prazo: '', pago: i !== 13 }));
    encomendas.push({ id: 'exa', cliente: 'Maria Exemplo', pedido: `2x ${(produtos[3] ?? produtos[0]).nome}`, valor: 2500, etapa: 2, prazo: '', pago: false }, { id: 'exb', cliente: 'João Exemplo', pedido: `1x ${(produtos[1] ?? produtos[0]).nome}`, valor: 8900, etapa: 1, prazo: '', pago: false });
    return { encomendas, estoque: Object.fromEntries(produtos.map((p, i) => [p.id, [2, 3, 0, 8, 1, 2, 6, 12, 1, 4][i] ?? 0])) };
}
