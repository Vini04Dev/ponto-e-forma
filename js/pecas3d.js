// As cinco peças da publicação fixada no perfil, modeladas por código.
// Cada função devolve um grupo com a base em y = 0. `solto` são partes que não são impressas (as canetas).
import * as T from '../vendor/three.min.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const TAU = Math.PI * 2;

/** Triângulos soltos, sem vértice compartilhado: cada face fica plana e bem marcada. */
function facetas(tris) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(tris.flat(2)), 3));
    g.computeVertexNormals();
    return g;
}

export function criarPecas(material) {
    const mats = new Map();
    const mat = (cor, op) => {
        const k = cor + JSON.stringify(op ?? '');
        if (!mats.has(k)) mats.set(k, material(cor, op));
        return mats.get(k);
    };
    const por = (pai, geo, cor, [x, y, z] = [0, 0, 0], op) => {
        const m = new T.Mesh(geo, mat(cor, op));
        m.position.set(x, y, z);
        m.castShadow = m.receiveShadow = true;
        pai.add(m);
        return m;
    };
    const extrudar = (forma, depth, b = 0.018) => new T.ExtrudeGeometry(forma, { depth: depth - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 28 }).translate(0, 0, b);
    /** Troca a cor da peça. Cada tinta diz a cor de fábrica e como a cor nova chega nela. */
    const tinta = (cor, op, conta = (c) => c) => {
        const m = mat(cor, op);
        const original = m.color.clone();
        return (nova) => ({ material: m, alvo: nova ? conta(new T.Color(nova)) : original });
    };
    const mais = (alvo, k) => (c) => c.lerp(new T.Color(alvo), k);
    /** Caixa de cantos arredondados, com a base em y = 0. */
    const caixa = (l, a, p, r = 0.03) => {
        const s = new T.Shape();
        const [x, z] = [l / 2 - r, p / 2 - r];
        s.moveTo(-x, -z).lineTo(x, -z).lineTo(x, z).lineTo(-x, z).closePath();
        return new T.ExtrudeGeometry(s, { depth: a - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 5, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, r, 0);
    };
    const coracao = (t) => {
        const s = new T.Shape();
        for (let i = 0; i <= 60; i++) {
            const a = (i / 60) * TAU;
            const x = (16 * Math.sin(a) ** 3 * t) / 32;
            const y = ((13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * t) / 32;
            i ? s.lineTo(x, y) : s.moveTo(x, y);
        }
        return s;
    };

    function portaCanetas() {
        const g = new T.Group();
        const [N, R, A] = [13, 8, 1.12];
        const cor = '#7d9b70';
        const p = (i, l) => {
            const a = ((i + (l % 2) / 2) / N) * TAU;
            const r = 0.46 + 0.035 * Math.sin((l / R) * Math.PI);
            return [Math.cos(a) * r, 0.03 + (l / R) * (A - 0.08), Math.sin(a) * r];
        };
        const tris = [];
        for (let l = 0; l < R; l++)
            for (let i = 0; i < N; i++) {
                const d = l % 2;
                tris.push([p(i, l), p(i + d, l + 1), p(i + 1, l)], [p(i + 1, l), p(i + d, l + 1), p(i + 1 + d, l + 1)]);
            }
        por(g, facetas(tris), cor);
        // Boca, parede de dentro e fundo
        const perfil = [[0, 0.02], [0.45, 0.02], [0.47, 0.05], [0.44, 0.05]];
        const borda = [[0.44, A - 0.07], [0.475, A - 0.06], [0.48, A - 0.01], [0.465, A], [0.405, A], [0.395, A - 0.02], [0.395, 0.1], [0, 0.1]];
        const giro = (pts) => {
            const t = [];
            for (let i = 0; i < 64; i++) {
                const [a, b] = [(i / 64) * TAU, ((i + 1) / 64) * TAU];
                const q = ([r, y], an) => [Math.cos(an) * r, y, Math.sin(an) * r];
                for (let k = 0; k < pts.length - 1; k++) t.push([q(pts[k], a), q(pts[k + 1], a), q(pts[k], b)], [q(pts[k], b), q(pts[k + 1], a), q(pts[k + 1], b)]);
            }
            return facetas(t);
        };
        por(g, giro(perfil), cor);
        por(g, giro(borda), cor);
        const solto = new T.Group();
        for (const [x, z, ix, iz, alto, c, metal] of [[-0.2, 0.1, 0.16, -0.1, 1.5, '#c98a63', 1], [0.02, -0.14, -0.02, 0.12, 1.56, '#f6f2ea'], [0.2, 0.06, -0.13, -0.06, 1.46, '#2f5a45'], [-0.04, 0.2, 0.06, -0.14, 1.36, '#eaa48e'], [0.17, -0.16, -0.2, 0.12, 1.4, '#c98a63', 1]]) {
            const caneta = new T.Group();
            const op = metal ? { roughness: 0.32, metalness: 0.55, liso: true } : { roughness: 0.35, liso: true };
            por(caneta, new T.CylinderGeometry(0.047, 0.047, alto - 0.2, 24), c, [0, (alto - 0.2) / 2, 0], op);
            por(caneta, new T.CylinderGeometry(0.036, 0.047, 0.06, 24), c, [0, alto - 0.17, 0], op);
            por(caneta, new T.CylinderGeometry(0.02, 0.02, 0.1, 16), '#d8b59a', [0, alto - 0.1, 0], { roughness: 0.3, metalness: 0.6, liso: true });
            por(caneta, new T.BoxGeometry(0.022, 0.34, 0.016), c, [0, alto - 0.36, 0.062], op);
            // Encosta na boca do copo e aponta para fora
            caneta.position.set(-x * 0.7, 0.12, -z * 0.7);
            caneta.rotation.set(z * 1.35, 0, -x * 1.35);
            solto.add(caneta);
        }
        g.add(solto);
        return { grupo: g, altura: A, solto, tintas: [tinta(cor)] };
    }

    function gatinho() {
        const g = new T.Group();
        const creme = '#f3e2cd';
        const min = (a, b, k) => {
            const h = Math.max(k - Math.abs(a - b), 0) / k;
            return Math.min(a, b) - (h * h * k) / 4;
        };
        const bola = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
        const ovo = (x, y, z, cx, cy, cz, a, b, c) => {
            const [X, Y, Z] = [(x - cx) / a, (y - cy) / b, (z - cz) / c];
            const k = Math.hypot(X, Y, Z);
            const q = Math.hypot(X / a, Y / b, Z / c);
            return q ? (k * (k - 1)) / q : -Math.min(a, b, c);
        };
        const gota = (x, y, z, a, b, ra, rb) => {
            const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
            const h = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
            return Math.hypot(x - a[0] - d[0] * h, y - a[1] - d[1] * h, z - a[2] - d[2] * h) - ra - (rb - ra) * h;
        };
        // O rabo sai de trás, encosta no chão e sobe em curva ao lado do corpo.
        const curva = new T.CatmullRomCurve3([V(0.12, 0.13, -0.22), V(0.34, 0.095, -0.25), V(0.52, 0.13, -0.2), V(0.605, 0.29, -0.15), V(0.555, 0.46, -0.13), V(0.53, 0.6, -0.12), V(0.6, 0.71, -0.11)]).getSpacedPoints(22).map((p) => p.toArray());
        const grosso = (i) => 0.086 - 0.022 * (i / 22);
        const rabo = (x, y, z) => {
            let d = 9;
            for (let i = 0; i < 22; i++) d = Math.min(d, gota(x, y, z, curva[i], curva[i + 1], grosso(i), grosso(i + 1)));
            return d;
        };
        const forma = (x0, y, z) => {
            const x = Math.abs(x0);
            let d = ovo(x, y, z, 0, 0.36, -0.04, 0.36, 0.44, 0.33);
            d = min(d, ovo(x, y, z, 0, 0.62, 0.04, 0.23, 0.28, 0.22), 0.12);
            d = min(d, ovo(x, y, z, 0.27, 0.19, 0.04, 0.17, 0.2, 0.24), 0.07);
            d = min(d, gota(x, y, z, [0.115, 0.5, 0.2], [0.12, 0.09, 0.3], 0.1, 0.088), 0.06);
            d = min(d, ovo(x, y, z, 0.12, 0.065, 0.35, 0.1, 0.075, 0.12), 0.04);
            d = min(d, ovo(x, y, z, 0.31, 0.06, 0.26, 0.095, 0.07, 0.13), 0.04);
            if (x0 > 0.05) d = min(d, rabo(x0, y, z), 0.07);
            // Cabeça, bochechas e orelhas
            let c = ovo(x, y, z, 0, 1.03, 0.05, 0.4, 0.335, 0.33);
            c = min(c, ovo(x, y, z, 0.2, 0.93, 0.13, 0.215, 0.18, 0.2), 0.1);
            c = min(c, ovo(x, y, z, 0, 0.93, 0.32, 0.11, 0.065, 0.06), 0.1);
            c = min(c, gota(x, y, z * 1.7, [0.215, 1.15, 0.05], [0.318, 1.475, 0.05], 0.18, 0.028) * 0.75, 0.05);
            d = min(d, c, 0.07);
            return Math.max(d, -y);
        };
        const P = 0.021;
        const [x0, y0, z0] = [-0.62, -0.05, -0.48];
        const [nx, ny, nz] = [66, 77, 48];
        const campo = new Float32Array(nx * ny * nz);
        const id = (i, j, k) => i + nx * (j + ny * k);
        for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) campo[id(i, j, k)] = forma(x0 + i * P, y0 + j * P, z0 + k * P);
        // Surface nets: um vértice por célula cortada pela superfície
        const vert = new Int32Array(campo.length).fill(-1);
        const pos = [];
        const idx = [];
        const cantos = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]);
        const arestas = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
        for (let k = 0; k < nz - 1; k++)
            for (let j = 0; j < ny - 1; j++)
                for (let i = 0; i < nx - 1; i++) {
                    const v = cantos.map(([a, b, c]) => campo[id(i + a, j + b, k + c)]);
                    let n = 0;
                    const m = [0, 0, 0];
                    for (const [a, b] of arestas) {
                        if (v[a] < 0 === v[b] < 0) continue;
                        const t = v[a] / (v[a] - v[b]);
                        for (let e = 0; e < 3; e++) m[e] += cantos[a][e] + (cantos[b][e] - cantos[a][e]) * t;
                        n++;
                    }
                    if (!n) continue;
                    vert[id(i, j, k)] = pos.length / 3;
                    pos.push(x0 + (i + m[0] / n) * P, y0 + (j + m[1] / n) * P, z0 + (k + m[2] / n) * P);
                }
        for (let k = 1; k < nz - 1; k++)
            for (let j = 1; j < ny - 1; j++)
                for (let i = 1; i < nx - 1; i++) {
                    const a = campo[id(i, j, k)] < 0;
                    for (const [b, q] of [
                        [campo[id(i + 1, j, k)] < 0, [id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k)]],
                        [campo[id(i, j + 1, k)] < 0, [id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1)]],
                        [campo[id(i, j, k + 1)] < 0, [id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k)]],
                    ]) {
                        if (a === b) continue;
                        const w = q.map((c) => vert[c]);
                        if (a) idx.push(w[0], w[1], w[2], w[0], w[2], w[3]);
                        else idx.push(w[0], w[2], w[1], w[0], w[3], w[2]);
                    }
                }
        const nor = new Float32Array(pos.length);
        const cores = new Float32Array(pos.length);
        // As cores dos vértices multiplicam a da peça, que assim pode mudar inteira.
        const [base, rosa] = [new T.Color(1, 1, 1), new T.Color(0.97, 0.6, 0.55)];
        const c = new T.Color();
        for (let i = 0; i < pos.length; i += 3) {
            const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
            const e = 0.006;
            const n = V(forma(x + e, y, z) - forma(x - e, y, z), forma(x, y + e, z) - forma(x, y - e, z), forma(x, y, z + e) - forma(x, y, z - e)).normalize();
            nor.set([n.x, n.y, n.z], i);
            const orelha = n.z > 0.2 && z > 0.05 && gota(Math.abs(x), y, 0, [0.262, 1.31, 0], [0.312, 1.42, 0], 0.056, 0.014) < 0;
            c.copy(orelha ? rosa : base);
            cores.set([c.r, c.g, c.b], i);
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
        geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
        geo.setAttribute('color', new T.BufferAttribute(cores, 3));
        geo.setIndex(idx);
        por(g, geo, creme, undefined, { vertexColors: true });
        // Rosto: traços que encostam na superfície
        const frente = (x, y) => {
            let z = 0.7;
            for (let i = 0; i < 60; i++) {
                const d = forma(x, y, z);
                if (d < 0.0012) break;
                z -= d * 0.7;
            }
            return V(x, y, z);
        };
        const traco = (pts, r, cor) => por(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y]) => frente(x, y))), 28, r, 8), cor, undefined, { liso: true });
        const arco = (cx, cy, l, a, n = 9) => Array.from({ length: n }, (_, i) => [cx + l * Math.cos(Math.PI * (i / (n - 1))), cy + a * Math.sin(Math.PI * (i / (n - 1)))]);
        for (const s of [-1, 1]) {
            traco(arco(s * 0.175, 1.0, 0.072, 0.05), 0.0095, '#3b332c');
            traco(arco(s * 0.034, 0.912, 0.034, -0.03), 0.007, '#3b332c');
            traco([[s * 0.27, 0.955], [s * 0.32, 0.965], [s * 0.365, 0.975]], 0.005, '#3b332c');
            traco([[s * 0.27, 0.915], [s * 0.32, 0.912], [s * 0.37, 0.91]], 0.005, '#3b332c');
        }
        const nariz = por(g, new T.SphereGeometry(0.024, 20, 14), '#e79a86', undefined, { liso: true });
        nariz.position.copy(frente(0, 0.95));
        nariz.scale.set(1.2, 0.8, 0.7);
        const peito = frente(0, 0.6);
        const c3 = por(g, extrudar(coracao(0.13), 0.05, 0.016), '#eaa48e', undefined, {});
        c3.position.set(0, 0.6, peito.z - 0.018);
        c3.rotation.x = -0.25;
        const tracos = (c) => new T.Color(c.r + c.g + c.b < 0.25 ? '#f3e2cd' : '#3b332c');
        return { grupo: g, altura: 1.5, tintas: [tinta(creme, { vertexColors: true }), tinta('#3b332c', { liso: true }, tracos)] };
    }

    function casinha() {
        const g = new T.Group();
        const [cor, escuro] = ['#86a576', '#7a996b'];
        const [L, parede, pico, F] = [0.98, 0.6, 1.06, 0.72];
        const contorno = (s, m = 0) => s.moveTo(-L / 2 + m, 0.06).lineTo(L / 2 - m, 0.06).lineTo(L / 2 - m, parede).lineTo(0, pico - m).lineTo(-L / 2 + m, parede).closePath();
        const frente = new T.Shape();
        contorno(frente);
        const janela = (P, cx, l, y, a) => {
            const p = new P();
            p.moveTo(cx - l, y).lineTo(cx + l, y).lineTo(cx + l, y + a).absarc(cx, y + a, l, 0, Math.PI, false).lineTo(cx - l, y);
            return p;
        };
        const JANELAS = [-0.225, 0.225];
        for (const x of JANELAS) frente.holes.push(janela(T.Path, x, 0.125, 0.19, 0.2));
        const furo = new T.Path();
        const pts = coracao(0.21).getPoints(4);
        pts.forEach((p, i) => (i ? furo.lineTo(p.x, p.y + 0.735) : furo.moveTo(p.x, p.y + 0.735)));
        frente.holes.push(furo);
        por(g, extrudar(frente, 0.09, 0.012), cor, [0, 0, F / 2 - 0.09]);
        const corpo = new T.Shape();
        contorno(corpo, 0.004);
        por(g, extrudar(corpo, F - 0.09, 0), cor, [0, 0, -F / 2]);
        const fundo = new T.Shape();
        contorno(fundo, 0.05);
        por(g, extrudar(fundo, 0.004, 0), '#2c3a2b', [0, 0, F / 2 - 0.0895], { liso: true });
        for (const x of JANELAS) {
            const m = janela(T.Shape, x, 0.158, 0.157, 0.233);
            m.holes.push(janela(T.Path, x, 0.118, 0.197, 0.193));
            por(g, extrudar(m, 0.05, 0.01), escuro, [0, 0, F / 2 - 0.012]);
            por(g, new T.BoxGeometry(0.026, 0.34, 0.04), escuro, [x, 0.36, F / 2 - 0.02]);
            por(g, new T.BoxGeometry(0.25, 0.026, 0.04), escuro, [x, 0.35, F / 2 - 0.02]);
        }
        // Telhado: duas abas que se encontram no pico
        const incl = Math.atan2(pico - parede, L / 2);
        const aba = new T.Shape();
        const [cx, cy, e] = [L / 2 + 0.1, parede - 0.1 * Math.tan(incl), 0.095];
        aba.moveTo(-cx, cy).lineTo(0, pico).lineTo(cx, cy).lineTo(cx + e * Math.sin(incl) * 0.6, cy + e * 0.75).lineTo(0, pico + e / Math.cos(incl)).lineTo(-cx - e * Math.sin(incl) * 0.6, cy + e * 0.75).closePath();
        por(g, extrudar(aba, F + 0.16, 0.014), escuro, [0, 0, -(F + 0.16) / 2]);
        por(g, caixa(0.17, 0.42, 0.17, 0.012), cor, [0.29, 0.82, -0.08]);
        por(g, caixa(0.23, 0.075, 0.23, 0.016), escuro, [0.29, 1.22, -0.08]);
        por(g, caixa(L + 0.09, 0.075, F + 0.09, 0.02), escuro);
        return { grupo: g, altura: 1.3, tintas: [tinta(cor), tinta(escuro, undefined, mais('#1d2620', 0.12))] };
    }

    function arvore() {
        const g = new T.Group();
        const cor = '#4c6b46';
        const N = 26;
        const ANDARES = 7;
        const tris = [];
        for (let a = 0; a < ANDARES; a++) {
            const f = a / (ANDARES - 1);
            const y0 = 0.05 + 1.12 * f ** 0.94;
            const y1 = y0 + 0.34 - 0.1 * f;
            const R = 0.52 - 0.39 * f;
            const r = R * 0.34;
            const n = Math.round(N - 8 * f);
            // Pregas: a borda de baixo entra e sai, com a ponta mais comprida
            const baixo = (i) => {
                const [an, fora] = [((i + a * 0.5) / (2 * n)) * TAU, i % 2 === 0];
                const q = fora ? R : R * 0.84;
                return [Math.cos(an) * q, y0 + (fora ? 0 : 0.03), Math.sin(an) * q];
            };
            const cima = (i) => {
                const an = ((i + a * 0.5) / (2 * n)) * TAU;
                const q = i % 2 === 0 ? r : r * 0.8;
                return [Math.cos(an) * q, y1, Math.sin(an) * q];
            };
            for (let i = 0; i < 2 * n; i++) {
                tris.push([baixo(i), cima(i), baixo(i + 1)], [baixo(i + 1), cima(i), cima(i + 1)]);
                tris.push([baixo(i + 1), [0, y0 + 0.1, 0], baixo(i)], [cima(i), [0, y1, 0], cima(i + 1)]);
            }
        }
        por(g, facetas(tris), cor);
        por(g, new T.CylinderGeometry(0.1, 0.12, 0.12, 32), cor, [0, 0.06, 0]);
        const ponta = (i) => {
            const an = (i / 10) * TAU + Math.PI / 2;
            const q = i % 2 ? 0.085 : 0.2;
            return [Math.cos(an) * q, 1.5 + Math.sin(an) * q, 0];
        };
        const estrela = [];
        for (let i = 0; i < 10; i++) for (const s of [1, -1]) estrela.push(s > 0 ? [[0, 1.5, 0.07], ponta(i), ponta(i + 1)] : [[0, 1.5, -0.07], ponta(i + 1), ponta(i)]);
        por(g, facetas(estrela), '#7f9a63');
        return { grupo: g, altura: 1.72, tintas: [tinta(cor)] };
    }

    function presente() {
        const g = new T.Group();
        const [rosa, fita] = ['#efa9a0', '#f4bcb2'];
        por(g, caixa(0.94, 0.68, 0.94, 0.025), rosa);
        por(g, caixa(1.06, 0.2, 1.06, 0.03), rosa, [0, 0.62, 0]);
        por(g, caixa(0.17, 0.69, 0.985, 0.012), fita);
        por(g, caixa(0.985, 0.69, 0.17, 0.012), fita);
        por(g, caixa(0.17, 0.215, 1.105, 0.012), fita, [0, 0.617, 0]);
        por(g, caixa(1.105, 0.215, 0.17, 0.012), fita, [0, 0.617, 0]);
        // Laço: uma fita larga que segue uma alça
        const fitaEm = (pts, larg, esp, fechaPonta) => {
            const c = new T.CatmullRomCurve3(pts.map((p) => V(...p)));
            const N = 56;
            const pos = [];
            for (let i = 0; i <= N; i++) {
                const t = i / N;
                const p = c.getPointAt(t);
                const tg = c.getTangentAt(t);
                const n = V(-tg.y, tg.x, 0).normalize();
                const l = fechaPonta(t) * larg;
                for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push([p.x + n.x * b * esp, p.y + n.y * b * esp, p.z + (a * l) / 2]);
            }
            const t = [];
            for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) {
                const [a, b, c2, d] = [i * 4 + k, i * 4 + ((k + 1) % 4), (i + 1) * 4 + k, (i + 1) * 4 + ((k + 1) % 4)].map((q) => pos[q]);
                t.push([a, c2, b], [b, c2, d]);
            }
            const p = pos.slice(0, 4);
            const u = pos.slice(-4);
            t.push([p[0], p[1], p[2]], [p[0], p[2], p[3]], [u[0], u[2], u[1]], [u[0], u[3], u[2]]);
            return facetas(t);
        };
        const Y = 0.86;
        for (const s of [-1, 1]) {
            const alca = [[0, Y + 0.05, 0], [s * 0.16, Y + 0.2, 0], [s * 0.34, Y + 0.31, 0], [s * 0.45, Y + 0.24, 0], [s * 0.42, Y + 0.1, 0], [s * 0.24, Y + 0.03, 0], [0, Y + 0.03, 0]];
            por(g, fitaEm(s > 0 ? alca : [...alca].reverse(), 0.25, 0.017, (t) => 0.45 + 0.55 * Math.sin(Math.PI * t) ** 0.6), fita, [0, 0, 0.02]);
            const rabo = fitaEm(s > 0 ? [[0, Y + 0.06, 0], [0.14, Y + 0.07, 0], [0.3, Y + 0.035, 0], [0.42, Y - 0.02, 0]] : [[-0.42, Y - 0.02, 0], [-0.3, Y + 0.035, 0], [-0.14, Y + 0.07, 0], [0, Y + 0.06, 0]], 0.17, 0.014, (t) => 0.6 + 0.4 * (s > 0 ? t : 1 - t));
            por(g, rabo, fita, [0, 0, 0.12]).rotation.y = s * -0.55;
        }
        const no = por(g, new T.SphereGeometry(0.1, 28, 20), fita, [0, Y + 0.07, 0.02]);
        no.scale.set(0.85, 0.8, 1.25);
        return { grupo: g, altura: 1.2, tintas: [tinta(rosa), tinta(fita, undefined, (c) => c.lerp(new T.Color(c.r + c.g + c.b > 2 ? '#d9b9a6' : '#ffffff'), 0.3))] };
    }
    return [portaCanetas(), gatinho(), casinha(), arvore(), presente()];
}
