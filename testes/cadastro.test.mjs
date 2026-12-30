import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escreverLegenda, lerLegenda } from '../js/legenda.js';
import { Conflito, publicar, repositorioDaqui } from '../js/publicar.js';
import { medirLuz, tabelas } from '../js/foto.js';
import { lerPreco } from '../js/util.js';

const CATEGORIAS = ['Natal', 'Cozinha', 'Personalizados', 'Organização', 'Leitura', 'Crianças'];

test('legenda com medidas e material', () => {
    const r = lerLegenda(
        `Sem ideia para o Amigo Secreto deste ano? \n\nPresenteie com significado, elegância e bom gosto! ✨\n\nNosso Kit Presépio Minimalista com Porta-Velas é aquela escolha certeira que emociona e decora qualquer ambiente. 🤍🎄\n\n📌 O que acompanha o kit:\n• Sagrada Família minimalista (10 cm de altura)\n• Porta-velas canelado (usar apenas vela de LED – não inclusa)\n• Bandeja oval canelada verde (22 cm)\n• Produzido em impressão 3D (material PLA)\n\n📲 Garanta o seu pelo WhatsApp: (00) 90000-0000 ou pelo link na bio!\n\n#PresenteDeNatal Impressao3D`,
        CATEGORIAS,
    );
    assert.equal(r.nome, 'Kit Presépio Minimalista com Porta-Velas');
    assert.equal(r.material, 'PLA');
    assert.equal(r.categoria, 'Natal');
    assert.match(r.medidas, /10 cm.*22 cm/);
    assert.doesNotMatch(r.descricao, /WhatsApp|#|90000/);
});

test('nome gritado, preço e personalização', () => {
    const r = lerLegenda('💙✨ CHAVEIRO PERSONALIZADO COM NOME!\n\n🔹 Personalizado com o nome que desejar.\n💰 R$ 12,50\n📲 Encomende o seu!', CATEGORIAS);
    assert.equal(r.nome, 'Chaveiro personalizado com nome');
    assert.equal(r.preco, 1250);
    assert.equal(r.categoria, 'Personalizados');
    assert.ok(r.personaliza);
});

test('nome no meio da frase', () => {
    assert.equal(lerLegenda('Conheça nosso kit Saleiro, Pimenteiro e Paliteiro, com design moderno e acabamento canelado.', CATEGORIAS).nome, 'Kit Saleiro, Pimenteiro e Paliteiro');
    assert.equal(lerLegenda('Agora tem solução!\n🍴 Descanso para colher feito em impressão 3D.', CATEGORIAS).nome, 'Descanso para colher');
    assert.equal(lerLegenda('🕷️❤️ A diversão está garantida com as Plaquinhas de Colorir.', CATEGORIAS).nome, 'Plaquinhas de Colorir');
});

test('legenda vazia não quebra', () => assert.equal(lerLegenda('  \n 🎄').nome, ''));
test('legenda de volta não inventa preço', () => assert.doesNotMatch(escreverLegenda({ nome: 'Vaso', descricao: 'Um vaso.', preco: null }), /Valor|undefined|null|false/));

test('preços digitados', () => {
    assert.equal(lerPreco('12,50'), 1250);
    assert.equal(lerPreco('R$ 1.250,00'), 125000);
    assert.equal(lerPreco('12.5'), 1250);
    assert.ok(Number.isNaN(lerPreco('doze')));
});

test('foto escura clareia sem estourar', () => {
    const p = new Uint8ClampedArray(400).map((_, i) => (i % 4 === 3 ? 255 : 30 + (i % 90)));
    const [r] = tabelas(medirLuz(p), { melhorar: true, claro: 0, fundo: 0 });
    assert.ok(r[110] > 110);
    assert.equal(tabelas(medirLuz(p), { melhorar: false, claro: 0, fundo: 0 })[0][110], 110);
});

test('repositório pelo endereço', () => {
    assert.equal(repositorioDaqui({ hostname: 'loja.github.io', pathname: '/catalogo/painel.html' }), 'loja/catalogo');
});

/** GitHub de mentira: guarda o que foi pedido e responde como a API. */
function github({ versao = 'v1', fotos = [], aoAtualizar = 200 } = {}) {
    const pedidos = [];
    globalThis.fetch = async (url, { method, body, headers }) => {
        const caminho = url.replace(/^.*?\/repos\/a\/b/, '');
        pedidos.push({ method, caminho, corpo: body && JSON.parse(body), headers });
        const noAr = Buffer.from(JSON.stringify({ versao, produtos: [{ fotos }] })).toString('base64');
        const [status, r] =
            method === 'PATCH'
                ? [aoAtualizar, {}]
                : caminho === ''
                  ? [200, { default_branch: 'main', permissions: { push: true } }]
                  : caminho.startsWith('/git/ref/')
                    ? [200, { object: { sha: 'ponta' } }]
                    : caminho.startsWith('/git/commits/')
                      ? [200, { tree: { sha: 'arvore' } }]
                      : caminho.startsWith('/contents/')
                        ? [200, { content: noAr }]
                        : [201, { sha: `sha${pedidos.length}` }];
        return { ok: status < 300, status, json: async () => r };
    };
    return pedidos;
}
const dados = () => ({ versao: 'v1', produtos: [{ id: 'vaso', nome: 'Vaso é ótimo', fotos: ['local:12345678-aaaa', 'catalogo/fotos/fica.webp'] }] });
const base = { repo: 'a/b', chave: 'k', versaoBase: 'v1', lerFoto: async () => ({ bytes: new Uint8Array([255, 216, 0]).buffer }) };

test('publica tudo num commit só', async () => {
    const pedidos = github({ fotos: ['catalogo/fotos/fica.webp', 'catalogo/fotos/sai.webp'] });
    const r = await publicar({ ...base, dados: dados() });
    assert.deepEqual(r.produtos[0].fotos, ['catalogo/fotos/vaso-12345678.jpg', 'catalogo/fotos/fica.webp']);
    const { corpo } = pedidos.find((p) => p.caminho === '/git/trees');
    assert.equal(corpo.base_tree, 'arvore');
    assert.deepEqual(corpo.tree.filter((i) => i.sha === null).map((i) => i.path), ['catalogo/fotos/sai.webp']);
    assert.equal(JSON.parse(corpo.tree.at(-1).content).produtos[0].nome, 'Vaso é ótimo');
    assert.equal(pedidos.at(-1).corpo.force, false);
    assert.equal(pedidos.filter((p) => p.caminho === '/git/commits').length, 1);
});

test('não passa por cima de outro aparelho', async () => {
    let pedidos = github({ versao: 'v2' });
    await assert.rejects(publicar({ ...base, dados: dados() }), Conflito);
    assert.ok(pedidos.every((p) => p.method === 'GET'));
    pedidos = github({ versao: 'v2' });
    await publicar({ ...base, dados: dados(), porCima: true });
    assert.equal(pedidos.at(-1).method, 'PATCH');
    github({ aoAtualizar: 422 });
    await assert.rejects(publicar({ ...base, dados: dados() }), Conflito);
});

test('chave errada explica o que fazer', async () => {
    globalThis.fetch = async () => ({ ok: false, status: 401, json: async () => ({}) });
    await assert.rejects(publicar({ ...base, dados: dados() }), /chave não foi aceita/);
});
