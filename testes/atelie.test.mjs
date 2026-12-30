import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calcular, PADRAO } from '../js/custo.js';
import { diasAte, dizerPrazo, lerPedido, recado } from '../js/encomendas.js';

const PECAS = [
    { id: 'kit', nome: 'Kit de marcadores', preco: 1250 },
    { id: 'kit-hp', nome: 'Kit de marcadores Harry Potter', preco: 2000 },
    { id: 'chaveiro', nome: 'Chaveiro com nome', preco: null },
];

test('custo soma as partes e arredonda para cima', () => {
    const r = calcular({ gramas: 100, horas: 5, minutos: 30, quilo: 100, watts: 100, kwh: 1, hora: 20, extra: 1, margem: 50 });
    assert.equal(r.material, 10);
    assert.equal(r.energia, 0.5);
    assert.equal(r.trabalho, 10);
    assert.equal(r.custo, 21.5);
    assert.equal(r.preco, 32.5);
    assert.equal(calcular({ ...PADRAO, gramas: 0 }).preco, 0);
});
test('preço exato não sobe um degrau', () => assert.equal(calcular({ ...PADRAO, extra: 10, margem: 10 }).preco, 11));

test('lista do site vira encomenda com valor', () => {
    const r = lerPedido('Oi! Fiz esta lista no site da Ponto & Forma:\n\n2x Kit de marcadores Harry Potter na cor Preto, R$ 20,00\n1x Kit de marcadores, R$ 12,50\n\nPode me passar os valores?', PECAS);
    assert.equal(r.pedido, '2x Kit de marcadores Harry Potter na cor Preto\n1x Kit de marcadores');
    assert.equal(r.peca, 'kit-hp');
    assert.equal(r.valor, 5250);
});
test('peça sem preço deixa o valor em branco', () => assert.equal(lerPedido('1x Chaveiro com nome (Ana)', PECAS).valor, null));
test('chaveiro do site e conversa solta', () => {
    const r = lerPedido('Oi! Montei um chaveiro no site:\n\nNome: Ana\nLetra: cursiva\n\nQuanto fica?', PECAS);
    assert.equal(r.peca, 'chaveiro');
    assert.match(r.pedido, /Nome: Ana\nLetra: cursiva$/);
    assert.equal(lerPedido('quero um vaso verde', PECAS).pedido, 'quero um vaso verde');
});
test('prazos em palavras', () => {
    const hoje = new Date(2026, 11, 30, 23, 50);
    assert.equal(diasAte('2027-01-02', hoje), 3);
    assert.equal(dizerPrazo('2026-12-30', hoje), 'para hoje');
    assert.equal(dizerPrazo('2026-12-27', hoje), 'atrasada há 3 dias');
    assert.equal(dizerPrazo('', hoje), '');
});
test('recado usa o primeiro nome', () => assert.match(recado({ cliente: 'Maria Souza', etapa: 2, pedido: '' }), /^Oi, Maria! .*pronta/));
