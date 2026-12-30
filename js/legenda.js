// Lê uma legenda do Instagram e separa o que serve para o cadastro; e faz o caminho de volta.
import { real, simples } from './util.js';

const CONVITE = /whats|direct|\bdm\b|encomend|gostou|garanta|chame|entre em contato|envie uma mensagem|link na bio|pe[cç]a o seu|acompanhe|consulte|conhe[cç]a nossos? (?:trabalho|enfeites)|\(\d{2}\)\s*\d/i;
const semEnfeite = (t) =>
    t
        .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u200d\ufe0f\u20e3]/gu, '')
        .replace(/#[\p{L}\d_]+/gu, '')
        .replace(/^[\s•·\-–—*:]+/u, '')
        .replace(/\s+/g, ' ')
        .trim();
const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** "CHAVEIRO PERSONALIZADO" vira "Chaveiro personalizado". */
const semGrito = (t) => (t === t.toUpperCase() && /\p{L}{3}/u.test(t) ? maiuscula(t.toLowerCase()) : t);

const PISTAS = [
    ['Natal', /natal|pres[eé]pio|papai noel/],
    ['Crianças', /crian[cç]a|colorir|brinquedo|pequenos|infantil/],
    ['Cozinha', /cozinha|colher|saleiro|tempero|panela|bancada/],
    ['Leitura', /marcador|livro|leitura|pagina/],
    ['Personalizados', /personaliza|com nome|chaveiro/],
    ['Organização', /organiza|suporte|porta-|controle|mesa/],
];

function acharNome(linhas) {
    for (const l of linhas) {
        const m =
            l.match(/^((?:kit|suporte|porta|chaveiro|vaso|luminária|enfeite|descanso|letreiro|árvore|marcador|placa|plaquinha|caixa|organizador)[^.!?:]*?)(?:,? (?:feit|produzid|em impress|para deixar|que |com letreiro).*)?[.!]?$/i) ??
            l.match(/\b(?:nosso|nossa|nossos|nossas|com as|com os)\s+(?:novo |nova )?([^.!?]+?)(?:,? (?:com design|é |são |produzid|feit|em impress|que )|[.!?]|$)/i);
        const nome = m && m[1].replace(/,$/, '').trim();
        if (nome && nome.length > 5 && nome.length <= 70) return semGrito(maiuscula(nome));
    }
    const primeira = (linhas.find((l) => !/\?$/.test(l) && l.length <= 70) ?? linhas[0] ?? '').replace(/[.!]+$/, '');
    return semGrito(maiuscula(primeira)).slice(0, 70);
}

/** Texto da legenda para campos do cadastro. O que não achar volta vazio. */
export function lerLegenda(texto, categorias = []) {
    const linhas = texto.split(/\n+/).map(semEnfeite).filter(Boolean);
    const tudo = linhas.join('\n');
    const uteis = linhas.filter((l) => !CONVITE.test(l) && !/^ponto (?:&|e) forma/i.test(l));
    const nome = acharNome(uteis);
    const preco = tudo.match(/R\$\s*(\d{1,5})(?:[.,](\d{2}))?/);
    const medidas = uteis.filter((l) => /\d\s*(?:cm|mm)\b/i.test(l)).map((l) => l.replace(/\.$/, ''));
    const material = tudo.match(/\b(PLA|PETG|ABS|TPU|resina)\b/i)?.[1] ?? '';
    const igual = simples(nome);
    const descricao = uteis
        .filter((l) => !medidas.includes(l.replace(/\.$/, '')) && !/material|acompanha o kit|^R\$/i.test(l) && simples(l.replace(/[.!]+$/, '')) !== igual)
        .filter((l) => l.length > 18 && !/\?$/.test(l))
        .slice(0, 3)
        .map((l) => (/[.!?]$/.test(l) ? l : `${l}.`).replace(/!+/g, '.'))
        .join(' ');
    const plano = simples(tudo);
    return {
        nome,
        preco: preco ? Number(preco[1]) * 100 + Number(preco[2] ?? 0) : null,
        medidas: medidas.join(', '),
        material: /resina/i.test(material) ? 'Resina' : material.toUpperCase(),
        descricao,
        categoria: PISTAS.find(([c, r]) => categorias.includes(c) && r.test(plano))?.[0] ?? '',
        personaliza: /com o nome|nome que (?:voce )?desejar/.test(plano) ? 'Nome na peça' : '',
    };
}

/** Legenda pronta para o Instagram, montada com os dados da peça. */
export const escreverLegenda = (p) =>
    [
        p.nome,
        '',
        p.descricao,
        '',
        p.medidas && `Medidas: ${p.medidas}`,
        p.material && `Material: ${p.material}`,
        p.cores?.length && `Cores: ${p.cores.join(', ')}`,
        p.preco && `Valor: ${p.aPartir ? 'a partir de ' : ''}${real(p.preco)}`,
        p.aviso,
        '',
        'Encomendas pelo direct ou WhatsApp, link na bio.',
        '',
        '#PontoEForma #Impressao3D #SaoSebastiaoDoParaiso',
    ]
        .filter((l) => l || l === '')
        .join('\n')
        .replace(/\n{3,}/g, '\n\n');
