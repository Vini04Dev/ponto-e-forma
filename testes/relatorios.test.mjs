import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exemplo, relatorio, ultimosMeses } from '../js/relatorios.js';
import { itensDe, mudarEtapa } from '../js/encomendas.js';

const hoje = new Date(2027, 0, 15);
const produtos = [
    { id: 'a', nome: 'Presépio', categoria: 'Natal', preco: 5000, fotos: [] },
    { id: 'b', nome: 'Chaveiro com nome', categoria: 'Personalizados', preco: null, fotos: [] },
];
const e = (o) => ({ id: 'x', cliente: '', pedido: '', peca: '', valor: null, prazo: '', etapa: 0, ...o });

test('os meses atravessam a virada do ano', () => {
    assert.deepEqual(ultimosMeses(3, hoje), ['2026-11', '2026-12', '2027-01']);
});
test('a entrega guarda o dia, e voltar a etapa apaga', () => {
    const x = e({ etapa: 2 });
    mudarEtapa(x, 3, hoje);
    assert.equal(x.entregue, '2027-01-15');
    mudarEtapa(x, 1, hoje);
    assert.equal(x.entregue, undefined);
});
test('os itens saem das linhas do pedido ou da peça ligada', () => {
    assert.deepEqual(itensDe(e({ pedido: '2x Presépio\n3x Chaveiro com nome (Ana)' }), produtos).map((i) => [i.n, i.peca.id]), [[2, 'a'], [3, 'b']]);
    assert.deepEqual(itensDe(e({ pedido: 'queria um presépio', peca: 'a' }), produtos).map((i) => i.n), [1]);
    assert.deepEqual(itensDe(e({ pedido: 'uma ideia nova' }), produtos), []);
});
test('vendido conta só o entregue no período, e a receber ignora conversa e pago', () => {
    const encomendas = [
        e({ pedido: '2x Presépio', valor: 10000, etapa: 3, entregue: '2027-01-03', pago: true }),
        e({ pedido: '3x Chaveiro com nome', valor: 3000, etapa: 3, entregue: '2026-12-20' }),
        e({ pedido: '1x Presépio', valor: 5000, etapa: 1 }),
        e({ pedido: '1x Presépio', valor: 700, etapa: 0 }),
    ];
    const mes = relatorio({ encomendas, produtos, estoque: { a: 2, b: 4 }, meses: 1, hoje });
    assert.equal(mes.vendido, 10000);
    assert.equal(mes.aReceber, 8000);
    assert.equal(mes.conversando, 700);
    assert.deepEqual(mes.categorias, [{ quem: 'Natal', n: 2 }]);
    assert.deepEqual([mes.valorEstoque, mes.unidades, mes.semPreco], [10000, 6, 1]);
    const tri = relatorio({ encomendas, produtos, estoque: {}, meses: 3, hoje });
    assert.equal(tri.vendido, 13000);
    assert.equal(tri.categorias[0].quem, 'Personalizados');
    assert.equal(tri.porMes.at(-1).valor, 10000);
});
test('o exemplo funciona com qualquer catálogo', () => {
    const x = exemplo(produtos, hoje);
    assert.ok(relatorio({ ...x, produtos, meses: 1, hoje }).vendido > 0);
});
