import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escreverLegenda, lerLegenda } from '../js/legenda.js';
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

