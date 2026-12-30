// Pedido sob medida: a peça cresce ao lado de um celular, na mesma escala.
import { $, avisar, html } from '../util.js';
import { conversar } from '../loja.js';
import { CORES } from '../chaveiro.js';

const CHAO = 278;
const pedido = { altura: 12, cor: 0 };

/** Um vaso torcido em fatias de 4 mm. Um traço por camada, 1 unidade do desenho = 1 mm. */
function peca(alturaMm) {
    const n = Math.round(alturaMm / 4);
    return Array.from({ length: n }, (_, i) => {
        const h = i / Math.max(1, n - 1);
        const largura = alturaMm * (0.34 + 0.16 * Math.sin(h * 3.5 + 0.5)) + Math.sin(h * 12) * alturaMm * 0.012;
        return `M${(232 - largura).toFixed(1)} ${(CHAO - 2 - i * 4).toFixed(1)}h${(largura * 2).toFixed(1)}`;
    }).join('');
}

function desenhar() {
    const mm = pedido.altura * 10;
    const [nome, cor] = CORES[pedido.cor];
    const topo = CHAO - mm;
    $('#escala').innerHTML = html`
        <path d="M6 ${CHAO}H334" stroke="#26352a" stroke-width="1.6" stroke-linecap="round"/>
        <g fill="#26352a"><rect x="14" y="${CHAO - 147}" width="71" height="147" rx="11"/><rect x="17.5" y="${CHAO - 143.5}" width="64" height="140" rx="8" fill="#6c7f62"/><rect x="38" y="${CHAO - 139}" width="23" height="6" rx="3"/></g>
        <circle cx="106" cy="${CHAO - 13.5}" r="13.5" fill="#d9b45b"/><circle cx="106" cy="${CHAO - 13.5}" r="8.6" fill="#cfd1cd"/>
        <path d="${peca(mm)}" stroke="#26352a" stroke-opacity=".34" stroke-width="4.4" stroke-linecap="round"/><path d="${peca(mm)}" stroke="${cor}" stroke-width="3.3" stroke-linecap="round"/>
        <text x="232" y="${topo - 9}" text-anchor="middle" font-size="15" font-weight="600" fill="#26352a">${pedido.altura} cm</text>`;
    $('#escala').setAttribute('aria-label', `Peça com ${pedido.altura} centímetros, cor ${nome.toLowerCase()}, ao lado de um celular de 15 centímetros`);
    $('#altura').setAttribute('aria-valuetext', `${pedido.altura} centímetros`);
}

$('#cor-ideia').innerHTML = html`${CORES.map(([nome, c], i) => html`<label title="${nome}"><input type="radio" name="cor-ideia" value="${i}" aria-label="${nome}" ${i === 0 && 'checked'}><span style="--c:${c}"></span></label>`)}`;
$('#form-ideia').addEventListener('input', (e) => {
    if (e.target.id === 'altura') pedido.altura = Number(e.target.value);
    if (e.target.name === 'cor-ideia') pedido.cor = Number(e.target.value);
    desenhar();
});
$('#form-ideia').addEventListener('submit', (e) => {
    e.preventDefault();
    const ideia = $('#qual-ideia').value.trim();
    if (!ideia) {
        avisar('Conte a ideia em poucas palavras.', true);
        return $('#qual-ideia').focus();
    }
    conversar(`Oi! Tenho uma ideia de peça e queria saber se vocês fazem.\n\nIdeia: ${ideia}\nAltura: mais ou menos ${pedido.altura} cm\nCor: ${CORES[pedido.cor][0].toLowerCase()}${$('#referencia').checked ? '\nTenho uma imagem de referência, já mando aqui.' : ''}`);
});
desenhar();
