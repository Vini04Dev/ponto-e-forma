// O palco das peças em 3D. Um plano de corte sobe com a rolagem: abaixo dele a peça já foi impressa.
import * as T from '../vendor/three.min.js';
import { criarPecas } from './pecas3d.js';

const FUNDOS = ['#f4d8c8', '#dbe3d1', '#f3e4cd', '#f1cdbb', '#dfe6d6'];
const VIRADAS = [0.3, -0.12, -0.52, 0.2, -0.55];

const suave = (x) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
};
const passo = (a, b, x) => suave((x - a) / (b - a));

export function ligarCena({ tela, palco, onde, mostrar, calmo }) {
    const renderer = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.shadowMap.enabled = true;
    renderer.localClippingEnabled = true;
    const cena = new T.Scene();
    const camera = new T.PerspectiveCamera(24, 1, 0.1, 40);
    cena.add(new T.HemisphereLight('#ffffff', '#c2a78f', 2.15));
    const luz = new T.DirectionalLight('#fff3e4', 2.5);
    luz.position.set(-2.6, 4.6, 3.4);
    luz.castShadow = true;
    const lado = innerWidth < 820 ? 1024 : 2048;
    luz.shadow.mapSize.set(lado, lado);
    Object.assign(luz.shadow.camera, { left: -1.9, right: 1.9, top: 2.1, bottom: -1.4, near: 1, far: 11 });
    luz.shadow.normalBias = 0.018;
    luz.shadow.radius = 5;
    cena.add(luz);

    const corte = new T.Plane(new T.Vector3(0, -1, 0), 9);
    const u = { uCorte: { value: 9 }, uBrilho: { value: 0 } };
    /** Plástico fosco com linhas de camada bem finas. O corte mostra o preenchimento por dentro. */
    const material = (cor, { liso, ...op } = {}) => {
        const m = new T.MeshStandardMaterial({ color: cor, roughness: 0.6, side: T.DoubleSide, clippingPlanes: [corte], clipShadows: true, ...op });
        m.onBeforeCompile = (s) => {
            Object.assign(s.uniforms, u);
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', '#include <project_vertex>\nvMundo=(modelMatrix*vec4(transformed,1.)).xyz;');
            s.fragmentShader = s.fragmentShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vMundo;uniform float uCorte,uBrilho;')
                .replace(
                    '#include <normal_fragment_maps>',
                    `#include <normal_fragment_maps>
                    ${liso ? '' : 'float ca=vMundo.y*78.,fi=smoothstep(.75,.3,fwidth(ca));normal=normalize(normal-(viewMatrix*vec4(0.,cos(ca*6.2832)*.055*fi,0.,0.)).xyz);'}`,
                )
                .replace(
                    '#include <opaque_fragment>',
                    `if(uCorte<4.){
                        if(!gl_FrontFacing){
                            vec3 q=cameraPosition+(vMundo-cameraPosition)*((uCorte-cameraPosition.y)/(vMundo.y-cameraPosition.y));
                            vec2 g=abs(fract(mat2(.7071,.7071,-.7071,.7071)*q.xz*9.)-.5);
                            outgoingLight=diffuseColor.rgb*mix(.62,1.05,smoothstep(.34,.42,max(g.x,g.y)));
                        }
                        outgoingLight=mix(outgoingLight,vec3(1.,.62,.45),smoothstep(.035,0.,uCorte-vMundo.y)*uBrilho);
                    }
                    #include <opaque_fragment>`,
                );
        };
        m.customProgramCacheKey = () => `peca${liso ? 1 : 0}`;
        return m;
    };
    const pecas = criarPecas(material);
    const eixo = new T.Group();
    for (const p of pecas) {
        p.grupo.visible = false;
        eixo.add(p.grupo);
        // As canetas não são impressas: ficam fora do corte.
        p.solto?.traverse((o) => {
            if (!o.isMesh) return;
            o.material = o.material.clone();
            o.material.clippingPlanes = null;
        });
    }
    cena.add(eixo);
    const base = new T.Mesh(new T.CylinderGeometry(0.98, 1, 0.06, 96), new T.MeshStandardMaterial({ color: '#e6d6c0', roughness: 0.9 }));
    base.position.y = -0.032;
    base.receiveShadow = true;
    const chao = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: 0.17 }));
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = -0.062;
    chao.receiveShadow = true;
    base.castShadow = true;
    cena.add(base, chao);

    // Cores escolhidas: cada peça guarda a sua e muda aos poucos.
    const trocas = new Map();
    const pintar = (n, cor) => {
        for (const { material: m, alvo } of pecas[n].tintas.map((f) => f(cor))) trocas.set(m, alvo);
        acordar();
    };

    let L = 0;
    let A = 0;
    function medir() {
        [L, A] = [palco.clientWidth, palco.clientHeight];
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.setSize(L, A, false);
        const largo = L > 820;
        // No celular, a peça cabe entre o título e o texto, que ocupam uns 430 px.
        const vao = A - 430;
        const dist = largo ? 6.6 : Math.max((A * 1.95) / vao / 0.425, 5.2 / (L / A));
        camera.aspect = L / A;
        camera.position.set(0, 0.78 + dist * 0.27, dist * 0.96);
        camera.lookAt(0, 0.78, 0);
        // A peça fica à direita do texto; no celular, acima dele.
        if (largo) camera.setViewOffset(L, A, -Math.min(L * 0.2, 430), A * 0.02, L, A);
        else camera.setViewOffset(L, A, 0, A / 2 - 118 - vao / 2, L, A);
        camera.updateProjectionMatrix();
    }

    let t = onde();
    let giro = 0;
    let impulso = 0;
    let perto = false;
    let quadro = 0;
    let antes = 0;
    const [ca, cb] = [new T.Color(), new T.Color()];
    function desenhar(tempo) {
        const i = Math.min(pecas.length - 2, Math.floor(t));
        const f = t - i;
        const desfaz = f < 0.46;
        const n = desfaz ? i : i + 1;
        const p = pecas[n];
        // Metade do caminho desce o corte, metade sobe com a próxima.
        const parte = desfaz ? 1 - passo(0.14, 0.46, f) : passo(0.46, 0.84, f);
        const inteira = parte > 0.999;
        const y = inteira ? 9 : parte * (p.altura + 0.04);
        corte.constant = u.uCorte.value = y;
        u.uBrilho.value = inteira ? 0 : 1;
        for (const [k, q] of pecas.entries()) q.grupo.visible = k === n && parte > 0.002;
        if (p.solto) {
            const fora = passo(0, 0.13, f + i);
            p.solto.position.y = fora * 0.9;
            p.solto.scale.setScalar(Math.max(0.001, 1 - fora ** 3));
            p.solto.visible = fora < 0.99;
        }
        eixo.rotation.y = VIRADAS[n] + giro + (desfaz ? f : f - 1) * 1.9 + (calmo.matches ? 0 : Math.sin(tempo / 2600) * 0.16);
        palco.style.backgroundColor = `#${ca.set(FUNDOS[i]).lerp(cb.set(FUNDOS[i + 1]), suave(f)).getHexString()}`;
        mostrar(Math.round(t));
        renderer.render(cena, camera);
    }
    function andar(agora) {
        quadro = 0;
        if (!perto || document.hidden) return;
        quadro = requestAnimationFrame(andar);
        const dt = Math.min(agora - antes, 200);
        antes = agora;
        for (const [m, alvo] of trocas) m.color.lerp(alvo, 1 - Math.exp(-dt / 110));
        t += (onde() - t) * (calmo.matches ? 1 : 1 - Math.exp(-dt / 130));
        giro += impulso * dt;
        impulso *= Math.exp(-dt / 420);
        if (x === null && Math.abs(impulso) < 0.0002) giro *= Math.exp(-dt / 1400);
        desenhar(agora);
    }
    const acordar = () => (quadro ||= requestAnimationFrame(andar));

    // Arrastar para o lado gira a peça.
    let x = null;
    tela.addEventListener('pointerdown', (e) => {
        x = e.clientX;
        tela.setPointerCapture(e.pointerId);
    });
    tela.addEventListener('pointermove', (e) => {
        if (x === null) return;
        const d = (e.clientX - x) / 150;
        x = e.clientX;
        giro += d;
        impulso = Math.max(-0.006, Math.min(0.006, d / 16));
    });
    for (const q of ['pointerup', 'pointercancel']) tela.addEventListener(q, () => (x = null));

    medir();
    new ResizeObserver(() => {
        medir();
        desenhar(antes);
    }).observe(palco);
    new IntersectionObserver(([e]) => {
        perto = e.isIntersecting;
        if (perto) acordar();
    }, { rootMargin: '15%' }).observe(palco);
    document.addEventListener('visibilitychange', acordar);
    return { pintar };
}
