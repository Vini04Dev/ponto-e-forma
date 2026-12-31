// A rolagem imprime um vaso de perto. No fim, a câmera se afasta e mostra a peça inteira.
import { $ } from '../util.js';
import { ligarImpressora } from '../impressora.js';
import { acompanhar } from '../rolar.js';

const secao = $('#camadas');
const suave = (t) => t * t * (3 - 2 * t);
const entre = (a, b, t) => a + (b - a) * t;
const camera = (parte, longe, aspecto) => {
    const l = suave(longe);
    const largo = aspecto > 1;
    return {
        dist: entre(2.5 * Math.max(1, 0.85 / aspecto), 4.7 * Math.max(1, 0.72 / aspecto), l),
        alvo: entre(parte * 1.4, 0.72, l),
        incl: entre(0.3, 0.34, l),
        x: largo ? 0.46 : 0,
        y: largo ? 0 : -0.24,
    };
};
const maquina = ligarImpressora($('#fatias'), undefined, { manual: true, inicial: 2, camera });
if (!maquina) secao.classList.add('sem');
acompanhar(
    secao,
    (p) => {
        maquina?.imprimir(0.03 + 0.97 * Math.min(1, p / 0.68), Math.max(0, Math.min(1, (p - 0.62) / 0.26)));
        secao.dataset.fase = p < 0.24 ? 0 : p < 0.66 ? 1 : 2;
    },
    $('.preso', secao),
);
