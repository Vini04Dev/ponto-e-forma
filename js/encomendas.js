// Encomendas: as etapas e a leitura da mensagem que chega pelo WhatsApp.
import { simples } from './util.js';

export const ETAPAS = ['Conversando', 'Imprimindo', 'Pronta', 'Entregue', 'Finalizada'];
/** Daqui em diante a peça já está com o cliente e conta como venda. */
export const ENTREGUE = 3;
/** Sai do quadro e fica guardada na lista de finalizadas. */
export const FINALIZADA = 4;

/** Acha a peça do catálogo cujo nome começa a linha. O nome mais longo ganha. */
const acharPeca = (texto, produtos) => {
    const t = simples(texto);
    return produtos.filter((p) => t.startsWith(simples(p.nome))).sort((a, b) => b.nome.length - a.nome.length)[0];
};

const NUMEROS = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 };
const VAZIAS = new Set(['com', 'para', 'dois', 'que', 'uma', 'dos', 'das', 'kit']);
const palavras = (t) => simples(t).split(/[^a-z0-9]+/).filter(Boolean);
/** "presepios" e "presepio" contam como a mesma palavra. */
const raiz = (p) => p.replace(/(?:es|s)$/, '');

/** Procura no texto solto as peças do catálogo: basta citar a palavra que só aquela peça tem. */
function acharSoltas(texto, produtos) {
    const ditas = palavras(texto);
    const raizes = ditas.map(raiz);
    const chaves = produtos.map((p) => [p, [...new Set(palavras(p.nome).filter((w) => w.length > 2 && !VAZIAS.has(w)).map(raiz))]]);
    const donos = (w) => chaves.filter(([, l]) => l.includes(w)).length;
    return chaves.flatMap(([peca, l]) => {
        const batem = l.filter((w) => raizes.includes(w));
        if (!batem.some((w) => donos(w) === 1)) return [];
        const onde = Math.min(...batem.map((w) => raizes.indexOf(w)));
        const perto = ditas.slice(Math.max(0, onde - 3), onde).reverse().map((w) => NUMEROS[w] ?? (/^\d{1,2}x?$/.test(w) ? parseInt(w) : 0));
        return [{ n: perto.find(Boolean) || 1, peca }];
    });
}

const doisDigitos = (n) => String(n).padStart(2, '0');
const emTexto = (d) => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
/** Entende "20/01", "20/01/2027", "dia 20", "amanhã" e "sexta". Sem ano, vale o próximo. */
function acharPrazo(texto, hoje) {
    const t = simples(texto);
    const mais = (n) => emTexto(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + n));
    const data = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b/);
    if (data) {
        const [, d, m, a] = data.map(Number);
        let dia = new Date(a ? (a < 100 ? 2000 + a : a) : hoje.getFullYear(), m - 1, d);
        if (!a && emTexto(dia) < emTexto(hoje)) dia = new Date(hoje.getFullYear() + 1, m - 1, d);
        return dia.getDate() === d && dia.getMonth() === m - 1 ? emTexto(dia) : '';
    }
    const soDia = t.match(/\bdia (\d{1,2})\b/);
    if (soDia) {
        const d = Number(soDia[1]);
        const dia = new Date(hoje.getFullYear(), hoje.getMonth() + (d < hoje.getDate() ? 1 : 0), d);
        return dia.getDate() === d ? emTexto(dia) : '';
    }
    if (/\bdepois de amanha\b/.test(t)) return mais(2);
    if (/\bamanha\b/.test(t)) return mais(1);
    const semana = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'].findIndex((n) => new RegExp(`\\b${n}\\b`).test(t));
    return semana < 0 ? '' : mais((semana - hoje.getDay() + 7) % 7 || 7);
}

const CARIMBO = /^\[?\d{1,2}[:/]\d{2}[^\]\n]*?(?:\]| -)\s*([^:\n]{1,60}):\s*/;
const TELEFONE = /(?:\+?55\s*)?\(?\b\d{2}\)?\s*9?\d{4}[-\s]?\d{4}\b/;
const nomeProprio = (t) => t.trim().replace(/[.,;!].*$/, '').slice(0, 60);

/**
 * Lê a mensagem do cliente, montada pelo site ou escrita à mão, e devolve os campos da encomenda.
 * O que não estiver na mensagem volta vazio.
 */
export function lerPedido(texto, produtos, hoje = new Date()) {
    const r = { cliente: '', telefone: '', pedido: '', peca: '', valor: null, prazo: '', semPreco: [] };
    // Mensagem copiada do WhatsApp Web traz "[10:32, 30/12/2026] Maria: " na frente.
    // Colada de alguns lugares ela chega numa linha só: cada item e cada campo volta para a sua.
    const separado = texto.replace(/[ \t]+(?=\d{1,3}x \p{L})/gu, '\n').replace(/[ \t]+(?=(?:Meu nome|Preciso para|Nome no chaveiro|Letra|Cor do nome|Contorno|Ideia|Altura|Cor): |Pode me passar os valores|Quanto fica\?)/g, '\n');
    let linhas = separado.split(/\n+/).map((l) =>
        l.trim().replace(CARIMBO, (_, quem) => {
            if (TELEFONE.test(quem)) r.telefone ||= quem;
            else r.cliente ||= quem.trim();
            return '';
        }),
    );
    const doChaveiro = /montei um chaveiro/i.test(texto);
    linhas = linhas.filter((l) => {
        const nome = l.match(/^meu nome:\s*(.+)$/i) ?? (!doChaveiro && l.match(/^nome:\s*(.+)$/i));
        const prazo = l.match(/^(?:preciso )?para:\s*(.+)$/i) ?? l.match(/^prazo:\s*(.+)$/i);
        if (nome) r.cliente = nome[1].trim();
        if (prazo) r.prazo = acharPrazo(prazo[1], hoje);
        return l && !nome && !prazo;
    });
    const corpo = linhas.join('\n');
    r.telefone ||= corpo.match(TELEFONE)?.[0] ?? '';
    r.cliente ||= nomeProprio(corpo.match(/\b(?:[Mm]eu nome é|[Mm]e chamo|[Aa]qui é(?: a| o)?|[Ss]ou(?: a| o)?)\s+(\p{Lu}\p{L}+(?: \p{Lu}\p{L}+)*)/u)?.[1] ?? '');
    r.prazo ||= acharPrazo(corpo, hoje);

    const itens = linhas.map((l) => l.match(/^(\d{1,3})x (.+)$/)).filter(Boolean);
    let pecas;
    if (itens.length) {
        r.pedido = itens.map(([, n, resto]) => `${n}x ${resto.replace(/,? (?:a partir de )?R\$\s?[\d.,]+$/, '')}`).join('\n');
        pecas = itens.map(([, n, resto]) => ({ n: Number(n), peca: acharPeca(resto, produtos), nome: resto }));
    } else {
        const uteis = linhas.filter((l) => !/^(?:oi|ol[aá]|bom dia|boa tarde|boa noite)[^\n]{0,60}:$|^(?:oi|ol[aá]|bom dia|boa tarde|boa noite)[!,. ]*$/i.test(l) && !/^(?:quanto fica|pode me passar)/i.test(l));
        const chaveiro = doChaveiro && produtos.find((p) => /chaveiro/i.test(p.nome));
        pecas = chaveiro ? [{ n: 1, peca: chaveiro }] : acharSoltas(corpo, produtos);
        r.pedido = [...(chaveiro ? [`1x ${chaveiro.nome}`] : []), ...(uteis.length ? uteis : linhas)].join('\n');
    }
    r.peca = pecas.find(({ peca }) => peca)?.peca.id ?? '';
    r.semPreco = pecas.filter(({ peca }) => !peca?.preco || peca.aPartir).map(({ peca, nome }) => peca?.nome ?? nome);
    if (pecas.length && !r.semPreco.length) r.valor = pecas.reduce((s, { n, peca }) => s + n * peca.preco, 0);
    r.telefone = r.telefone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    return r;
}

/** Muda a etapa e guarda o dia em que a encomenda foi entregue, para o relatório. */
export function mudarEtapa(e, etapa, hoje = new Date()) {
    // Encomenda antiga, já entregue sem o dia anotado, continua valendo pelo prazo.
    if (etapa >= ENTREGUE && !e.entregue) e.entregue = (e.etapa >= ENTREGUE && e.prazo) || emTexto(hoje);
    if (etapa < ENTREGUE) delete e.entregue;
    e.etapa = etapa;
}

/** Os itens de uma encomenda já guardada: quantas unidades de cada peça do catálogo. */
export function itensDe(e, produtos) {
    const itens = e.pedido.split('\n').map((l) => l.match(/^(\d{1,3})x (.+)$/)).filter(Boolean).flatMap(([, n, nome]) => {
        const peca = acharPeca(nome, produtos);
        return peca ? [{ n: Number(n), peca }] : [];
    });
    const unica = produtos.find((p) => p.id === e.peca);
    return itens.length || !unica ? itens : [{ n: 1, peca: unica }];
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
    return [`${oi} Sobre a sua encomenda:\n\n${e.pedido}`, `${oi} A sua encomenda já está na impressora.`, `${oi} A sua encomenda ficou pronta. Como fica melhor a entrega?`, `${oi} Chegou tudo certo com a sua encomenda?`][Math.min(e.etapa, ENTREGUE)];
};
