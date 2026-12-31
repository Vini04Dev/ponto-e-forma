// Uma impressora 3D em WebGL puro: a peça sobe camada por camada, o bico acompanha a borda
// e a tampa mostra o preenchimento por dentro, como na impressão de verdade.
const FORMAS = [
    { nome: 'Árvore', altura: 1.62, cor: 0 },
    { nome: 'Porta-velas', altura: 0.86, cor: 1 },
    { nome: 'Vaso', altura: 1.4, cor: 2 },
    { nome: 'Saleiro', altura: 1.12, cor: 3 },
];
export const FILAMENTOS = [
    { nome: 'Verde', cor: [0.16, 0.42, 0.29] },
    { nome: 'Branco', cor: [0.93, 0.91, 0.87] },
    { nome: 'Pêssego', cor: [0.89, 0.56, 0.44] },
    { nome: 'Grafite', cor: [0.2, 0.22, 0.22] },
    { nome: 'Vermelho', cor: [0.76, 0.13, 0.13] },
    { nome: 'Azul', cor: [0.12, 0.36, 0.72] },
];
const CAMADAS = 96;

const RAIO = `
uniform int forma;
float raio(float a,float h){
  if(forma==0){float t=min(h,.999)*4.,i=floor(t),f=t-i,b=mix(.6,.2,i/3.);
    float r=mix(b,b*.5,smoothstep(0.,.9,f));r=mix(r,mix(.6,.2,min(i+1.,3.)/3.),smoothstep(.9,1.,f)*step(i,2.5));
    r*=1.-smoothstep(.93,1.,h)*.9;return r*(1.+.055*sin(a*13.+h*17.));}
  if(forma==1){float y=(h-.46)*1.72;return .62*sqrt(max(0.,1.-y*y))*(1.+.028*abs(sin(a*22.)));}
  if(forma==2){float c=.4+.13*sin(h*3.6+.5)-.05*h;return c*(1.+.07*cos(6.*(a+h*1.5)));}
  if(forma==3){float c=.4+.13*sin(min(h*1.25,1.)*2.5+.35);c*=1.-.32*smoothstep(.62,1.,h);
    c*=sqrt(max(0.,1.-pow(max(0.,(h-.93)/.08),2.)));return c*(1.+.045*(abs(sin(a*17.))-.5)*(1.-smoothstep(.7,.76,h)));}
  if(h<.1)return mix(.012,.035,h/.1);if(h<.24)return mix(.05,.12,(h-.1)/.14);if(h<.3)return .12;if(h<.36)return .07;
  if(h<.98)return .2;return 0.;
}`;
const VERT = `#version 300 es
precision highp float;precision highp int;
in vec2 p;uniform mat4 vp;uniform float altura,giro,topo;uniform vec3 desloca;uniform int modo;
out vec3 n,m;out vec2 u;out float hh;${RAIO}
vec3 ponto(float a,float h){float r=raio(a,h);return vec3(cos(a)*r,h*altura,sin(a)*r);}
void main(){u=p;vec3 q;
  if(modo==2){q=vec3(p.x*2.-1.,0.,p.y*2.-1.)*1.5;n=vec3(0.,1.,0.);hh=0.;m=q;gl_Position=vp*vec4(q,1.);return;}
  float a=p.x*6.2831853,h=modo==1?topo:p.y;hh=h;
  if(modo==1){float r=raio(a,h)*p.y;q=vec3(cos(a)*r,h*altura,sin(a)*r);n=vec3(0.,1.,0.);}
  else{q=ponto(a,h);vec3 da=ponto(a+.008,h)-ponto(a-.008,h),dh=ponto(a,min(h+.006,1.))-ponto(a,max(h-.006,0.));
    n=normalize(cross(dh,da)+vec3(0.,1e-6,0.));}
  float c=cos(giro),s=sin(giro);mat3 g=mat3(c,0.,-s,0.,1.,0.,s,0.,c);q=g*q+desloca;n=g*n;m=q;gl_Position=vp*vec4(q,1.);}`;
const FRAG = `#version 300 es
precision highp float;precision highp int;
in vec3 n,m;in vec2 u;in float hh;out vec4 o;
uniform int modo;uniform vec3 cor,olho;uniform float topo,varre,altura,camadas,base,acesa;${RAIO}
void main(){
  vec3 L=normalize(vec3(-.55,1.05,.75)),V=normalize(olho-m);
  if(modo==2){vec2 q=m.xz;float d=length(q);float borda=smoothstep(1.32,1.27,d);if(borda<=0.)discard;
    vec2 g=abs(fract(q*5.)-.5);float linha=smoothstep(.47,.5,max(g.x,g.y));
    float sombra=smoothstep(base*1.75,base*.7,length(q-vec2(.16,-.12)));
    vec3 c=mix(vec3(.30,.36,.29),vec3(.42,.49,.40),linha*.55);c=mix(c,vec3(.9,.66,.56),smoothstep(.012,0.,abs(d-1.19)-.006)*.8);
    c*=1.-.62*sombra;c+=pow(max(dot(reflect(-L,vec3(0.,1.,0.)),V),0.),18.)*.16;o=vec4(c*borda,borda);return;}
  vec3 N=normalize(n);
  if(modo==0){if(hh>topo&&(hh>topo+1./camadas||u.x>varre))discard;
    float f=fract(hh*camadas)-.5;N=normalize(N+vec3(0.,-f*.95,0.));}
  if(modo==3)N=normalize(N);
  if(dot(N,V)<0.&&modo==0)N=-N;
  vec3 b=cor;
  if(modo==1){float a=u.x*6.2831853,r=raio(a,topo)*u.y;vec2 q=vec2(cos(a),sin(a))*r;
    if(topo<.995){vec2 g=abs(fract(mat2(.7071,.7071,-.7071,.7071)*q*7.)-.5);float mm=smoothstep(.36,.42,max(g.x,g.y));
      float parede=smoothstep(.83,.86,u.y);b*=mix(.42,1.04,max(mm,parede));}
    if(forma==1&&topo>.995){float v=smoothstep(.8,.76,u.y);b=mix(b,vec3(.98,.9,.74),v);float k=smoothstep(.5,0.,u.y);
      o=vec4(b*(.8+.25*v)+vec3(1.,.62,.22)*k*acesa*1.1,1.);return;}}
  float dif=max(dot(N,L),0.),ceu=.5+.5*N.y,contra=pow(1.-max(dot(N,V),0.),3.);
  float esp=pow(max(dot(N,normalize(L+V)),0.),modo==3?60.:34.);
  float chao=mix(.62,1.,smoothstep(0.,.35,m.y));
  vec3 c=b*(.36+.24*ceu+.72*dif)*chao+vec3(1.,.96,.9)*(esp*(modo==3?.7:.2)+contra*.1);
  o=vec4(pow(c,vec3(.94)),1.);}`;

const vezes = (a, b) => {
    const r = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k];
    return r;
};

/** Malha de n por m quadros no espaço (0..1, 0..1). O vértice vira peça no shader. */
function grade(n, m) {
    const v = [];
    const i = [];
    for (let y = 0; y <= m; y++) for (let x = 0; x <= n; x++) v.push(x / n, y / m);
    for (let y = 0; y < m; y++)
        for (let x = 0; x < n; x++) {
            const a = y * (n + 1) + x;
            i.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
        }
    return [new Float32Array(v), new Uint32Array(i)];
}

/**
 * Liga a impressora ao canvas. `aoTrocar(forma, filamento)` avisa quando outra peça começa.
 * Com `manual`, a peça não anda sozinha: quem manda é `imprimir(parte, longe)`, de 0 a 1.
 * `camera(parte, longe, aspecto)` devolve { dist, alvo, incl, x, y } para enquadrar de outro jeito.
 */
export function ligarImpressora(tela, aoTrocar = () => {}, { manual = false, inicial = 0, camera = null } = {}) {
    const gl = tela.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
    if (!gl) return null;
    const parado = matchMedia('(prefers-reduced-motion: reduce)');
    const programa = gl.createProgram();
    for (const [tipo, fonte] of [
        [gl.VERTEX_SHADER, VERT],
        [gl.FRAGMENT_SHADER, FRAG],
    ]) {
        const s = gl.createShader(tipo);
        gl.shaderSource(s, fonte);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
        gl.attachShader(programa, s);
    }
    gl.bindAttribLocation(programa, 0, 'p');
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
    gl.useProgram(programa);
    const u = Object.fromEntries(
        ['forma', 'vp', 'altura', 'giro', 'topo', 'desloca', 'modo', 'cor', 'olho', 'varre', 'camadas', 'base', 'acesa'].map((n) => [
            n,
            gl.getUniformLocation(programa, n),
        ]),
    );
    const malha = (n, m) => {
        const [v, i] = grade(n, m);
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
        return { vao, total: i.length };
    };
    const corpo = malha(264, 192);
    const tampa = malha(264, 1);
    const mesa = malha(1, 1);
    const bico = malha(28, 60);
    const desenhar = (m) => {
        gl.bindVertexArray(m.vao);
        gl.drawElements(gl.TRIANGLES, m.total, gl.UNSIGNED_INT, 0);
    };
    gl.enable(gl.DEPTH_TEST);
    gl.uniform1f(u.camadas, CAMADAS);

    let forma = 0;
    let filamento = FORMAS[0].cor;
    let andou = 0; // camadas prontas, com a fração da camada atual
    let espera = 0;
    let pedida = 0; // camadas pedidas no modo manual
    let volta = 0;
    let longe = 0;
    let longePedido = 0;
    let giro = 0.4;
    let impulso = 0;
    let cor = [...FILAMENTOS[filamento].cor];
    let antes = 0;
    let quadro = 0;
    let naTela = true;
    let perdido = false;
    const lugar = [0, 2, 0];

    // Raio só do bico: repete no JavaScript o que o shader faz, para ele andar sobre a borda.
    const raio = (a, h) => {
        if (forma === 0) {
            const t = Math.min(h, 0.999) * 4;
            const i = Math.floor(t);
            const b = 0.6 - (0.4 * i) / 3;
            const s = Math.min((t - i) / 0.9, 1);
            return b * (1 - 0.5 * s * s * (3 - 2 * s));
        }
        if (forma === 1) return 0.62 * Math.sqrt(Math.max(0, 1 - ((h - 0.46) * 1.72) ** 2));
        if (forma === 2) return (0.4 + 0.13 * Math.sin(h * 3.6 + 0.5) - 0.05 * h) * (1 + 0.07 * Math.cos(6 * (a + h * 1.5)));
        return (0.4 + 0.13 * Math.sin(Math.min(h * 1.25, 1) * 2.5 + 0.35)) * (h > 0.62 ? 1 - 0.32 * Math.min((h - 0.62) / 0.38, 1) : 1);
    };

    function medir() {
        const d = Math.min(devicePixelRatio || 1, 2);
        const L = Math.round(tela.clientWidth * d);
        const A = Math.round(tela.clientHeight * d);
        if (tela.width !== L || tela.height !== A) [tela.width, tela.height] = [L, A];
    }

    function pintar() {
        const { altura } = FORMAS[forma];
        const L = tela.width;
        const A = tela.height;
        if (!L || !A) return;
        gl.viewport(0, 0, L, A);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        // A câmera se afasta em telas estreitas para a mesa sempre caber.
        const { dist, alvo, incl, x: ladoX, y: ladoY } = camera?.(Math.min(1, andou / CAMADAS), longe, L / A) ?? { dist: 4.75 * Math.max(1, 0.98 / (L / A)), alvo: 0.78, incl: 0.43, x: 0, y: 0 };
        const olho = [0, alvo + Math.sin(incl) * dist, Math.cos(incl) * dist];
        const f = 1 / Math.tan(0.31);
        const proj = [(f * A) / L, 0, 0, 0, 0, f, 0, 0, -ladoX, -ladoY, -1.02, -1, 0, 0, -0.4, 0];
        const [c, s] = [Math.cos(incl), Math.sin(incl)];
        const vista = [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, -alvo * c, -alvo * s - dist, 1];
        gl.uniformMatrix4fv(u.vp, false, vezes(proj, vista));
        gl.uniform3fv(u.olho, olho);
        gl.uniform1i(u.forma, forma);
        gl.uniform1f(u.altura, altura);
        gl.uniform1f(u.giro, giro);
        gl.uniform3f(u.desloca, 0, 0, 0);
        gl.uniform3fv(u.cor, cor);
        const feitas = Math.min(Math.floor(andou), CAMADAS);
        const topo = feitas / CAMADAS;
        gl.uniform1f(u.topo, topo);
        gl.uniform1f(u.varre, manual ? 1 : andou % 1);
        gl.uniform1f(u.base, raio(0, Math.min(topo, 0.3)) * Math.min(1, topo * 8 + 0.2));
        gl.uniform1f(u.acesa, feitas < CAMADAS ? 0 : Math.min(1, espera * 1.4) * (0.86 + 0.14 * Math.sin(antes / 90) * Math.sin(antes / 37)));
        gl.uniform1i(u.modo, 2);
        desenhar(mesa);
        gl.uniform1i(u.modo, 0);
        desenhar(corpo);
        if (topo > 0) {
            gl.uniform1i(u.modo, 1);
            desenhar(tampa);
        }
        gl.uniform1i(u.forma, 9);
        gl.uniform1i(u.modo, 3);
        gl.uniform1f(u.altura, 0.62);
        gl.uniform1f(u.giro, 0);
        gl.uniform3fv(u.desloca, lugar);
        gl.uniform3f(u.cor, ...(manual ? [0.68, 0.7, 0.67] : [0.62, 0.55, 0.42]));
        desenhar(bico);
    }

    function trocar(proxima, cor2 = FORMAS[proxima].cor) {
        forma = proxima;
        filamento = cor2;
        andou = parado.matches ? CAMADAS : 0;
        espera = 0;
        aoTrocar(FORMAS[forma], filamento);
    }

    function passo(agora) {
        quadro = 0;
        const dt = Math.min(0.05, (agora - antes) / 1000 || 0);
        antes = agora;
        const alvo = FILAMENTOS[filamento].cor;
        for (let i = 0; i < 3; i++) cor[i] += (alvo[i] - cor[i]) * Math.min(1, dt * 7);
        impulso *= Math.exp(-dt * 2.2);
        giro += dt * (0.26 + impulso);
        const pronta = andou >= CAMADAS;
        if (manual) {
            andou += (pedida - andou) * Math.min(1, dt * 9);
            if (pedida - andou < 0.05 && pedida >= CAMADAS) andou = CAMADAS;
            longe += (longePedido - longe) * Math.min(1, dt * 7);
            volta = (volta + dt * 0.9) % 1;
        } else if (pronta) {
            espera += dt;
            if (espera > 4.5) trocar((forma + 1) % FORMAS.length);
        } else andou = Math.min(CAMADAS, andou + dt * 13);
        // O bico dá uma volta por camada; no fim, sobe e espera.
        const h = Math.min(andou, CAMADAS) / CAMADAS;
        const a = (manual ? volta : andou % 1) * Math.PI * 2;
        const r = raio(a, h);
        const destino = pronta ? [0, FORMAS[forma].altura + (manual ? 2.6 : 0.75), 0] : [Math.cos(a - giro) * r, h * FORMAS[forma].altura + 0.012, Math.sin(a - giro) * r];
        const pressa = Math.min(1, dt * (pronta ? 3 : manual ? 14 : andou < 1.5 ? 8 : 60));
        for (let i = 0; i < 3; i++) lugar[i] += (destino[i] - lugar[i]) * pressa;
        pintar();
        pedir();
    }
    const pedir = () => {
        if (!quadro && naTela && !document.hidden && !perdido && !parado.matches) quadro = requestAnimationFrame(passo);
    };

    new ResizeObserver(() => {
        medir();
        pintar();
    }).observe(tela);
    new IntersectionObserver(([e]) => {
        naTela = e.isIntersecting;
        pedir();
    }).observe(tela);
    document.addEventListener('visibilitychange', pedir);
    tela.addEventListener('webglcontextlost', () => (perdido = true));

    // Arrastar para o lado gira a peça; o movimento vertical continua rolando a página.
    let x = null;
    tela.addEventListener('pointerdown', (e) => {
        x = e.clientX;
        tela.setPointerCapture(e.pointerId);
    });
    tela.addEventListener('pointermove', (e) => {
        if (x === null) return;
        const d = (e.clientX - x) / 130;
        x = e.clientX;
        giro -= d;
        impulso = Math.max(-9, Math.min(9, -d * 26));
        if (parado.matches) pintar();
    });
    for (const t of ['pointerup', 'pointercancel']) tela.addEventListener(t, () => (x = null));
    // Um toque sem arrastar troca de peça.
    if (!manual) tela.addEventListener('click', () => Math.abs(impulso) < 0.3 && trocar((forma + 1) % FORMAS.length));

    medir();
    trocar(inicial);
    if (parado.matches) {
        cor = [...FILAMENTOS[filamento].cor];
        lugar[1] = 2.4;
    }
    pintar();
    pedir();
    return {
        tingir(i) {
            filamento = i;
            if (parado.matches) {
                cor = [...FILAMENTOS[i].cor];
                pintar();
            }
        },
        outra() {
            trocar((forma + 1) % FORMAS.length);
            if (parado.matches) {
                cor = [...FILAMENTOS[filamento].cor];
                pintar();
            }
        },
        imprimir(parte, afastar = 0) {
            longePedido = afastar;
            pedida = CAMADAS * Math.max(0, Math.min(1, parte));
            if (parado.matches) {
                andou = pedida;
                longe = longePedido;
                pintar();
            }
        },
        /** Para as fotos de teste: pula para uma forma e um ponto da impressão. */
        ir(f, parte) {
            trocar(f);
            andou = CAMADAS * parte;
        },
    };
}
