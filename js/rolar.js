// Diz a cada cena quanto dela já passou pela tela, de 0 a 1.
const cenas = new Set();
let quadro = 0;

function medir() {
    quadro = 0;
    for (const c of cenas) {
        const r = c.el.getBoundingClientRect();
        // A altura vem da parte presa, em svh: a barra do Safari não mexe com ela.
        const tela = c.preso?.offsetHeight ?? innerHeight;
        const p = c.preso ? -r.top / (r.height - tela) : (innerHeight - r.top) / (innerHeight + r.height);
        const certo = Math.max(0, Math.min(1, p));
        if (certo === c.p) continue;
        c.p = certo;
        c.fazer(certo);
    }
}
const pedir = () => (quadro ||= requestAnimationFrame(medir));
addEventListener('scroll', pedir, { passive: true });
addEventListener('resize', pedir);

/** `preso` é o filho com position: sticky; sem ele, conta da entrada até a saída da tela. */
export function acompanhar(el, fazer, preso) {
    cenas.add({ el, fazer, preso, p: -1 });
    new ResizeObserver(pedir).observe(el);
    pedir();
}
