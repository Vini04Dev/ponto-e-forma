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

/** O catálogo no ar: o que foi publicado neste aparelho ou, sem isso, o do site. */
export async function lerPublicado() {
    const [r, daqui] = await Promise.all([fetch(ARQUIVO, { cache: 'no-cache' }), no('geral', 'readonly', (l) => l.get('publicado')).catch(() => undefined)]);
    if (!r.ok) throw new Error('Não deu para carregar o catálogo.');
    const noAr = await r.json();
    return daqui?.versao > noAr.versao ? daqui : noAr;
}
/** Demonstração: publicar vale só neste navegador. Um servidor entraria aqui. */
export async function publicar(dados) {
    const novos = { ...structuredClone(dados), versao: new Date().toISOString() };
    await no('geral', 'readwrite', (l) => l.put(novos, 'publicado'));
    await apagarRascunho();
    return novos;
}
/** Volta ao catálogo original, com as fotos deste aparelho descartadas. */
export async function voltarAoOriginal() {
    await no('geral', 'readwrite', (l) => {
        l.delete('publicado');
        return l.delete('rascunho');
    });
    await no('fotos', 'readwrite', (l) => l.clear());
}

/** Mudanças deste aparelho ainda não publicadas: { base, dados }, ou nada. */
export const lerRascunho = () => no('geral', 'readonly', (l) => l.get('rascunho')).catch(() => undefined);
export const gravarRascunho = (rascunho) => no('geral', 'readwrite', (l) => l.put(rascunho, 'rascunho'));
export const apagarRascunho = () => no('geral', 'readwrite', (l) => l.delete('rascunho'));

/** Encomendas e contas de custo: só neste aparelho. */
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
