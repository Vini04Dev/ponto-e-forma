// O catálogo em edição e o que já está no ar.
import { avisar } from '../util.js';
import { apagarRascunho, gravarRascunho } from '../dados.js';

export const estado = {
    base: null, // o que está no ar
    dados: null, // o que está sendo editado
};
const ouvintes = new Set();
/** Chama `fazer` sempre que o catálogo muda. */
export const aoMudar = (fazer) => ouvintes.add(fazer);
/** Pede para a tela aberta se desenhar de novo. */
export const redesenhar = () => dispatchEvent(new Event('redesenhar'));

export const copia = (v) => structuredClone(v);
// Compara o conteúdo: ordem dos campos e campo vazio não contam como mudança.
const arrumar = (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().filter((k) => v[k] && v[k].length !== 0).map((k) => [k, v[k]])) : v);
export const mesma = (a, b) => JSON.stringify(a, arrumar) === JSON.stringify(b, arrumar);
export const achar = (id) => estado.dados.produtos.find((p) => p.id === id);

/** O que ainda não foi ao ar, em frases. */
export function mudancas() {
    const antes = new Map(estado.base.produtos.map((p) => [p.id, p]));
    const depois = new Map(estado.dados.produtos.map((p) => [p.id, p]));
    const frases = [];
    for (const p of estado.dados.produtos) {
        const a = antes.get(p.id);
        if (!a) frases.push(`${p.nome}: peça nova`);
        else if (!mesma(a, p)) frases.push(`${p.nome}: ${a.visivel !== p.visivel ? (p.visivel ? 'volta ao site' : 'sai do site') : 'mudou'}`);
    }
    for (const p of estado.base.produtos) if (!depois.has(p.id)) frases.push(`${p.nome}: excluída`);
    const ordem = (l, outro) => l.filter((p) => outro.has(p.id)).map((p) => p.id);
    if (!mesma(ordem(estado.base.produtos, depois), ordem(estado.dados.produtos, antes))) frases.push('A ordem das peças mudou');
    if (!mesma(estado.base.loja, estado.dados.loja)) frases.push('Os dados da loja mudaram');
    if (!mesma(estado.base.categorias, estado.dados.categorias)) frases.push('As categorias mudaram');
    return frases;
}

export async function salvar() {
    try {
        if (mudancas().length) await gravarRascunho({ base: estado.base, dados: estado.dados });
        else await apagarRascunho();
    } catch {
        avisar('Este navegador não deixou guardar as mudanças. Saia do modo anônimo ou libere espaço.', true);
    }
    for (const fazer of ouvintes) fazer();
}
