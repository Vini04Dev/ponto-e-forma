// Arte para o Instagram, montada com a foto e os dados da peça.
import { precoDe } from './util.js';

const carregar = async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
};

function quebrar(g, texto, largura) {
    const linhas = [''];
    for (const palavra of texto.split(' ')) {
        const teste = `${linhas.at(-1)} ${palavra}`.trim();
        if (g.measureText(teste).width > largura && linhas.at(-1)) linhas.push(palavra);
        else linhas[linhas.length - 1] = teste;
    }
    return linhas;
}

export const FORMATOS = {
    post: { nome: 'Post', altura: 1350 },
    story: { nome: 'Story', altura: 1920 },
    quadrado: { nome: 'Quadrado', altura: 1080 },
};
export const TEMAS = [
    { nome: 'Creme', fundo: '#f7efe4', bola: '#f6cdb9', tinta: '#26352a', apoio: '#45573f' },
    { nome: 'Verde', fundo: '#26352a', bola: '#45573f', tinta: '#f7efe4', apoio: '#eeb09a' },
    { nome: 'Pêssego', fundo: '#f6cdb9', bola: '#eeb09a', tinta: '#26352a', apoio: '#7d2f1c' },
    { nome: 'Foto inteira', inteira: true, fundo: '#1c261f', tinta: '#ffffff', apoio: '#f6cdb9' },
];

/** Pinta a arte num canvas novo. `frase` é uma linha curta acima do nome, opcional. */
export async function montarArte(peca, endereco, { formato = 'post', tema = 0, preco = true, frase = '' } = {}) {
    await Promise.all([document.fonts.load('600 80px Montserrat'), document.fonts.load('500 40px Montserrat')]);
    const [foto, marca] = await Promise.all([carregar(endereco), carregar('img/marca.svg')]);
    const L = 1080;
    const A = FORMATOS[formato].altura;
    const t = TEMAS[tema];
    const c = document.createElement('canvas');
    [c.width, c.height] = [L, A];
    const g = c.getContext('2d');
    g.fillStyle = t.fundo;
    g.fillRect(0, 0, L, A);

    // O texto é medido primeiro: a foto fica com o que sobrar.
    g.letterSpacing = '-2.5px';
    let corpo = formato === 'story' ? 92 : 76;
    let linhas;
    do {
        corpo -= 4;
        g.font = `600 ${corpo}px Montserrat`;
        linhas = quebrar(g, peca.nome, L - 140);
    } while (linhas.length > 2 && corpo > 40);
    const passo = corpo * 1.08;
    const margem = formato === 'story' ? 190 : 50; // o Instagram cobre o topo e o pé do story
    const pe = A - margem - 88;
    const alturaTexto = (frase ? 58 : 0) + linhas.length * passo + (preco ? 66 : 0);
    const topoTexto = pe - 44 - alturaTexto;

    const [x, y, l, a, r] = t.inteira ? [0, 0, L, A, 0] : [50, margem, L - 100, topoTexto - 44 - margem, 64];
    if (!t.inteira) {
        g.fillStyle = t.bola;
        g.beginPath();
        g.arc(930, A - 110, 430, 0, 7);
        g.fill();
    }
    g.save();
    g.beginPath();
    g.roundRect(x, y, l, a, r);
    g.clip();
    const k = Math.max(l / foto.naturalWidth, a / foto.naturalHeight);
    g.imageSmoothingQuality = 'high';
    g.drawImage(foto, x + (l - foto.naturalWidth * k) / 2, y + (a - foto.naturalHeight * k) / 2, foto.naturalWidth * k, foto.naturalHeight * k);
    g.restore();
    if (t.inteira) {
        const sombra = g.createLinearGradient(0, topoTexto - 320, 0, A);
        sombra.addColorStop(0, 'rgb(20 28 22 / 0)');
        sombra.addColorStop(0.45, 'rgb(20 28 22 / .72)');
        sombra.addColorStop(1, 'rgb(20 28 22 / .94)');
        g.fillStyle = sombra;
        g.fillRect(0, topoTexto - 320, L, A);
    }

    let base = topoTexto;
    if (frase) {
        g.letterSpacing = '0px';
        g.font = '600 38px Montserrat';
        g.fillStyle = t.apoio;
        g.fillText(frase, 68, base + 36, L - 136);
        base += 58;
    }
    g.letterSpacing = '-2.5px';
    g.font = `600 ${corpo}px Montserrat`;
    g.fillStyle = t.tinta;
    linhas.forEach((linha, i) => g.fillText(linha, 66, base + corpo * 0.86 + i * passo));
    g.letterSpacing = '0px';
    if (preco) {
        g.font = '500 40px Montserrat';
        g.fillStyle = t.apoio;
        g.fillText(precoDe(peca), 68, base + linhas.length * passo + 44);
    }
    g.drawImage(marca, 62, pe, 88, 88);
    g.font = '600 34px Montserrat';
    g.fillStyle = t.tinta;
    g.fillText('Ponto & Forma', 172, pe + 56);
    return c;
}

export const paraArquivo = (canvas, nome) => new Promise((ok) => canvas.toBlob((b) => ok(new File([b], nome, { type: 'image/jpeg' })), 'image/jpeg', 0.92));
