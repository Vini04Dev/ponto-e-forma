// Arte de 1080 x 1350 para o Instagram, montada com a foto e os dados da peça.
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

export async function montarArte(peca, endereco) {
    await Promise.all([document.fonts.load('600 80px Montserrat'), document.fonts.load('500 40px Montserrat')]);
    const [foto, marca] = await Promise.all([carregar(endereco), carregar('img/marca.svg')]);
    const c = document.createElement('canvas');
    [c.width, c.height] = [1080, 1350];
    const g = c.getContext('2d');
    g.fillStyle = '#f7efe4';
    g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = '#f6cdb9';
    g.beginPath();
    g.arc(930, 1240, 430, 0, 7);
    g.fill();
    g.save();
    g.beginPath();
    g.roundRect(50, 50, 980, 900, 64);
    g.clip();
    const k = Math.max(980 / foto.naturalWidth, 900 / foto.naturalHeight);
    g.drawImage(foto, 540 - (foto.naturalWidth * k) / 2, 500 - (foto.naturalHeight * k) / 2, foto.naturalWidth * k, foto.naturalHeight * k);
    g.restore();
    g.fillStyle = '#26352a';
    g.letterSpacing = '-2.5px';
    let corpo = 76;
    let linhas;
    do {
        g.font = `600 ${corpo}px Montserrat`;
        linhas = quebrar(g, peca.nome, 940);
        corpo -= 6;
    } while (linhas.length > 2 && corpo > 40);
    const passo = (corpo + 6) * 1.08;
    linhas.forEach((l, i) => g.fillText(l, 66, 1046 + i * passo));
    g.letterSpacing = '0px';
    g.font = '500 40px Montserrat';
    g.fillStyle = '#45573f';
    g.fillText(precoDe(peca), 68, 1046 + (linhas.length - 1) * passo + 74);
    g.drawImage(marca, 62, 1220, 88, 88);
    g.font = '600 34px Montserrat';
    g.fillStyle = '#26352a';
    g.fillText('Ponto & Forma', 172, 1276);
    return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
}
