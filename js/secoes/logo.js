// A logo grande da abertura encolhe com a rolagem até virar a marca da barra.
import { $ } from '../util.js';

const logo = $('#logo');
const vaga = $('#vaga'); // o lugar dela na barra
const selo = $('#selo'); // o lugar dela na abertura
const miolo = $('.miolo', logo);
const some = logo.querySelectorAll('.dizer, .dentro, .astro');
const aro = $('.aro', logo);
const marca = vaga.parentElement;
const CICLO = 9000;
let ultima = '';
let descanso = 0;

const suave = (t) => t * t * (3 - 2 * t);
const entre = (a, b, t) => a + (b - a) * t;

function pintar() {
    quadro = 0;
    const [v, s, m] = [vaga, selo, marca].map((e) => e.getBoundingClientRect());
    const alto = s.top + s.height / 2 - (v.top + v.height / 2);
    // 0 com a abertura inteira na tela; 1 quando o centro da logo alcança a barra.
    const total = alto + scrollY;
    const p = Math.max(0, Math.min(1, scrollY / total));
    const chave = [p, s.left, s.width, m.left, m.top].map((n) => n.toFixed(4)).join();
    if (chave === ultima) return;
    ultima = chave;
    const e = suave(p);
    const lado = entre(s.width, v.width, e ** 0.8);
    const x = entre(s.left + s.width / 2, v.left + v.width / 2, e) - lado / 2 - m.left;
    const y = v.top + v.height / 2 + (p < 1 ? alto : 0) - lado / 2 - m.top;
    logo.style.width = `${s.width}px`;
    logo.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${(lado / s.width).toFixed(4)})`;
    // O texto miúdo não se lê na barra: sai, e o cubo toma o lugar dele.
    const q = suave(Math.max(0, Math.min(1, (p - 0.45) / 0.5)));
    for (const el of some) el.style.visibility = q > 0.5 ? 'hidden' : '';
    logo.style.setProperty('--miudo', (1 - Math.min(1, q * 2)).toFixed(3));
    miolo.setAttribute('transform', `translate(${entre(0, 500 - 506 * 1.72, q).toFixed(1)} ${entre(0, 520 - 290 * 1.72, q).toFixed(1)}) scale(${entre(1, 1.72, q).toFixed(3)})`);
    aro.setAttribute('stroke-width', entre(26, 44, q).toFixed(1));
    marca.style.setProperty('--nome', Math.max(0, (p - 0.8) / 0.2).toFixed(3));
    descansar(p === 1);
}
/** Já na barra, termina de montar o cubo e para, para não gastar bateria. */
function descansar(sim) {
    if (!sim) {
        clearTimeout(descanso);
        descanso = 0;
        logo.classList.remove('quieta');
    } else if (!descanso) {
        const agora = (logo.querySelector('.desce').getAnimations()[0]?.currentTime ?? 0) % CICLO;
        descanso = setTimeout(() => logo.classList.add('quieta'), (CICLO * 0.76 - agora + CICLO) % CICLO);
    }
}
let quadro = 0;
const pedir = () => (quadro ||= requestAnimationFrame(pintar));
addEventListener('scroll', pedir, { passive: true });
new ResizeObserver(pedir).observe(document.body);
new ResizeObserver(pedir).observe(selo);
pintar();
marca.classList.add('solta');
