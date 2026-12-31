// O movimento da logo: o bico imprime o cubo uma vez e depois só o anel gira em volta dele.
// A cada dez voltas o cubo é impresso de novo.
const TAU = Math.PI * 2;
const VOLTA = 5200; // ms
const VOLTAS = 10;
const IMPRIME = 4600;
const DESFAZ = 1100;
// A elipse do anel, inclinada, e o trecho dela que o traço ocupa na logo
const [CX, CY, A, B, G] = [514, 342, 192, 72, (-24 * Math.PI) / 180];
const [INICIO, TRECHO] = [(218 * Math.PI) / 180, (290 * Math.PI) / 180];
const PONTOS = 84;

const limite = (t) => Math.max(0, Math.min(1, t));
const suave = (t) => {
    const x = limite(t);
    return x * x * x * (x * (x * 6 - 15) + 10);
};

/** Contorno de um pedaço do anel. Ele engrossa no meio do traço e quando passa na frente. */
function pedaco(de, ate, giro, arco, folga) {
    const ida = [];
    const volta = [];
    const n = Math.max(2, Math.ceil(PONTOS * (ate - de)));
    for (let i = 0; i <= n; i++) {
        const f = de + ((ate - de) * i) / n;
        const t = INICIO - TRECHO * f - giro;
        const [c, s] = [Math.cos(t), Math.sin(t)];
        const [x, y] = [A * c, B * s];
        const [dx, dy] = [A * s, -B * c];
        const d = Math.hypot(dx, dy);
        const w = (Math.max(0, Math.sin(Math.PI * limite(f / arco))) ** 0.62 * (21 + 4 * s) + folga) / 2;
        for (const [lista, k] of [[ida, w], [volta, -w]]) {
            const [px, py] = [x - (dy / d) * k, y + (dx / d) * k];
            lista.push(`${(CX + px * Math.cos(G) - py * Math.sin(G)).toFixed(1)} ${(CY + px * Math.sin(G) + py * Math.cos(G)).toFixed(1)}`);
        }
    }
    return `M${ida.join('L')}L${volta.reverse().join('L')}Z`;
}

/** Divide o traço onde ele cruza os lados: metade passa na frente do cubo, metade atrás. */
export function anel(giro, arco = 1) {
    const r = { tras: '', frente: '', vao: '' };
    if (arco < 0.01) return r;
    const cortes = [0];
    const t = (f) => INICIO - TRECHO * f - giro;
    for (let k = Math.floor(t(0) / Math.PI); k * Math.PI > t(arco); k--) {
        const f = (INICIO - giro - k * Math.PI) / TRECHO;
        if (f > 0.001 && f < arco - 0.001) cortes.push(f);
    }
    cortes.push(arco);
    for (let i = 1; i < cortes.length; i++) {
        const [de, ate] = [cortes[i - 1], cortes[i]];
        if (Math.sin(t((de + ate) / 2)) > 0) {
            r.frente += pedaco(de, ate, giro, arco, 0);
            r.vao += pedaco(de, ate, giro, arco, 17);
        } else r.tras += pedaco(de, ate, giro, arco, 0);
    }
    return r;
}

export function animar(logo) {
    const um = (s) => logo.querySelector(s);
    const [tras, vao, frente, tampa, fio] = ['.tras', '.vao', '.frente', '.desce', '.fio'].map(um);
    const lados = logo.querySelectorAll('.cresce');
    const cabecas = logo.querySelectorAll('.cabeca');
    const astros = logo.querySelectorAll('.astro');
    const calmo = matchMedia('(prefers-reduced-motion: reduce)');

    function pintar({ cubo, bico = 0, giro, arco, tempo }) {
        for (const l of lados) l.style.transform = `scaleY(${Math.max(0.001, cubo).toFixed(4)})`;
        tampa.style.transform = `translateY(${(121 * (1 - cubo)).toFixed(2)}px)`;
        fio.style.transform = `scaleY(${(1 + 2.6 * (1 - cubo)).toFixed(4)})`;
        for (const c of cabecas) c.style.transform = `translateX(${bico.toFixed(2)}px)`;
        const p = anel(giro, arco);
        tras.setAttribute('d', p.tras);
        vao.setAttribute('d', p.vao);
        frente.setAttribute('d', p.frente);
        for (const [i, a] of astros.entries()) a.style.transform = `scale(${(0.9 + 0.13 * Math.sin((tempo / VOLTA) * TAU + i * 2.2)).toFixed(3)})`;
    }

    let fase = 'imprime';
    let t = -350;
    let tempo = 0;
    let giro = 0;
    let arco = 0;
    let antes = 0;
    let quadro = 0;
    let parar = false;

    function andar(agora) {
        quadro = 0;
        const dt = antes ? Math.min(agora - antes, 50) : 16;
        antes = agora;
        t += dt;
        tempo += dt;
        let [cubo, bico] = [1, 0];
        if (fase === 'imprime') {
            const u = limite(t / IMPRIME);
            cubo = suave(u / 0.92) * 0.35 + limite(u / 0.92) * 0.65;
            // O vaivém nasce e morre devagar, sem tranco nas pontas.
            bico = -56 * Math.sin((u * IMPRIME * TAU) / 1150) * suave(u * 7) * suave((1 - u) * 6);
            if (u === 1) [fase, t] = ['gira', 0];
        } else if (fase === 'desfaz') {
            cubo = 1 - suave(t / DESFAZ);
            if (t >= DESFAZ) [fase, t, giro] = ['imprime', 0, 0];
        }
        if (fase === 'gira') {
            arco = suave(t / 1300);
            const passo = (TAU * dt) / VOLTA;
            // Na barra, ele para na posição do desenho original.
            if (parar && arco === 1 && giro % TAU + passo >= TAU) {
                giro = 0;
                antes = 0;
                return pintar({ cubo: 1, giro, arco, tempo });
            }
            giro += passo * suave(t / 1600);
            if (giro >= TAU * VOLTAS) [fase, t] = ['desfaz', 0];
        } else if (fase === 'desfaz') {
            arco = 1 - suave(t / (DESFAZ * 0.8));
            giro += (TAU * dt) / VOLTA;
        } else arco = 0;
        pintar({ cubo, bico, giro, arco, tempo });
        quadro = requestAnimationFrame(andar);
    }
    const seguir = () => {
        if (calmo.matches) pintar({ cubo: 1, giro: 0, arco: 1, tempo: 0 });
        else quadro ||= requestAnimationFrame(andar);
    };
    seguir();
    return {
        /** Pequena na barra, a logo termina a volta e descansa, para não gastar bateria. */
        descansar(sim) {
            if (parar === sim) return;
            parar = sim;
            if (!sim) seguir();
        },
    };
}
