// Os ícones das categorias, desenhados no mesmo traço da logo. `cheio` é a parte colorida.
import { html, simples } from './util.js';

const TRACOS = {
    tudo: html`<path class="cheio" d="M24 24l14-8v16l-14 8z"/><path d="M24 8l14 8v16l-14 8-14-8V16zM10 16l14 8 14-8M24 24v16"/>`,
    natal: html`<path class="cheio" d="M15.5 26h17L39 36H9z"/><path d="M24 6l8 10.5h-3.5L35 26h-3l7 10H9l7-10h-3l6.5-9.5H16zM24 36v6"/>`,
    cozinha: html`<path class="cheio" d="M10 21h28v11a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z"/><path d="M10 21h28v11a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6zM12.5 21c.8-5.5 5.5-8 11.5-8s10.700 2.5 11.5 8M24 13V9.5M10 26H6M38 26h4"/>`,
    personalizados: html`<g transform="rotate(-10 24 24)"><rect class="cheio" x="17" y="20" width="26" height="18" rx="6"/><circle cx="12" cy="15" r="7"/><rect x="17" y="20" width="26" height="18" rx="6"/><path d="M26 33.5l4-9.5 4 9.5M27.400 30.5h5.200"/></g>`,
    organizacao: html`<path class="cheio" d="M8 24h16v14H12a4 4 0 0 1-4-4z"/><rect x="8" y="10" width="32" height="28" rx="4"/><path d="M8 24h32M24 24v14M20.5 17h7M14.5 31h3M30.5 31h3"/>`,
    leitura: html`<path class="cheio" d="M29.5 11.5V24l3.5-3 3.5 3V10.200z"/><path d="M24 14.5c-4-3-9-4.5-16-4.5v24c7 0 12 1.5 16 4.5 4-3 9-4.5 16-4.5V10c-7 0-12 1.5-16 4.5zM24 14.5v24M29.5 11.5V24l3.5-3 3.5 3V10.200"/>`,
    criancas: html`<ellipse class="cheio" cx="24" cy="31" rx="6.5" ry="5"/><path d="M12.200 19.800a5.5 5.5 0 1 1 6.600-6.600M29.200 13.200a5.5 5.5 0 1 1 6.600 6.600"/><circle cx="24" cy="26" r="14"/><path d="M18.5 23v.1M29.5 23v.1M24 29v2.5M21.5 32.5c1.5 1.200 3.5 1.200 5 0"/>`,
    casa: html`<path class="cheio" d="M20 28h8v11h-8z"/><path d="M7 23L24 9l17 14M12 19.5V39h24V19.5M20 39V28h8v11"/>`,
    presente: html`<path class="cheio" d="M20.5 18h7v21h-7z"/><path d="M8 18h32v7H8zM11 25v14h26V25M20.5 18v21M27.5 18v21M24 18c-9 0-10-9-5-9 3.5 0 5 5 5 9zM24 18c9 0 10-9 5-9-3.5 0-5 5-5 9z"/>`,
    outra: html`<path class="cheio" d="M24 24l16 2-14 14z"/><path d="M8 11a3 3 0 0 1 3-3h12l17 17a3 3 0 0 1 0 4L29 40a3 3 0 0 1-4 0L8 23zM16 16v.1"/>`,
};
/** Categoria nova criada no painel também acha o seu desenho pela palavra. */
const PALAVRAS = [
    [/natal/, 'natal'],
    [/cozinh|mesa|bar\b/, 'cozinha'],
    [/personaliz|nome|chaveir/, 'personalizados'],
    [/organiz|escrit|suport/, 'organizacao'],
    [/leitur|livr|marcador/, 'leitura'],
    [/crianc|infanti|brinqued|bebe/, 'criancas'],
    [/decor|casa|jardim/, 'casa'],
    [/present|lembran|festa/, 'presente'],
];
export function icone(categoria) {
    const nome = simples(categoria);
    const chave = nome ? (PALAVRAS.find(([p]) => p.test(nome))?.[1] ?? 'outra') : 'tudo';
    return html`<svg viewBox="0 0 48 48" aria-hidden="true">${TRACOS[chave]}</svg>`;
}
