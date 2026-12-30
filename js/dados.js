// O catálogo publicado mora em catalogo/produtos.json. O que o painel muda fica no
// navegador (IndexedDB, por causa das fotos) até ser publicado.
export const ARQUIVO = 'catalogo/produtos.json';

let banco;
const abrir = () =>
    (banco ??= new Promise((ok, falha) => {
        const pedido = indexedDB.open('ponto-e-forma', 1);
        pedido.onupgradeneeded = () => {
            pedido.result.createObjectStore('geral');
            pedido.result.createObjectStore('fotos');
        };
        pedido.onsuccess = () => ok(pedido.result);
        pedido.onerror = () => falha(pedido.error);
    }));

/** Uma operação no banco, como promessa. */
const no = async (loja, modo, fazer) => {
    const b = await abrir();
    return new Promise((ok, falha) => {
        const t = b.transaction(loja, modo);
        const pedido = fazer(t.objectStore(loja));
        t.oncomplete = () => ok(pedido?.result);
        t.onerror = t.onabort = () => falha(t.error);
    });
};

// Entre publicar e o site atualizar passa cerca de um minuto. Nesse meio tempo este
// aparelho usa o que acabou de enviar, com as fotos que ainda tem guardadas.
const ESPERA = 10 * 60 * 1000;
let recentes = {};

/** O catálogo que está no ar. */
export async function lerPublicado() {
    const [r, enviado] = await Promise.all([fetch(ARQUIVO, { cache: 'no-cache' }), no('geral', 'readonly', (l) => l.get('enviado')).catch(() => undefined)]);
    if (!r.ok) throw new Error('Não deu para carregar o catálogo.');
    const noAr = await r.json();
    if (!enviado) return noAr;
    if (enviado.dados.versao > noAr.versao && Date.now() - enviado.quando < ESPERA) {
        recentes = enviado.fotos;
        return enviado.dados;
    }
    await no('geral', 'readwrite', (l) => l.delete('enviado')).catch(() => {});
    return noAr;
}

/** Guarda o que acabou de ser publicado. `fotos` liga o caminho no site à foto deste aparelho. */
export async function gravarEnviado(dados, fotos) {
    recentes = { ...recentes, ...fotos };
    await no('geral', 'readwrite', (l) => l.put({ dados, fotos: recentes, quando: Date.now() }, 'enviado'));
}

/** Mudanças deste aparelho ainda não publicadas: { base, dados }, ou nada. */
export const lerRascunho = () => no('geral', 'readonly', (l) => l.get('rascunho')).catch(() => undefined);
export const gravarRascunho = (rascunho) => no('geral', 'readwrite', (l) => l.put(rascunho, 'rascunho'));
export const apagarRascunho = async () => {
    await no('geral', 'readwrite', (l) => l.delete('rascunho'));
    if (!(await no('geral', 'readonly', (l) => l.get('enviado')))) await no('fotos', 'readwrite', (l) => l.clear());
};

/** Encomendas e contas de custo: só neste aparelho, nunca publicadas. */
export const lerCaderno = (nome, padrao) => no('geral', 'readonly', (l) => l.get(`caderno-${nome}`)).then((v) => v ?? padrao, () => padrao);
export const gravarCaderno = (nome, valor) => no('geral', 'readwrite', (l) => l.put(valor, `caderno-${nome}`));

export const lerFoto = (ref) => no('fotos', 'readonly', (l) => l.get(ref));
/** Guarda a foto como bytes: o Safari antigo perde Blob no IndexedDB. */
export async function guardarFoto(blob) {
    const ref = `local:${crypto.randomUUID()}`;
    const bytes = await blob.arrayBuffer();
    await no('fotos', 'readwrite', (l) => l.put({ bytes, tipo: blob.type }, ref));
    return ref;
}

const enderecos = new Map();
/** Endereço que um <img> entende, venha a foto do site ou deste aparelho. */
export async function enderecoDaFoto(ref) {
    ref = recentes[ref] ?? ref;
    if (!ref?.startsWith('local:')) return ref;
    if (!enderecos.has(ref)) {
        const f = await lerFoto(ref);
        enderecos.set(ref, f ? URL.createObjectURL(new Blob([f.bytes], { type: f.tipo })) : 'img/sem-foto.svg');
    }
    return enderecos.get(ref);
}

/** Troca as referências locais por endereços, para desenhar a página de uma vez. */
export async function comEnderecos(produtos) {
    return Promise.all(
        produtos.map(async (p) => ({ ...p, vistas: await Promise.all((p.fotos.length ? p.fotos : ['img/sem-foto.svg']).map(enderecoDaFoto)) })),
    );
}
