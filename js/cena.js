// Abertura 3D do A Í O: a capa vira cena, a câmera entra pelo anel do O e desce até os músicos.
import * as T from '../vendor/three.module.js';
import PARTES from './letras.js';
const BASE = new URL('../img/', import.meta.url).href, K = .0035, CX = 781.5, YB = 1.5;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const NOISE = `float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
const FUNDO = `uniform vec2 uRes;uniform float uT,uFundo;
vec3 mar(vec2 s){float y=s.y;vec3 c=mix(vec3(.02,.055,.24),vec3(.055,.27,.62),smoothstep(-.1,1.1,y-uFundo*.55));
 c=mix(c,vec3(.18,.62,.78),smoothstep(.55,1.25,y-uFundo*.75)*.75);
 float a=(s.x-.62)*uRes.x/uRes.y/(1.55-y*.85);float r=ns(vec2(a*7.+uT*.05,uT*.07))*.6+ns(vec2(a*17.-uT*.08,2.))*.4;
 c+=vec3(.16,.34,.42)*smoothstep(.48,.95,r)*smoothstep(-.05,1.,y)*(1.-uFundo*.6);return c;}`;

export async function criarCena(canvas) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
  gl.setClearColor(0xfafbfc); const leve = matchMedia('(max-width:820px)').matches;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .05, 90);
  const U = { uT: { value: 0 }, uRes: { value: new T.Vector2(1, 1) }, uFundo: { value: 0 }, uDentro: { value: 0 }, uLinha: { value: 1.4 } };
  const carregar = n => new Promise((ok, no) => new T.TextureLoader().load(BASE + n, t => { t.colorSpace = T.NoColorSpace; t.anisotropy = 4; ok(t); }, undefined, no));
  const nomes = ['eugenio', 'leomariste', 'vina', 'lobo', 'uyara'];
  const [agua, viola, ...fotos] = await Promise.all(['agua.webp', 'm-viola.webp', ...nomes.map(n => `m-${n}.webp`)].map(carregar));
  agua.wrapS = agua.wrapT = T.MirroredRepeatWrapping;

  // fundo: branco da capa ou mar, com a linha d'água na volta
  const bg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `precision highp float;varying vec2 v;uniform float uDentro,uLinha;${NOISE}${FUNDO}
    void main(){vec2 s=gl_FragCoord.xy/uRes;vec3 b=mix(vec3(.984,.988,.992),vec3(.90,.94,.965),smoothstep(.55,1.15,length((s-vec2(.55,.55))*vec2(1.,1.2))));vec3 c=b;
    if(uDentro>.5){c=mar(s);float l=uLinha+sin(s.x*7.+uT*1.3)*.012+sin(s.x*17.-uT*1.9)*.005;float k=smoothstep(l-.0015,l+.0015,s.y);c+=vec3(.5,.75,.8)*smoothstep(.10,0.,l-s.y)*step(s.y,l)*.7;c=mix(c,b,k);}gl_FragColor=vec4(c,1.);}` }));
  bg.frustumCulled = false; bg.renderOrder = -10; cena.add(bg);

  // ---------- superfície: letras, coroa, gotas, ondas ----------
  const sup = new T.Group(); cena.add(sup);
  const forma = p => { const V = q => q.map(([x, y]) => new T.Vector2((x - CX) * K, (847 - y) * K + YB)); const s = new T.Shape(V(p.c)); s.holes = p.h.map(q => new T.Path(V(q))); return s; };
  const letraMat = (claro, oy = 0) => new T.ShaderMaterial({ uniforms: { uCor: { value: claro ? 1 : 0 }, uOy: { value: oy } }, vertexShader: 'varying vec3 n,p,w;void main(){n=normalize(mat3(modelMatrix)*normal);p=position;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `precision highp float;varying vec3 n,p,w;uniform float uCor,uOy;void main(){if(uCor<.5&&w.y<.02)discard;vec3 N=normalize(n),V=normalize(cameraPosition-w);
    float y=(p.y+uOy-1.5)/3.;vec3 c=mix(vec3(.015,.03,.13),vec3(.06,.12,.42),smoothstep(.12,.42,y));c=mix(c,vec3(.07,.24,.58),smoothstep(.45,.8,y));c=mix(c,vec3(.16,.60,.70),smoothstep(.82,1.,y));c=mix(c,vec3(.03,.27,.38),smoothstep(.12,.0,y)*.8);
    float lado=1.-smoothstep(.5,.95,abs(N.z));c=mix(c,c*.6+vec3(.16,.42,.72)*(.35+.65*max(0.,dot(N,normalize(vec3(-.5,.9,.4))))),lado);
    if(uCor>.5)c=mix(vec3(.95,.98,1.),vec3(.42,.66,.90),lado);
    vec3 H=normalize(V+normalize(vec3(-.4,.8,.6)));c+=pow(max(dot(N,H),0.),70.)*.35;gl_FragColor=vec4(c,1.);}` });
  const mLetra = letraMat(false), ext = (p, d = .5) => new T.ExtrudeGeometry(forma(p), { depth: d, bevelEnabled: true, bevelThickness: .03, bevelSize: .018, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -d / 2);
  const [pI, pA, pO, pCruz, pX] = PARTES, letras = [[pA, pX], [pI], [pO], [pCruz]].map(l => { const g = new T.Group(); l.forEach(p => g.add(new T.Mesh(ext(p), mLetra))); sup.add(g); return g; });
  const OC = new T.Vector3((pO.bb[0] + pO.bb[2] / 2 - CX) * K, (847 - pO.bb[1] - pO.bb[3] / 2) * K + YB, 0), RO = pO.bb[2] * K / 2;
  letras[3].children[0].geometry.translate(-OC.x, -OC.y, 0); const cruz = letras[3]; cruz.children[0].material = letraMat(false, OC.y); cruz.position.copy(OC);

  const aguaFrag = `precision highp float;varying vec3 n,w;varying vec2 q;uniform sampler2D uAgua;uniform float uT,uGota,uSome;${NOISE}
  void main(){vec3 V=normalize(cameraPosition-w),N=normalize(n);if(!gl_FrontFacing)N=-N;float r=ns(vec2(q.x*26.,q.y*3.-uT*.35))-.5,r2=ns(vec2(q.x*60.,q.y*7.-uT*.6))-.5;
  if(uGota<.5)N=normalize(N+vec3(r*1.1+r2*.4,r2*.5,r*.4));float f=1.-abs(dot(N,V));vec3 t=texture2D(uAgua,vec2(.5+N.x*.42+r*.12,.45+N.y*.5+q.y*.12)).rgb;
  vec3 c=mix(t,vec3(.05,.24,.55),f*f*.62);float al=mix(.42,.95,smoothstep(.1,.95,f));vec3 H=normalize(V+normalize(vec3(-.5,.9,.5)));float s=pow(max(dot(N,H),0.),46.);c+=s*.9;al=max(al,s);
  if(uGota<.5){al*=smoothstep(0.,.10,q.y);c=mix(c,vec3(.95,.99,1.),smoothstep(.9,1.,q.y)*.45);}gl_FragColor=vec4(c,al*uSome);}`;
  const mAgua = { uAgua: { value: agua }, uT: U.uT, uSome: { value: 1 }, uAlt: { value: 0 }, uAbre: { value: 0 } };
  const cg = new T.PlaneGeometry(1, 1, leve ? 180 : 300, 46), coroaMat = lado => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: lado, uniforms: { ...mAgua, uGota: { value: 0 } },
    vertexShader: `precision highp float;varying vec3 n,w;varying vec2 q;uniform float uT,uAlt,uAbre;${NOISE}
    float jato(float a){float s=0.;for(int i=0;i<13;i++){float k=float(i);float c=(k+.35*sin(k*5.3))/13.*6.28318;float d=abs(mod(a-c+3.14159,6.28318)-3.14159);s+=(.35+.75*fract(sin(k*12.9)*437.5))*exp(-pow(d/(.085+.05*fract(sin(k*7.7)*91.3)),1.6));}return s;}
    vec3 P(vec2 u){float a=u.x*6.28318+uT*.05,v=u.y;float r=1.42+.75*exp(-v*8.)+.62*pow(v,2.3)+uAbre*(.6+v*1.3);r+=(ns(vec2(u.x*22.,v*2.-uT*.25))-.5)*.10*(.3+v);float J=jato(u.x*6.28318);r+=J*.10*pow(v,5.);
      float y=(v*1.45+J*.95*pow(v,4.))*uAlt;y*=1.+.05*sin(uT*.8+a*3.);return vec3(cos(a)*r,y,sin(a)*r);}
    void main(){vec2 u=vec2(uv.x,uv.y);q=u;float e=.004;vec3 p=P(u),a=P(u+vec2(e,0.))-p,b=P(u+vec2(0.,e))-p;n=normalize(mat3(modelMatrix)*cross(b,a));vec4 g=modelMatrix*vec4(p,1.);w=g.xyz;gl_Position=projectionMatrix*viewMatrix*g;}`, fragmentShader: aguaFrag });
  const cA = new T.Mesh(cg, coroaMat(T.DoubleSide)); cA.frustumCulled = false; cA.renderOrder = 2; sup.add(cA);
  // gotas em câmera lentíssima
  const ND = leve ? 170 : 340, gg = new T.InstancedBufferGeometry().copy(new T.SphereGeometry(1, 14, 10)), A1 = new Float32Array(ND * 4);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < ND; i++) { const lat = i % 5 < 3; A1.set([lat ? (rnd() < .5 ? 0 : Math.PI) + (rnd() - .5) * .9 : rnd() * 6.283, rnd(), .018 + Math.pow(rnd(), 3.2) * .085, rnd()], i * 4); }
  gg.setAttribute('d', new T.InstancedBufferAttribute(A1, 4)); gg.instanceCount = ND;
  const gotas = new T.Mesh(gg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...mAgua, uGota: { value: 1 } }, vertexShader: `precision highp float;attribute vec4 d;varying vec3 n,w;varying vec2 q;uniform float uT,uAlt,uAbre;
    void main(){float t=fract(d.y+uT*.022);float a=d.x+uT*.02;float r=1.95+t*(1.5+d.w*2.6)+uAbre*2.4;float y=(1.75+d.w*1.15+t*(1.7+d.w)-t*t*(2.7+d.w*.8))*uAlt;vec3 c=vec3(cos(a)*r,y,sin(a)*r*.75);
    float s=d.z*sin(t*3.14159)*uAlt;n=normal;q=vec2(.5);vec3 p=position*s;p.y*=1.+.25*sin(uT*2.+d.x*9.);vec4 g=modelMatrix*vec4(c+p,1.);w=g.xyz;gl_Position=projectionMatrix*viewMatrix*g;}`, fragmentShader: aguaFrag }));
  gotas.frustumCulled = false; gotas.renderOrder = 3; sup.add(gotas);
  const ondas = new T.Mesh(new T.CircleGeometry(6.4, 96).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uAlt: mAgua.uAlt, uAbre: mAgua.uAbre }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;varying vec2 p;uniform float uT,uAlt,uAbre;void main(){float r=length(p);float f=smoothstep(6.3,2.,r);float s=sin(r*8.5-uT*1.5+sin(atan(p.y,p.x)*3.)*.25);float c=cos(r*8.5-uT*1.5);
    vec3 a=mix(vec3(.20,.52,.80),vec3(.93,.98,1.),s*.5+.5);float al=f*(.18+.55*pow(.5-.5*s,2.))+smoothstep(2.5,1.4,r)*.5;al+=pow(max(c,0.),8.)*.12*f;gl_FragColor=vec4(a,clamp(al,0.,.92)*clamp(uAlt,0.,1.));}` }));
  ondas.renderOrder = 1; sup.add(ondas);

  // o portal: dentro do anel do O já é o fundo do mar
  const portal = new T.Mesh(new T.CircleGeometry(RO * .93, 72), new T.ShaderMaterial({ depthWrite: false, uniforms: { ...U, uAbreP: { value: 0 } }, stencilWrite: true, stencilRef: 1, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp,
    vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `precision highp float;varying vec2 v;uniform float uAbreP;${NOISE}${FUNDO}
    void main(){float r=length(v)*2.;if(r>uAbreP)discard;vec2 s=gl_FragCoord.xy/uRes;s+=normalize(v+1e-4)*sin(r*22.-uT*2.4)*.006*r;vec3 c=mar(s);c+=vec3(.25,.45,.5)*smoothstep(.82,1.,r)*.5;gl_FragColor=vec4(c,1.);}` }));
  portal.position.set(OC.x, OC.y, 0); portal.renderOrder = 5; sup.add(portal);

  // ---------- fundo do mar ----------
  const mar = new T.Group(); cena.add(mar); const mats = [];
  const m = o => { o.stencilWrite = true; o.stencilRef = 1; o.stencilFunc = T.EqualStencilFunc; mats.push(o); return o; };
  const cor = (c, op = 1) => m(new T.MeshBasicMaterial({ color: new T.Color(c).convertLinearToSRGB(), transparent: true, opacity: op, side: T.DoubleSide }));
  gl.outputColorSpace = T.LinearSRGBColorSpace; // cores já em sRGB, sem conversão
  const AM = '#ffc81e', TQ = '#2fb0bf', AZ = '#1f57c8', CL = '#8cd0f2', BR = '#f6fafd', NA = '#0c1a5c';
  const anelGeo = ext(pO, .5).translate(-OC.x, -OC.y, 0).scale(1 / RO, 1 / RO, 1), mAnel = m(letraMat(true)); mAnel.transparent = true;
  const xGeo = ext(pX, .3); xGeo.computeBoundingBox(); { const c = xGeo.boundingBox.getCenter(new T.Vector3()); xGeo.translate(-c.x, -c.y, -c.z); } const cruzGeo = cruz.children[0].geometry;
  const sol = (n, a, b) => { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? a : b, t = i / n / 2 * Math.PI * 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } return new T.ShapeGeometry(s); };
  const fotoMat = (map, asp, h, top, fx) => m(new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: map }, px: { value: new T.Vector2(.007 / asp, .007) }, uV: { value: 1 } }, vertexShader: 'varying vec2 v,p;void main(){v=uv;p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;varying vec2 v,p;uniform sampler2D map;uniform vec2 px;uniform float uV;float A(vec2 u){return (u.x<.002||u.x>.998||u.y<0.||u.y>1.)?0.:texture2D(map,u).a;}
    void main(){float R=length(p);if(R>.93)discard;vec4 t=texture2D(map,v);float a=A(v),d=a;for(int i=0;i<10;i++){float k=float(i)*.62832;d=max(d,A(v+vec2(cos(k),sin(k))*px));}d=smoothstep(.35,.65,d);a=smoothstep(.3,.75,a);
    gl_FragColor=vec4(mix(vec3(.97,.99,1.),t.rgb,a),d*uV);}` }));
  const foto = (map, h, top, fx) => { const asp = map.image.width / map.image.height, w = h * asp, g = new T.PlaneGeometry(w, h); g.translate((.5 - fx) * w, top - h / 2, 0); return new T.Mesh(g, fotoMat(map, asp)); };
  let viol; const DEF = [ // altura da foto, topo, foco horizontal
    { f: [1.74, .85, .575], disco: AM, r: 2.2 }, { f: [1.72, .87, .46], disco: CL, r: 2.2 }, { f: [1.72, .70, .52], disco: TQ, r: 2.2 }, { f: [2.0, .89, .5], disco: AZ, r: 2.2 }, { f: [1.66, .70, .545], disco: NA, r: 2.2 }];
  const est = DEF.map((d, i) => {
    const g = new T.Group(), z = (o, zz, s = 1) => { o.position.z = zz; o.scale.setScalar(s); g.add(o); return o; }, gira = [];
    z(new T.Mesh(new T.CircleGeometry(.95, 72), cor(d.disco)), -.42).renderOrder = 7;
    const fx = (geo, c, zz, v, ro = 8, s = 1) => { const o = z(new T.Mesh(geo, cor(c)), zz, s); o.renderOrder = ro; if (v) gira.push([o, v]); return o; };
    if (i === 0) { fx(sol(18, .60, .93), AZ, -.38, .10); fx(new T.CircleGeometry(.5, 48), AM, -.36, 0, 9); }
    if (i === 1) [.93, .72, .5, .28].forEach((r, k) => fx(new T.CircleGeometry(r, 64), k % 2 ? BR : AZ, -.4 + k * .02, 0, 8 + k * .1));
    if (i === 2) { fx(new T.CircleGeometry(.7, 64), NA, -.38, 0); const pl = new T.Group(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, o = new T.Mesh(new T.CircleGeometry(.085, 24), cor(AM)); o.position.set(Math.cos(a) * .8, Math.sin(a) * .8, 0); o.renderOrder = 9; pl.add(o); } z(pl, -.3); gira.push([pl, -.25]); }
    if (i === 3) { fx(new T.CircleGeometry(.78, 64), CL, -.38, 0); fx(sol(9, .2, .78), BR, -.36, .07, 9); }
    if (i === 4) { fx(sol(14, .56, .94), AM, -.38, -.09); fx(new T.CircleGeometry(.52, 48), TQ, -.36, 0, 9); }
    const p = foto(fotos[i], ...d.f); p.renderOrder = 12; z(p, 0);
    const an = new T.Mesh(anelGeo, mAnel); an.renderOrder = 13; z(an, .24); an.scale.set(1, 1, .32); 
    const sol2 = []; const solto = (geo, c, x, y, zz, s) => { const o = new T.Mesh(geo, c === 'L' ? mAnel : cor(c)); o.position.set(x, y, zz); o.scale.setScalar(s); o.renderOrder = 14; g.add(o); sol2.push([o, x, y, i * 1.7 + x * 3]); };
    if (i === 0) { const v = new T.Group(), k = .56; v.add(new T.Mesh(new T.CircleGeometry(.95, 56), cor(TQ))); v.children[0].renderOrder = 15; const q = foto(viola, 1.95, .975, .5); q.position.z = .1; q.renderOrder = 16; v.add(q); const a2 = new T.Mesh(anelGeo, mAnel); a2.scale.set(1, 1, .3); a2.position.z = .25; a2.renderOrder = 17; v.add(a2); v.scale.setScalar(k); v.position.set(-.92, -.82, .55); g.add(v); sol2.push([v, -.92, -.74, 1]); viol = v; }
    solto(xGeo, 'L', (i % 2 ? 1 : -1) * [1.12, 1.16, 1.18, 1.14, 1.16][i], [.62, .66, -.60, .62, -.62][i], .5, .72); solto(new T.CircleGeometry(.09, 32), AM, (i % 2 ? 1 : -1) * [1.28, 1.2, 1.12, 1.24, 1.2][i], [.12, -.55, .74, -.6, .5][i], .7, 1); solto(new T.RingGeometry(.09, .13, 32), BR, (i % 2 ? 1 : -1) * [.86, 1.32, 1.34, 1.36, 1.36][i], [1.0, .1, .1, 0, 0][i], .3, 1);
    g.scale.setScalar(d.r); mar.add(g); return { g, gira, sol2 };
  });
  // compassos: quatro rodas com 3, 5, 9 e 12 pulsos, na mesma pulsação
  const comp = new T.Group(); mar.add(comp); const rodas = [[3, 1.05], [5, 1.75], [9, 2.45], [12, 3.15]].map(([n, r], k) => {
    const an = new T.Mesh(new T.TorusGeometry(r, .016, 8, 120), cor(CL, .75)); an.renderOrder = 8; comp.add(an); const bs = [];
    for (let i = 0; i < n; i++) { const a = Math.PI / 2 - i / n * 6.28318, b = new T.Mesh(new T.CircleGeometry(.1, 28), cor(BR)); b.position.set(Math.cos(a) * r, Math.sin(a) * r, .02 + k * .01); b.renderOrder = 9; comp.add(b); bs.push(b); }
    return { n, bs, an };
  }); const cz2 = new T.Mesh(cruzGeo, mAnel); cz2.scale.setScalar(.62); cz2.renderOrder = 9; comp.add(cz2);
  // bolhas
  const NB = leve ? 130 : 260, bp = new Float32Array(NB * 3), bs = new Float32Array(NB * 2); for (let i = 0; i < NB; i++) { bp.set([(rnd() - .5) * 22, rnd() * 26, -rnd() * 24], i * 3); bs.set([.5 + rnd() * rnd() * 4, .25 + rnd() * .7], i * 2); }
  const bg2 = new T.BufferGeometry(); bg2.setAttribute('position', new T.BufferAttribute(bp, 3)); bg2.setAttribute('s', new T.BufferAttribute(bs, 2));
  const uB = { uT: U.uT, uCam: { value: new T.Vector3() }, uPx: { value: 1 }, uSobe: { value: 0 } }, bolhas = new T.Points(bg2, m(new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uB, vertexShader: `attribute vec2 s;uniform float uT,uPx,uSobe;uniform vec3 uCam;varying float a;void main(){vec3 p=position;p.y=mod(p.y+uT*s.y*.7-uSobe*30.*s.y-uCam.y,26.)-13.+uCam.y;p.x+=sin(uT*.7+position.y)*.18+uCam.x;p.z+=uCam.z-1.;vec4 m=modelViewMatrix*vec4(p,1.);a=smoothstep(.4,3.,-m.z)*smoothstep(26.,10.,-m.z);gl_PointSize=s.x*uPx*22./-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: 'precision mediump float;varying float a;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;if(r>1.)discard;float b=smoothstep(.62,.95,r)*smoothstep(1.,.93,r)*.8+.10+smoothstep(.22,.0,length(p-vec2(-.18,-.18)))*.8;gl_FragColor=vec4(.86,.96,1.,b*a);}' })));
  bolhas.frustumCulled = false; bolhas.renderOrder = 20; mar.add(bolhas);

  // ---------- câmera ----------
  let sobe = 1, fim = 50, W = 1, H = 1, largo = true, ks = []; const v3 = (x, y, z) => new T.Vector3(x, y, z);
  function medir() {
    W = canvas.clientWidth; H = canvas.clientHeight; const pr = Math.min(devicePixelRatio, leve ? 1.75 : 2); gl.setPixelRatio(pr); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    gl.getDrawingBufferSize(U.uRes.value); uB.uPx.value = pr * H / 800; largo = W / H > 1.05; const th = Math.tan(35 * Math.PI / 360), a = W / H, D = (meia, min) => Math.max(min, meia / (th * a));
    const d0 = largo ? D(5.6, 12.5) : D(3.15, 13), d1 = largo ? D(3.3, 6) : D(1.35, 6), dS = largo ? D(5.4, 9.6) : D(2.72, 10), hv = d => d * th;
    const X = largo ? 1 : 0, SX = largo ? Math.min(2.7, dS * th * a - 2.75) : 0, gap = largo ? 10 : Math.max(11, hv(dS) * 1.75), ys = [0, 1, 2, 3, 4].map(i => 1 - i * gap), yc = 1 - 5 * gap; fim = 1 - yc;
    est.forEach((e, i) => (e.g.pos0 = null, e.g).position.set((i % 2 ? -1 : 1) * SX, ys[i], -20)); comp.position.set(X * Math.min(2.6, SX + .2), yc, -20); comp.scale.setScalar(largo ? .82 : .74); { const q = est[0].sol2.find(x => x[0] === viol); q[1] = largo ? -.92 : -.6; q[2] = largo ? -.74 : -.84; viol.scale.setScalar(largo ? .54 : .46); }
    const x0 = largo ? -Math.min(2.5, d0 * th * a - 5.2) : 0, desce = d => largo ? 0 : hv(d) * .36;
    sobe = largo ? 1.15 : hv(d0) * .28;
    ks = [[v3(x0, 3.55 - desce(d0), d0), v3(x0, 2.35 - desce(d0) * 1.0, 0)], [v3(OC.x - (largo ? hv(d1) * a * .42 : 0), OC.y - desce(d1) * .9, d1), v3(OC.x - (largo ? hv(d1) * a * .42 : 0), OC.y - desce(d1) * .9, 0)],
      ...ys.map(y => [v3(0, y - desce(dS), -20 + dS), v3(0, y - desce(dS), -20)]), [v3(0, yc - desce(dS), -20 + dS), v3(0, yc - desce(dS), -20)], [v3(0, yc + 10, -20 + dS), v3(0, yc + 14, -20)]];
  }
  const p = v3(), l = v3(), mouse = { x: 0, y: 0, tx: 0, ty: 0 }; addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; }, { passive: true });
  let t0 = null; const mola = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -9 * x) * Math.cos(x * 9);
  function quadro(f, tempo, dt) {
    if (t0 === null) t0 = tempo; const t = tempo - t0; U.uT.value = t; const i = Math.min(7, Math.floor(f)), fr = f - i, e = sm(.16, .86, fr), g = i + e;
    mouse.x += (mouse.tx - mouse.x) * (1 - Math.pow(.94, dt * 60)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.pow(.94, dt * 60));
    // superfície
    const intro = mola((t - .15) / 1.9), volta = g > 7.52, cai = volta ? 1 - sm(7.52, 7.97, g) : sm(.18, .92, g); mAgua.uAlt.value = intro * (1 - cai * .93); mAgua.uAbre.value = cai; mAgua.uSome.value = volta ? 1 : 1 - sm(.55, 1, g) * .96;
    letras.forEach((L, k) => { const n = mola((t - .35 - Math.min(k, 2) * .16) / 1.8), fica = k > 1; L.position.y = (k === 3 ? OC.y : 0) - (1 - n) * 5 - (fica && !volta ? 0 : cai * cai * 6.4) + Math.sin(t * .9 + k) * .03 * (1 - cai); if (k < 2) L.rotation.z = cai * (k ? -.25 : .3) * .4; });
    cruz.rotation.z = volta ? -cai * 2 : -sm(.3, 1.6, g) * 3.6; cruz.position.z = volta ? 0 : -sm(1.02, 1.32, g) * 7; cruz.scale.setScalar(1);
    const passa = g > 1 ? clamp((g - 1) / .52) : 0; portal.material.uniforms.uAbreP.value = volta ? 0 : sm(.42, .95, g) * 1.001; portal.position.y = letras[2].position.y + OC.y;
    // câmera
    if (i === 1) { const A = ks[1], B = ks[2]; if (e < .5) { const k = e / .5, kk = k * k * (3 - 2 * k); p.set(mix(A[0].x, OC.x, sm(0, .7, k)), mix(A[0].y, OC.y, sm(0, .7, k)), mix(A[0].z, -1.2, kk)); l.set(p.x, p.y, p.z - 10); } else { const k = sm(0, 1, (e - .5) / .5); p.set(mix(OC.x, B[0].x, k), mix(OC.y, B[0].y, k), mix(-1.2, B[0].z, k)); l.set(p.x, p.y, p.z - 10); } }
    else { const A = ks[i], B = ks[i + 1]; p.lerpVectors(A[0], B[0], e); l.lerpVectors(A[1], B[1], e); if (i > 1 && i < 7) { p.z += Math.sin(e * Math.PI) * 1.5; } }
    if (volta) { p.set(0, 3.4 - sobe, ks[0][0].z + 1.5 + cai * 2); l.set(0, 2.2 - sobe, 0); }
    const fora = volta || (p.z > .02 && g < 2); mar.visible = !volta; cam.position.copy(p); cam.position.x += mouse.x * (fora ? .9 : .7); cam.position.y -= mouse.y * .45; cam.lookAt(l); cam.rotation.z += Math.sin(e * Math.PI) * (i > 1 && i < 6 ? (i % 2 ? .05 : -.05) : 0);
    sup.visible = fora; U.uDentro.value = fora ? 0 : 1; const fn = fora ? T.EqualStencilFunc : T.AlwaysStencilFunc; if (mats[0].stencilFunc !== fn) mats.forEach(q => q.stencilFunc = fn);
    U.uFundo.value = clamp((1 - p.y) / fim) * (1 - sm(7.05, 8, g)); U.uLinha.value = mix(1.5, -.2, sm(7.08, 7.5, g)); uB.uCam.value.copy(cam.position); uB.uSobe.value = sm(7, 8, g); bolhas.visible = !fora || (g > .6 && !volta); bolhas.material.uniforms.uT.value = t;
    est.forEach((s, k) => { const d = g - (k + 2); s.g.visible = Math.abs(d) < 1.25 || (k === 0 && g < 2); if (!s.g.visible) return; s.g.rotation.y = clamp(-d, -1, 1) * .75 * (k % 2 ? -1 : 1) + mouse.x * .28; s.g.rotation.x = mouse.y * .18; s.gira.forEach(([o, v]) => o.rotation.z = t * v + d * 1.4); s.sol2.forEach(([o, x, y, q]) => { o.position.y = y + Math.sin(t * .8 + q) * .035; o.position.x = x + d * (x > 0 ? .5 : -.5); if (o.geometry === xGeo) { o.rotation.z = t * .3 + q; o.rotation.y = t * .5; } }); });
    { const s0 = est[0].g, k = sm(1.3, 1.95, g), z0 = mix(-9, -20, k), q = (cam.position.z - z0) / Math.max(.4, cam.position.z); if (!s0.pos0) s0.pos0 = s0.position.clone(); if (k < 1 && g < 2) { const px = fora ? cam.position.x + (OC.x - cam.position.x) * q : OC.x, py = fora ? cam.position.y + (OC.y - cam.position.y) * q : OC.y; s0.position.set(mix(px, s0.pos0.x, k), mix(py, s0.pos0.y, k), z0); s0.scale.setScalar(mix(2.0, 2.2, k)); s0.rotation.y *= k; } else s0.position.copy(s0.pos0); }
    comp.visible = g > 6.1 && g < 7.7; if (comp.visible) { const T0 = t * 2.3, idx = Math.floor(T0), ph = T0 - idx, ab = 1 + sm(7.05, 7.7, g) * 1.6; rodas.forEach((r, k) => { const at = idx % r.n; r.bs.forEach((b, j) => { const on = j === at; b.scale.setScalar(on ? 2.5 - ph * 1.1 : j === 0 ? 1.35 : 1); b.material.color.set(0).setStyle(on ? AM : j === 0 ? CL : BR, T.LinearSRGBColorSpace); }); r.an.material.opacity = at === 0 ? 1 - ph * .4 : .6; }); comp.scale.setScalar((largo ? .82 : .74) * ab); cz2.rotation.z = -Math.floor(T0) * Math.PI / 2 - sm(0, .35, ph) * Math.PI / 2; comp.rotation.y = mouse.x * .3; comp.rotation.x = mouse.y * .2; }
    gl.render(cena, cam); return !fora && g < 7.4;
  }
  medir(); return { medir, quadro };
}
