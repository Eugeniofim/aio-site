import Lenis from '../vendor/lenis.mjs';
import { criarCena } from './cena.js';
const D = window.AIO, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], B = document.body;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lenis = calmo ? null : new Lenis({ lerp: .1, anchors: true, prevent: () => false }); if (lenis) window.lenis = lenis;
// menu: leva até a parte certa mesmo com a rolagem suave ainda em movimento
if (lenis) document.addEventListener('click', ev => { const a = ev.target.closest('a[href^="#"]'), alvo = a && a.hash.length > 1 && document.querySelector(a.hash); if (!alvo || ev.metaKey || ev.ctrlKey) return; ev.preventDefault(); history.replaceState(null, '', a.hash); lenis.scrollTo(alvo, { duration: 1.4 }); alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true }); });

// ---------- abertura ----------
const sec = $('#mergulho'), falas = $$('.fala'), cv = $('#gl'); let cena = null, f = 0, ant = 0, vivo = true;
const alvo = () => { const r = sec.getBoundingClientRect(); return Math.min(8, Math.max(0, -r.top / (r.height - innerHeight) * 8)); };
const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function laco(ms) {
  requestAnimationFrame(laco); if (lenis) lenis.raf(ms); const t = ms / 1000, dt = Math.min(.05, t - ant || .016); ant = t;
  B.classList.toggle('rolou', sec.getBoundingClientRect().bottom < 70); if (!vivo || !cena) return;
  const a = alvo(); f += (a - f) * (1 - Math.pow(.9, dt * 60)); if (Math.abs(a - f) < .0005) f = a;
  const fundo = cena.quadro(f, t, dt); B.classList.toggle('fundo', fundo && sec.getBoundingClientRect().bottom > 60);
  falas.forEach((e, i) => { const d = f - i, o = 1 - suave(.24, .44, Math.abs(d)); e.style.opacity = o; e.style.visibility = o < .01 ? 'hidden' : 'visible'; e.style.transform = `translate3d(0,${(-d * 90).toFixed(1)}px,0)`; });
  const c = 1 - suave(.05, .3, f); $('.cue').style.opacity = c; $('.assina').style.opacity = c;
}
const plano = () => B.classList.add('sem3d'), espera = setTimeout(() => { if (!cena) plano(); }, 12000);
if (calmo) plano(); else criarCena(cv).then(c => { clearTimeout(espera); if (B.classList.contains('sem3d')) return; cena = c; B.classList.add('pronta'); f = alvo(); addEventListener('resize', () => c.medir()); }).catch(e => { console.warn(e); plano(); });
new IntersectionObserver(([x]) => { vivo = x.isIntersecting; if (!vivo) B.classList.remove('fundo'); }).observe(sec); requestAnimationFrame(laco);

// ---------- músicas ----------
const au = new Audio(), barra = $('#toca'), faixa = $$('.faixas li'); au.preload = 'none'; let n = -1; const mm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function tocar(i) { if (i === n) return au.paused ? au.play() : au.pause(); n = i; au.src = `${D.r}audio/${D.faixas[i].k}.m4a`; au.play(); $('b', barra).textContent = D.faixas[i].t; barra.hidden = false; }
const pinta = () => { const on = !au.paused; $$('.faixas .tocar').forEach((b, i) => { const s = i === n && on; b.classList.toggle('on', s); faixa[i].classList.toggle('atual', i === n); b.setAttribute('aria-label', `${s ? D.pausar : D.tocar}: ${D.faixas[i].t}`); }); const b = $('.tocar', barra); b.classList.toggle('on', on); b.setAttribute('aria-label', on ? D.pausar : D.tocar); $('.capa').classList.toggle('toca-agora', on); };
$$('.faixas .tocar').forEach((b, i) => b.onclick = () => tocar(i)); $('.tocar', barra).onclick = () => tocar(n); ['play', 'pause'].forEach(e => au.addEventListener(e, pinta));
faixa.forEach((l, i) => l.addEventListener('dblclick', () => tocar(i)));
au.ontimeupdate = () => { if (au.duration) { $('input', barra).value = au.currentTime / au.duration * 1000; $('time', barra).textContent = mm(au.currentTime); $('input', barra).style.setProperty('--p', au.currentTime / au.duration * 100 + '%'); } }; $('input', barra).oninput = e => { if (au.duration) au.currentTime = e.target.value / 1000 * au.duration; }; au.onended = () => tocar((n + 1) % 7);

// ---------- vídeos ----------
const cine = $('#cine'), reel = $('.reel video'), rb = $('.reel button'); let v = 0;
const vid = i => i === 7 ? { y: D.doc, t: D.docT } : i === 8 ? { f: `${D.r}video/filme-colagem.mp4`, t: D.filmeT } : D.faixas[i];
function tela(i) { v = (i + 9) % 9; const x = vid(v); au.pause(); reel.pause(); $('#tela-t').textContent = x.t;
  $('#tela').innerHTML = x.f ? `<video src="${x.f}" controls autoplay playsinline></video>` : `<iframe src="https://www.youtube-nocookie.com/embed/${x.y}?autoplay=1&rel=0" title="${x.t}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
  if (!cine.open) { cine.showModal(); if (lenis) lenis.stop(); } }
$$('.cl').forEach(a => a.onclick = e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); tela(+a.dataset.v); });
$$('[data-ir]', cine).forEach(b => b.onclick = () => tela(v + +b.dataset.ir)); $('.fecha', cine).onclick = () => cine.close(); cine.onclick = e => { if (e.target === cine) cine.close(); };
cine.addEventListener('close', () => { $('#tela').innerHTML = ''; if (lenis) lenis.start(); });
$$('[data-clipe]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); tela(+a.dataset.clipe); }));
rb.onclick = () => { reel.play(); }; reel.addEventListener('play', () => { au.pause(); reel.controls = true; rb.hidden = true; }); reel.addEventListener('ended', () => { reel.controls = false; rb.hidden = false; reel.load(); }); au.addEventListener('play', () => reel.pause());
if (!calmo) { const ob = new IntersectionObserver(L => L.forEach(({ target: q, isIntersecting: s }) => { if (s) { if (!q.src) q.src = q.dataset.src; q.play().then(() => q.classList.add('vai')).catch(() => {}); } else q.pause(); }), { threshold: .3 }); $$('.clipes video').forEach(q => ob.observe(q)); }

// ---------- abas ----------
const grupo = (bs, fn) => bs.forEach(b => b.onclick = () => { bs.forEach(x => x.setAttribute('aria-pressed', x === b)); fn(b); if (lenis) lenis.resize(); });
let aba = 'c'; grupo($$('[data-aba]'), b => { aba = b.dataset.aba; $$('[data-txt]').forEach(t => t.hidden = t.dataset.txt !== aba); }); grupo($$('[data-t]'), b => $$('[data-s]').forEach(s => s.hidden = s.dataset.s !== b.dataset.t));
$('.copiar').onclick = async e => { const t = $$(`[data-txt="${aba}"] p`).map(p => p.textContent).join('\n\n'); try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; B.append(a); a.select(); document.execCommand('copy'); a.remove(); } e.target.textContent = D.copiado; setTimeout(() => e.target.textContent = D.copiar, 1800); };
