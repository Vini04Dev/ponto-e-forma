// O chaveiro com nome: letras em SVG repetidas para trás, até parecerem ter espessura.
export const LETRAS = [
    { nome: 'Arredondada', fonte: 'Fredoka', contorno: true },
    { nome: 'Cursiva', fonte: 'Pacifico', contorno: false },
];
export const CORES = [
    ['Verde', '#1f7a4d'],
    ['Azul', '#1d5fc4'],
    ['Vermelho', '#c42222'],
    ['Pêssego', '#e39179'],
    ['Amarelo', '#f0b429'],
    ['Preto', '#2a2d2c'],
    ['Branco', '#f8f6f1'],
];
const escuro = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join(' ')})`;
const NS = 'http://www.w3.org/2000/svg';
const novo = (nome, atributos, pai) => {
    const el = document.createElementNS(NS, nome);
    for (const [k, v] of Object.entries(atributos)) el.setAttribute(k, v);
    pai.append(el);
    return el;
};

export function desenharChaveiro(svg, { nome, letra, cor, contorno }) {
    const { fonte, contorno: temContorno } = LETRAS[letra];
    const texto = nome.trim() || 'Nome';
    svg.replaceChildren();
    svg.setAttribute('aria-label', `Chaveiro com o nome ${texto}`);
    const base = { 'font-family': fonte, 'font-size': 100, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
    const medida = novo('text', base, svg);
    medida.textContent = texto;
    const caixa = medida.getBBox();
    const largura = medida.getComputedTextLength();
    medida.remove();
    const peca = novo('g', { transform: 'rotate(-7)' }, svg);
    const argola = { x: -30, y: temContorno ? -34 : -30 };
    const camada = (dy, preenche, grossura, comArgola) => {
        const g = novo('g', { transform: `translate(${dy * 0.35} ${dy})` }, peca);
        if (comArgola) {
            novo('circle', { cx: argola.x, cy: argola.y, r: 15, fill: 'none', stroke: preenche, 'stroke-width': 13 }, g);
            novo('path', { d: `M${argola.x + 14} ${argola.y}H14`, stroke: preenche, 'stroke-width': 17, 'stroke-linecap': 'round' }, g);
        }
        const t = novo('text', { ...base, fill: preenche, stroke: preenche, 'stroke-width': grossura }, g);
        t.textContent = texto;
    };
    novo('ellipse', { cx: largura / 2 - 8, cy: 46, rx: largura / 2 + 30, ry: 11, class: 'sombra' }, peca);
    const fundo = temContorno ? contorno : cor;
    for (let i = 13; i > 0; i--) camada(i, escuro(fundo, 0.66), temContorno ? 27 : 5, true);
    camada(0, fundo, temContorno ? 27 : 5, true);
    if (temContorno) {
        for (let i = 0; i > -6; i--) camada(i, escuro(cor, 0.7), 1, false);
        camada(-6, cor, 1, false);
    }
    // A argola de metal passa pelo furo.
    const aro = novo('g', { fill: 'none', 'stroke-width': 6 }, peca);
    novo('ellipse', { cx: argola.x - 30, cy: argola.y + 2, rx: 38, ry: 34, stroke: '#8d8f8c' }, aro);
    novo('ellipse', { cx: argola.x - 30, cy: argola.y + 0.6, rx: 38, ry: 34, stroke: '#d9dad6', 'stroke-width': 2.4 }, aro);
    const x = -120;
    svg.setAttribute('viewBox', `${x} ${Math.min(caixa.y, -100) - 30 - largura * 0.1} ${largura - x + 34} ${Math.max(caixa.height, 125) + 70 + largura * 0.12}`);
}
