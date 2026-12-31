// As cinco peças da publicação fixada: a rolagem desfaz uma e imprime a próxima, de baixo para cima.
import { $, $$, whats } from '../util.js';
import { pronto } from '../loja.js';

const secao = $('#presentes');
const palco = $('.preso', secao);
const tela = $('canvas', secao);
const falas = $$('.falas li', secao);
const nomes = $$('.nomes button', secao);
const pedir = $('#pedir-parecida');
const ultimo = falas.length - 1;
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let atual = -1;
let numero = '';

function mostrar(n) {
    if (n === atual) return;
    atual = n;
    for (const [i, f] of falas.entries()) f.classList.toggle('visivel', i === n);
    for (const [i, b] of nomes.entries()) b.setAttribute('aria-pressed', i === n);
    // Na fileira estreita do celular, o nome da vez fica à vista.
    const b = nomes[n];
    b.parentElement.scrollTo({ left: b.offsetLeft - (b.parentElement.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    pedir.href = numero ? whats(numero, `Oi! Vi no site ${falas[n].dataset.artigo} em 3D e queria fazer um pedido parecido.`) : '#como';
}
mostrar(0);
pronto.then(({ loja }) => {
    numero = loja.whatsapp;
    [pedir.target, pedir.rel] = ['_blank', 'noopener'];
    const n = atual;
    atual = -1;
    mostrar(n);
});
const percurso = () => secao.offsetHeight - palco.offsetHeight - parseFloat(getComputedStyle(secao).paddingBottom);
/** Quanto da seção já passou, em peças: 0 é a primeira, 4 é a última. */
const onde = () => Math.max(0, Math.min(1, -secao.getBoundingClientRect().top / percurso())) * ultimo;
for (const [i, b] of nomes.entries())
    b.addEventListener('click', () => scrollTo({ top: secao.getBoundingClientRect().top + scrollY + (percurso() * i) / ultimo, behavior: calmo.matches ? 'instant' : 'smooth' }));

// A cena só é baixada quando a pessoa está chegando perto.
new IntersectionObserver(
    ([e], olho) => {
        if (!e.isIntersecting) return;
        olho.disconnect();
        import('../cena3d.js').then(({ ligarCena }) => ligarCena({ tela, palco, onde, mostrar, calmo })).catch((erro) => {
            console.warn('A cena 3D não abriu.', erro);
            secao.classList.add('sem');
        });
    },
    { rootMargin: '150% 0px' },
).observe(secao);
