// Pedido sob medida: a peça cresce ao lado de um celular, na mesma escala.
import { $, avisar, html } from '../util.js';
import { conversar } from '../loja.js';
import { CORES } from '../chaveiro.js';

const CHAO = 256;
const EIXO = 206;
const pedido = { altura: 12, cor: 0 };
// Coisas que todo mundo tem em casa valem mais que o número.
const PARECIDOS = [
    [5, 'Cabe na palma da mão'],
    [9, 'Como uma xícara de café com leite'],
    [13, 'Como uma lata de refrigerante'],
    [17, 'Como um celular em pé'],
    [20, 'Como um lápis novo'],
    [25, 'Como uma garrafinha de água'],
];

/** O contorno de um vaso. 1 unidade do desenho = 1 mm. */
function contorno(mm) {
    const lado = Array.from({ length: 41 }, (_, i) => {
        const h = i / 40;
        return [mm * (0.21 + 0.12 * Math.sin(h * 3.9 + 0.35)), CHAO - h * mm];
    });
    const ponto = (s) => ([l, y]) => `${(EIXO + s * l).toFixed(1)} ${y.toFixed(1)}`;
    return `M${[...lado.map(ponto(-1)), ...lado.reverse().map(ponto(1))].join('L')}Z`;
}

function desenhar() {
    const mm = pedido.altura * 10;
    const [nome, cor] = CORES[pedido.cor];
    const vaso = contorno(mm);
    const boca = mm * (0.21 + 0.12 * Math.sin(4.25));
    $('#escala').innerHTML = html`
        <defs>
            <linearGradient id="volume"><stop offset="0" stop-opacity=".42"/><stop offset=".3" stop-color="#fff" stop-opacity=".26"/><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".46"/></linearGradient>
            <linearGradient id="tela" x2=".6" y2="1"><stop stop-color="#8fa486"/><stop offset="1" stop-color="#45573f"/></linearGradient>
            <pattern id="linhas" width="4" height="1.6" patternUnits="userSpaceOnUse"><path d="M0 .3H4" stroke="#000" stroke-opacity=".13" stroke-width=".5"/></pattern>
            <radialGradient id="sombra"><stop stop-color="#26352a" stop-opacity=".4"/><stop offset="1" stop-color="#26352a" stop-opacity="0"/></radialGradient>
        </defs>
        <ellipse cx="72" cy="${CHAO}" rx="58" ry="5" fill="url(#sombra)"/><ellipse cx="${EIXO}" cy="${CHAO}" rx="${mm * 0.4 + 8}" ry="5" fill="url(#sombra)"/>
        <rect x="36" y="${CHAO - 147}" width="71" height="147" rx="11" fill="#26352a"/><rect x="39" y="${CHAO - 144}" width="65" height="141" rx="8.500" fill="url(#tela)"/><rect x="61" y="${CHAO - 140}" width="21" height="5.500" rx="2.750" fill="#26352a"/>
        <path d="${vaso}" fill="${cor}"/><path d="${vaso}" fill="url(#linhas)"/><path d="${vaso}" fill="url(#volume)"/>
        <ellipse cx="${EIXO}" cy="${CHAO - mm}" rx="${boca}" ry="${boca * 0.17}" fill="${cor}"/><ellipse cx="${EIXO}" cy="${CHAO - mm}" rx="${boca * 0.88}" ry="${boca * 0.13}" fill="#1b241d" fill-opacity=".6"/>`;
    $('#medida').textContent = `${pedido.altura} cm`;
    $('#parecido').textContent = PARECIDOS.find(([ate]) => pedido.altura <= ate)[1];
    $('#escala').setAttribute('aria-label', `Peça com ${pedido.altura} centímetros, cor ${nome.toLowerCase()}, ao lado de um celular de 15 centímetros`);
    $('#altura').setAttribute('aria-valuetext', `${pedido.altura} centímetros`);
    $('#altura').style.setProperty('--v', `${((pedido.altura - 3) / 22) * 100}%`);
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
    conversar(`Oi! Tive uma ideia de peça e queria saber se vocês fazem.\n\nIdeia: ${ideia}\nAltura: mais ou menos ${pedido.altura} cm\nCor: ${CORES[pedido.cor][0].toLowerCase()}${$('#referencia').checked ? '\n\nTenho uma imagem, já mando aqui.' : ''}`);
});
desenhar();
