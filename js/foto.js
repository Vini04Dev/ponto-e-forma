// Ajuste de foto no próprio aparelho: enquadrar, girar, clarear e corrigir a cor.
import { $, html } from './util.js';

const LADO = 1080;

/** Abre qualquer imagem que o navegador entenda, já na posição certa. */
export async function abrirImagem(arquivo) {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.src = url;
    try {
        await img.decode();
    } catch {
        throw new Error('Este arquivo não abriu como foto. Tente outra, em JPG ou PNG.');
    }
    // Uma cópia menor basta para o recorte e não trava o celular com foto de 12 MP.
    const k = Math.min(1, 2200 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return c;
}

/** Curvas por canal que esticam a luz e tiram a cor da lâmpada. */
export function medirLuz(pontos) {
    const h = [0, 1, 2].map(() => new Uint32Array(256));
    const n = pontos.length / 4;
    for (let i = 0; i < pontos.length; i += 4) for (let c = 0; c < 3; c++) h[c][pontos[i + c]]++;
    const corte = (hist, parte) => {
        let soma = 0;
        for (let v = 0; v < 256; v++) if ((soma += hist[v]) >= n * parte) return v;
        return 255;
    };
    const baixo = h.map((x) => corte(x, 0.006));
    const alto = h.map((x) => corte(x, 0.985));
    const [mb, ma] = [Math.min(...baixo), Math.max(...alto)];
    return [0, 1, 2].map((c) => ({
        de: Math.min(60, mb * 0.6 + baixo[c] * 0.4),
        // Só parte da correção de cor: uma foto toda vermelha não pode virar cinza.
        ate: Math.max(150, ma * 0.48 + alto[c] * 0.52),
    }));
}

/** Tabela de 256 valores por canal, com a melhora automática, a luz e o fundo claro. */
export function tabelas(luz, { melhorar, claro, fundo }) {
    const gama = 2 ** (-claro / 55);
    return luz.map(({ de, ate }) =>
        Uint8ClampedArray.from({ length: 256 }, (_, v) => {
            let x = melhorar ? (v - de) / (ate - de) : v / 255;
            x = Math.min(1, Math.max(0, x)) ** gama;
            if (fundo) x = Math.min(1, x + (fundo / 100) * 0.34 * x ** 3);
            return x * 255;
        }),
    );
}

export function aplicar(ctx, lado, curvas) {
    const d = ctx.getImageData(0, 0, lado, lado);
    const p = d.data;
    for (let i = 0; i < p.length; i += 4) {
        p[i] = curvas[0][p[i]];
        p[i + 1] = curvas[1][p[i + 1]];
        p[i + 2] = curvas[2][p[i + 2]];
    }
    ctx.putImageData(d, 0, 0);
}

/** Ajuste sem perguntar nada: recorte no meio, luz e cor corrigidas. */
export function prepararFoto(img) {
    const c = document.createElement('canvas');
    c.width = c.height = LADO;
    const g = c.getContext('2d', { willReadFrequently: true });
    const k = LADO / Math.min(img.width, img.height);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, LADO, LADO);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (LADO - img.width * k) / 2, (LADO - img.height * k) / 2, img.width * k, img.height * k);
    aplicar(g, LADO, tabelas(medirLuz(g.getImageData(0, 0, LADO, LADO).data), { melhorar: true, claro: 0, fundo: 0 }));
    return new Promise((ok, falha) => c.toBlob((b) => (b ? ok(b) : falha(new Error('A foto não pôde ser guardada.'))), 'image/jpeg', 0.84));
}

/** Abre o ajuste num diálogo. Devolve o JPG pronto, ou nada se a pessoa desistir. */
export function ajustarFoto(dialogo, original, titulo = 'Ajustar a foto') {
    let img = original;
    const e = { zoom: 1, x: 0, y: 0, melhorar: true, claro: 0, fundo: 0 };
    let luz;
    dialogo.innerHTML = html`<form class="folha ajuste" method="dialog">
        <h2 id="titulo-foto">${titulo}</h2>
        <div class="quadro"><canvas width="540" height="540" tabindex="0" aria-label="Foto. Arraste para enquadrar; use as setas no teclado."></canvas></div>
        <label class="regua"><span>Aproximar</span><input type="range" name="zoom" min="1" max="4" step="0.01" value="1"></label>
        <label class="regua"><span>Luz</span><input type="range" name="claro" min="-50" max="50" value="0"></label>
        <label class="regua"><span>Clarear fundo</span><input type="range" name="fundo" min="0" max="100" value="0"></label>
        <label class="chave"><input type="checkbox" name="melhorar" checked><span>Corrigir luz e cor sozinho</span></label>
        <p class="acoes"><button class="botao" type="button" id="usar">Usar esta foto</button><button class="botao claro" type="button" id="girar">Girar</button><button class="botao claro" type="button" id="desistir">Descartar</button></p>
    </form>`;
    const tela = $('canvas', dialogo);
    const ctx = tela.getContext('2d', { willReadFrequently: true });
    const enquadrar = (c, lado) => {
        const k = (lado / Math.min(img.width, img.height)) * e.zoom;
        const [sx, sy] = [(img.width * k - lado) / 2, (img.height * k - lado) / 2];
        e.x = Math.max(-1, Math.min(1, e.x));
        e.y = Math.max(-1, Math.min(1, e.y));
        c.fillStyle = '#fff';
        c.fillRect(0, 0, lado, lado);
        c.imageSmoothingQuality = 'high';
        c.drawImage(img, -sx + e.x * sx, -sy + e.y * sy, img.width * k, img.height * k);
    };
    let pedido = 0;
    const desenhar = () => {
        pedido ||= requestAnimationFrame(() => {
            pedido = 0;
            enquadrar(ctx, tela.width);
            luz = medirLuz(ctx.getImageData(0, 0, tela.width, tela.width).data);
            aplicar(ctx, tela.width, tabelas(luz, e));
        });
    };
    /** Anda com a foto em pixels da tela, no máximo até a borda dela. */
    const andar = (dx, dy) => {
        const lado = tela.clientWidth;
        const k = (lado / Math.min(img.width, img.height)) * e.zoom;
        const [sx, sy] = [(img.width * k - lado) / 2, (img.height * k - lado) / 2];
        if (sx > 1) e.x += dx / sx;
        if (sy > 1) e.y += dy / sy;
        desenhar();
    };
    const regua = $('[name=zoom]', dialogo);
    const aproximar = (z) => {
        e.zoom = Math.max(1, Math.min(4, z));
        regua.value = e.zoom;
        desenhar();
    };

    // Um dedo arrasta, dois aproximam.
    const dedos = new Map();
    let vao = 0;
    tela.addEventListener('pointerdown', (ev) => {
        tela.setPointerCapture(ev.pointerId);
        dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
        vao = 0;
    });
    tela.addEventListener('pointermove', (ev) => {
        const antes = dedos.get(ev.pointerId);
        if (!antes) return;
        dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
        andar((ev.clientX - antes[0]) / dedos.size, (ev.clientY - antes[1]) / dedos.size);
        if (dedos.size === 2) {
            const [a, b] = [...dedos.values()];
            const agora = Math.hypot(a[0] - b[0], a[1] - b[1]);
            if (vao) aproximar(e.zoom * (agora / vao));
            vao = agora;
        }
    });
    const soltar = (ev) => {
        dedos.delete(ev.pointerId);
        vao = 0;
    };
    tela.addEventListener('pointerup', soltar);
    tela.addEventListener('pointercancel', soltar);
    tela.addEventListener(
        'wheel',
        (ev) => {
            ev.preventDefault();
            aproximar(e.zoom * (1 - ev.deltaY / 900));
        },
        { passive: false },
    );
    tela.addEventListener('keydown', (ev) => {
        const passo = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[ev.key];
        if (!passo) return;
        ev.preventDefault();
        andar(...passo);
    });
    $('form', dialogo).addEventListener('input', (ev) => {
        const c = ev.target;
        if (c.name === 'zoom') return aproximar(Number(c.value));
        e[c.name] = c.type === 'checkbox' ? c.checked : Number(c.value);
        desenhar();
    });

    return new Promise((ok) => {
        let pronta;
        dialogo.addEventListener('close', () => ok(pronta), { once: true });
        $('#girar', dialogo).addEventListener('click', () => {
            const c = document.createElement('canvas');
            [c.width, c.height] = [img.height, img.width];
            const g = c.getContext('2d');
            g.translate(c.width, 0);
            g.rotate(Math.PI / 2);
            g.drawImage(img, 0, 0);
            img = c;
            [e.x, e.y] = [-e.y, e.x];
            desenhar();
        });
        $('#desistir', dialogo).addEventListener('click', () => dialogo.close());
        $('#usar', dialogo).addEventListener('click', () => {
            const c = document.createElement('canvas');
            c.width = c.height = LADO;
            const g = c.getContext('2d', { willReadFrequently: true });
            enquadrar(g, LADO);
            aplicar(g, LADO, tabelas(luz ?? medirLuz(g.getImageData(0, 0, LADO, LADO).data), e));
            c.toBlob(
                (b) => {
                    pronta = b;
                    dialogo.close();
                },
                'image/jpeg',
                0.84,
            );
        });
        desenhar();
        dialogo.showModal();
    });
}
