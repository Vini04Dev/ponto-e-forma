// A rolagem imprime um vaso: descer sobe camadas, subir desfaz.
import { $ } from '../util.js';
import { ligarImpressora } from '../impressora.js';
import { acompanhar } from '../rolar.js';

const secao = $('#camadas');
const maquina = ligarImpressora($('#fatias'), undefined, { manual: true, inicial: 2 });
if (!maquina) secao.classList.add('sem');
acompanhar(
    secao,
    (p) => {
        const parte = Math.min(1, p / 0.86);
        maquina?.imprimir(parte);
        secao.dataset.fase = Math.min(3, Math.floor(p * 4));
        $('#camada').textContent = Math.round(parte * 96);
    },
    $('.preso', secao),
);
