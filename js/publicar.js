// Publica o catálogo com um commit no próprio repositório, pela API do GitHub.
// Assim o cadastro funciona de verdade sem servidor nem mensalidade.
const API = 'https://api.github.com';
const ARQUIVO = 'catalogo/produtos.json';

export class Conflito extends Error {}

/** Descobre o repositório pelo endereço: dono.github.io/repositorio. */
export function repositorioDaqui(lugar = location) {
    const dono = lugar.hostname.match(/^([\w-]+)\.github\.io$/)?.[1];
    const repo = lugar.pathname.split('/')[1];
    return dono && repo ? `${dono}/${repo}` : 'Vini04Dev/ponto-e-forma';
}

const RECADOS = {
    401: 'A chave não foi aceita. Confira se copiou inteira e se ela não venceu.',
    403: 'A chave não tem permissão para publicar aqui, ou o limite do GitHub foi atingido.',
    404: 'A chave não enxerga este repositório. Ela precisa ser criada para ele.',
};

const falar = (repo, chave) => async (metodo, caminho, corpo) => {
    let r;
    try {
        r = await fetch(`${API}/repos/${repo}${caminho}`, {
            method: metodo,
            cache: 'no-store',
            headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${chave}`, 'X-GitHub-Api-Version': '2022-11-28' },
            body: corpo && JSON.stringify(corpo),
        });
    } catch {
        throw new Error('Sem conexão com o GitHub. Confira a internet e tente de novo.');
    }
    if (!r.ok) throw Object.assign(new Error(RECADOS[r.status] ?? `O GitHub respondeu com o erro ${r.status}. Tente de novo.`), { status: r.status });
    return r.json();
};

const base64 = (bytes) => {
    let s = '';
    const b = new Uint8Array(bytes);
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return btoa(s);
};
const texto = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

/** Confere se a chave consegue escrever no repositório. */
export async function conferirChave(repo, chave) {
    const r = await falar(repo, chave)('GET', '');
    if (!r.permissions?.push) throw new Error('A chave só consegue ler. Dê a ela a permissão Contents: Read and write.');
}

/** As últimas publicações do catálogo, da mais nova para a mais antiga. Não precisa de chave. */
export async function lerHistorico(repo, chave) {
    const r = await fetch(`${API}/repos/${repo}/commits?path=${ARQUIVO}&per_page=12`, { headers: { Accept: 'application/vnd.github+json', ...(chave && { Authorization: `Bearer ${chave}` }) } });
    if (!r.ok) throw new Error(RECADOS[r.status] ?? 'O histórico não carregou.');
    return (await r.json()).map(({ sha, commit }) => {
        const [titulo, ...resto] = commit.message.split('\n').filter(Boolean);
        return { sha, quando: commit.committer.date, titulo, linhas: resto.map((l) => l.replace(/^- /, '')) };
    });
}

/** O catálogo e o endereço das fotos como estavam numa publicação. */
export async function lerVersao(repo, sha) {
    const raiz = `https://raw.githubusercontent.com/${repo}/${sha}/`;
    const r = await fetch(raiz + ARQUIVO);
    if (!r.ok) throw new Error('Essa versão não carregou.');
    return { dados: await r.json(), raiz };
}

/**
 * Envia dados e fotos num commit só. `lerFoto(ref)` entrega { bytes } de uma foto local.
 * Se o catálogo mudou em outro aparelho desde `versaoBase`, lança Conflito, a menos que `porCima`.
 */
export async function publicar({ repo, chave, dados, versaoBase, lerFoto, porCima = false, resumo = [], andamento = () => {} }) {
    const gh = falar(repo, chave);
    andamento('Conferindo o catálogo no ar');
    const ramo = (await gh('GET', '')).default_branch;
    const ponta = (await gh('GET', `/git/ref/heads/${ramo}`)).object.sha;
    const arvore = (await gh('GET', `/git/commits/${ponta}`)).tree.sha;
    const noAr = JSON.parse(texto((await gh('GET', `/contents/${ARQUIVO}?ref=${ponta}`)).content));
    if (!porCima && noAr.versao !== versaoBase) throw new Conflito('O catálogo foi mudado em outro aparelho.');

    const novos = structuredClone(dados);
    const itens = [];
    const locais = novos.produtos.reduce((n, p) => n + p.fotos.filter((f) => f.startsWith('local:')).length, 0);
    let feita = 0;
    for (const p of novos.produtos)
        for (const [i, ref] of p.fotos.entries()) {
            if (!ref.startsWith('local:')) continue;
            andamento(`Enviando foto ${++feita} de ${locais}`);
            const foto = await lerFoto(ref);
            if (!foto) throw new Error(`Uma foto de ${p.nome} se perdeu neste aparelho. Tire de novo e publique.`);
            const { sha } = await gh('POST', '/git/blobs', { content: base64(foto.bytes), encoding: 'base64' });
            const caminho = `catalogo/fotos/${p.id}-${ref.slice(6, 14)}.jpg`;
            itens.push({ path: caminho, mode: '100644', type: 'blob', sha });
            p.fotos[i] = caminho;
        }
    // Fotos que saíram do catálogo também saem do site.
    const usadas = new Set(novos.produtos.flatMap((p) => p.fotos));
    for (const f of new Set(noAr.produtos.flatMap((p) => p.fotos))) if (!usadas.has(f) && f.startsWith('catalogo/fotos/')) itens.push({ path: f, mode: '100644', type: 'blob', sha: null });

    andamento('Publicando');
    novos.versao = new Date().toISOString();
    itens.push({ path: ARQUIVO, mode: '100644', type: 'blob', content: `${JSON.stringify(novos, null, 2)}\n` });
    const { sha: tree } = await gh('POST', '/git/trees', { base_tree: arvore, tree: itens });
    const { sha } = await gh('POST', '/git/commits', { message: ['Atualização do catálogo', resumo.map((f) => `- ${f}`).join('\n')].filter(Boolean).join('\n\n'), tree, parents: [ponta] });
    try {
        await gh('PATCH', `/git/refs/heads/${ramo}`, { sha, force: false });
    } catch (falha) {
        if (falha.status === 422) throw new Conflito('O catálogo foi mudado em outro aparelho.');
        throw falha;
    }
    return novos;
}
