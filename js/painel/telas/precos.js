// Preços: a conta do custo de impressão ao lado da tabela de peças.
import { $, $$, avisar, html, lerPreco, real } from '../../util.js';
import { gravarCaderno, lerCaderno } from '../../dados.js';
import { calcular, PADRAO } from '../../custo.js';
import { achar, estado, salvar } from '../estado.js';
import { mostrarFotos } from '../comum.js';
import { abrirEditor } from '../editor.js';

const PECA = [
    ['gramas', 'Filamento usado', 'g'],
    ['horas', 'Tempo de impressão', 'h'],
    ['minutos', 'Acabamento à mão', 'min'],
];
const ATELIE = [
    ['quilo', 'Rolo de 1 kg', 'R$'],
    ['kwh', 'Energia, por kWh', 'R$'],
    ['watts', 'Consumo da impressora', 'W'],
    ['hora', 'Sua hora de trabalho', 'R$'],
    ['extra', 'Embalagem e outros', 'R$'],
    ['margem', 'Lucro sobre o custo', '%'],
];
const numero = (v) => Math.max(0, Number(String(v).replace(',', '.')) || 0);
const emReais = (v) => real(v * 100);

/** Com o id de uma peça no endereço, a conta é dela e o preço vai direto para a ficha. */
export async function abrir(raiz, pedida) {
    let alvo = achar(pedida);
    const contas = { gramas: 40, horas: 3, minutos: 10, ...PADRAO, ...(await lerCaderno('custos', {})) };
    const campo = ([k, nome, un]) => html`<label class="medida"><span>${nome}</span><span class="com-unidade"><input name="${k}" inputmode="decimal" value="${String(contas[k]).replace('.', ',')}" autocomplete="off"><i>${un}</i></span></label>`;
    raiz.innerHTML = html`
        <h1>Preços</h1>
        <div class="contas">
            <form class="calculadora" aria-labelledby="titulo-conta">
                <h2 id="titulo-conta">Quanto cobrar</h2>
                <div class="com-link"><label class="campo">Peça<select name="peca"><option value="">Escolha a peça</option>${estado.dados.produtos.map((p) => html`<option value="${p.id}" ${p === alvo && 'selected'}>${p.nome}</option>`)}</select></label><a class="link" id="abrir-peca">Abrir a peça</a></div>
                <fieldset>${PECA.map(campo)}</fieldset>
                <details><summary>Valores do ateliê</summary><p>São exemplos. Troque pelos seus uma vez e eles ficam guardados neste aparelho.</p>${ATELIE.map(campo)}</details>
                <output><span class="barra-custo" aria-hidden="true"></span><dl></dl><p>Sugestão <strong></strong></p><button class="botao" type="button" id="usar">Usar nesta peça</button></output>
            </form>
            <section aria-labelledby="titulo-tabela"><h2 id="titulo-tabela">Preços das peças</h2>
                <ul class="tabela">${estado.dados.produtos.map(
                    (p) => html`<li><img data-ref="${p.fotos[0] ?? 'img/sem-foto.svg'}" width="56" height="56" alt=""><strong><button class="abre" type="button" data-editar="${p.id}">${p.nome}</button></strong>
                        <label class="com-unidade"><span class="escondido">Preço de ${p.nome}</span><input data-preco="${p.id}" inputmode="decimal" placeholder="sob consulta" value="${p.preco ? (p.preco / 100).toFixed(2).replace('.', ',') : ''}" autocomplete="off"></label></li>`,
                )}</ul>
                <p class="nota">Sem preço, a peça aparece como “Valor sob consulta”.</p>
            </section>
        </div>`;
    let sugestao = 0;
    function somar() {
        const r = calcular(contas);
        sugestao = r.preco;
        const partes = [
            ['Filamento', r.material],
            ['Energia', r.energia],
            ['Trabalho', r.trabalho],
            ['Outros', r.extra],
        ];
        $('.barra-custo', raiz).innerHTML = html`${partes.map(([, v], i) => v > 0 && html`<i class="p${i}" style="flex:${v}"></i>`)}`;
        $('dl', raiz).innerHTML = html`${partes.map(([n, v], i) => v > 0 && html`<div><dt class="p${i}">${n}</dt><dd>${emReais(v)}</dd></div>`)}<div class="total"><dt>Custo</dt><dd>${emReais(r.custo)}</dd></div>`;
        $('output strong', raiz).textContent = emReais(r.preco);
    }
    async function por(id, centavos, campoDe) {
        achar(id).preco = centavos || null;
        await salvar();
        campoDe.value = centavos ? (centavos / 100).toFixed(2).replace('.', ',') : '';
        campoDe.closest('li').classList.add('posto');
        setTimeout(() => campoDe.closest('li')?.classList.remove('posto'), 900);
    }
    $('form', raiz).addEventListener('submit', (e) => e.preventDefault());
    /** O botão e o link só aparecem com uma peça escolhida. */
    function mostrarAlvo() {
        $('#usar', raiz).hidden = $('#abrir-peca', raiz).hidden = !alvo;
        $('#abrir-peca', raiz).href = `#pecas/ficha/${alvo?.id}`;
    }
    $('form', raiz).addEventListener('input', (e) => {
        if (e.target.name === 'peca') {
            alvo = achar(e.target.value);
            history.replaceState(null, '', alvo ? `#precos/${alvo.id}` : '#precos');
            return mostrarAlvo();
        }
        contas[e.target.name] = numero(e.target.value);
        somar();
        gravarCaderno('custos', contas).catch(() => {});
    });
    raiz.addEventListener('change', (e) => {
        const id = e.target.dataset.preco;
        if (!id) return;
        const v = e.target.value.trim() ? lerPreco(e.target.value) : 0;
        if (Number.isNaN(v)) {
            avisar('Escreva o preço só com números, como 12,50.', true);
            e.target.value = achar(id).preco ? (achar(id).preco / 100).toFixed(2).replace('.', ',') : '';
            return;
        }
        por(id, v, e.target);
    });
    raiz.addEventListener('keydown', (e) => {
        // Enter desce para o próximo preço, como numa planilha.
        if (e.key !== 'Enter' || !e.target.dataset.preco) return;
        const todos = $$('[data-preco]', raiz);
        const proximo = todos[todos.indexOf(e.target) + 1];
        proximo ? proximo.select() : e.target.blur();
    });
    raiz.addEventListener('click', (e) => {
        if (e.target.dataset.editar) abrirEditor(achar(e.target.dataset.editar));
        if (e.target.id !== 'usar') return;
        const { id } = alvo;
        if (!sugestao) return avisar('Preencha a conta primeiro.', true);
        por(id, Math.round(sugestao * 100), $(`[data-preco="${id}"]`, raiz));
        avisar(`${achar(id).nome}: ${emReais(sugestao)}. Falta publicar.`, false, ['Publicar', '#publicar']);
    });
    somar();
    mostrarAlvo();
    return mostrarFotos(raiz);
}
