/* =========================================================
   DJ DEIVID CARVALHO — main.js
   GSAP + ScrollTrigger + Lenis
   ========================================================= */
{
/* ---------- DADOS EDITÁVEIS ---------- */

// Link principal de contratação (WhatsApp)
const WHATSAPP = 'https://wa.me/5566992004272?text=Ol%C3%A1%20DJ%20Deivid%20Carvalho%2C%20gostaria%20de%20consultar%20disponibilidade%20para%20um%20evento.';

// Agenda: quando o site está no Cloudflare, ela vem do painel (/admin) pela API /api/agenda.
// Esta lista é só a reserva, usada se a API não responder (ex.: abrindo o arquivo no computador).
const AGENDA_RESERVA = [
  { data: '2026-12-04', status: 'confirmado', eventos: [{ nome: 'Formatura Filinto' }] },
  { data: '2026-12-05', status: 'confirmado', eventos: [{ nome: 'Confraternização', periodo: 'Tarde' }, { nome: 'Formatura Filinto', periodo: 'Noite' }] },
  { data: '2026-12-12', status: 'confirmado', eventos: [{ nome: 'Confraternização', periodo: 'Dia' }, { nome: 'Festa da Unimed', periodo: 'Noite' }] },
  { data: '2026-12-18', status: 'confirmado', eventos: [{ nome: 'Confraternização Pop Dentes' }] },
  { data: '2026-12-19', status: 'confirmado', eventos: [{ nome: 'Formatura Militar' }] },
  { data: '2026-12-31', status: 'confirmado', eventos: [{ nome: 'Réveillon das Águas / Réveillon de Outro Mundo' }] },
];

// Momentos ao vivo (Click Cards + carrossel). Troque print-X.webp / clip-X.mp4 em /assets.
const MOMENTOS = [
  { img: 'assets/prints/print-1.webp', vid: 'assets/videos/clip-1.mp4', tag: '[LIVE // PALCO]',     tipo: 'Show em palco',     titulo: 'Palco & LED',      texto: 'O nome no telão, a pista na mão: set desenhado para a energia de um grande palco.' },
  { img: 'assets/prints/print-2.webp', vid: 'assets/videos/clip-2.mp4', tag: '[LIVE // CABINE]',    tipo: 'Cabine',            titulo: 'Na cabine',        texto: 'Domínio técnico e mixagens avançadas, com leitura de pista em tempo real.' },
  { img: 'assets/prints/print-3.webp', vid: 'assets/videos/clip-3.mp4', tag: '[CASAMENTO // PISTA]', tipo: 'Casamento',         titulo: 'Pista dos noivos', texto: 'Trilha sob medida para refletir a identidade do casal, da entrada à última música.' },
  { img: 'assets/prints/print-4.webp', vid: 'assets/videos/clip-4.mp4', tag: '[SUNSET // OPEN AIR]', tipo: 'Open air',          titulo: 'Pôr do sol',       texto: 'Set ao ar livre, acompanhando o clima do evento até a noite.' },
  { img: 'assets/prints/print-5.webp', vid: 'assets/videos/clip-5.mp4', tag: '[CLUB // NOITE]',      tipo: 'Clube',             titulo: 'Noite de club',    texto: 'Lançamentos de ponta e hits consagrados nas baladas mais disputadas.' },
  { img: 'assets/prints/print-6.webp', vid: 'assets/videos/clip-6.mp4', tag: '[FESTIVAL // PALCO]',  tipo: 'Festival',          titulo: 'Grande palco',     texto: 'Show completo com atrações em cena e o público inteiro na mesma vibe.' },
  { img: 'assets/prints/print-7.webp', vid: 'assets/videos/clip-7.mp4', tag: '[PISTA // ENERGIA]',   tipo: 'Festa social',      titulo: 'Ninguém parado',   texto: 'Os hits que ninguém consegue ouvir parado, na hora certa.' },
  { img: 'assets/prints/print-8.webp', vid: 'assets/videos/clip-8.mp4', tag: '[LIVE // LED]',        tipo: 'Evento ao ar livre', titulo: 'Luz & som',        texto: 'Uma experiência vibrante e contagiante do início ao fim.' },
];

// Textos das 4 abas de pilares
const PILARES = [
  { t: 'Desde 2008 nas Pick-ups', p: 'Quase duas décadas de domínio técnico, pesquisa musical e mixagens avançadas.' },
  { t: 'Open Format Sob Medida', p: 'Lançamentos de ponta + hits consagrados, desenhados para a identidade de cada contratante.' },
  { t: 'Sociais & Corporativos', p: 'Casamentos, formaturas, aniversários e grandes marcas — com a mesma entrega.' },
  { t: 'Experiência de Pista', p: 'Leitura impecável e energia do início ao fim. Ninguém fica parado.' },
];

/* ---------- utilitários ---------- */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const pad = n => String(n).padStart(2, '0');
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
const hasGsap = typeof window.gsap !== 'undefined';

// Aponta todos os botões de contratação para o WhatsApp
$$('[data-wa]').forEach(a => { a.href = WHATSAPP; a.target = '_blank'; a.rel = 'noopener'; });
// Medição pronta para anúncios: cada clique no WhatsApp avisa o Google Tag / Meta Pixel,
// se eles estiverem instalados (nada é carregado aqui). Evento: "whatsapp_click".
$$('[data-wa]').forEach(a => a.addEventListener('click', () => {
  const local = (a.closest('[id]') || {}).id || 'site';
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: 'whatsapp_click', local });
  if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { method: 'whatsapp', local });
  if (typeof window.fbq === 'function') window.fbq('track', 'Contact', { method: 'whatsapp' });
}));

/* ---------- Agenda (vem do painel) ---------- */
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const STATUS_TXT = { confirmado: 'CONFIRMADO', 'a-confirmar': 'A CONFIRMAR', esgotado: 'DATA FECHADA' };
function renderAgenda(lista) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const prox = (lista || [])
    .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d.data) && new Date(d.data + 'T12:00:00') >= hoje) // esconde datas que já passaram
    .sort((a, b) => a.data.localeCompare(b.data));
  // título: mês das próximas datas (ou "Próximas datas" se atravessar meses)
  const meses = [...new Set(prox.map(d => d.data.slice(0, 7)))];
  const titulo = meses.length === 1 ? MESES[+meses[0].slice(5, 7) - 1] : 'Próximas datas';
  $('#agendaMes').textContent = titulo;
  const row = $$('.irow')[4];
  if (row) { $('.t', row).textContent = 'Agenda ' + (meses.length === 1 ? titulo : ''); row.dataset.card = `Agenda|05|#050505|#F4F4F0`; }
  if (!prox.length) {
    $('#agendaList').innerHTML = '<li class="arow"><div class="arow__ev" style="grid-column:1/-1"><div>Agenda em atualização. Consulte sua data pelo WhatsApp.</div></div></li>';
    return;
  }
  $('#agendaList').innerHTML = prox.map(d => {
    const [ano, mes, dia] = d.data.split('-').map(Number);
    const wd = DIAS[new Date(ano, mes - 1, dia).getDay()];
    const evs = (d.eventos || []).map(e => `<div>${esc(e.nome)}${e.periodo ? `<em>${esc(e.periodo)}</em>` : ''}</div>`).join('');
    return `<li class="arow">
      <div class="arow__date">${pad(dia)}.${pad(mes)}<small>${esc(wd)}</small></div>
      <div class="arow__ev">${evs}</div>
      <span class="status">${STATUS_TXT[d.status] || 'CONFIRMADO'}</span></li>`;
  }).join('');
}
renderAgenda(AGENDA_RESERVA);
fetch('/api/agenda', { cache: 'no-store' })
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(j => { if (Array.isArray(j.agenda)) { renderAgenda(j.agenda); window.ScrollTrigger && ScrollTrigger.refresh(); } })
  .catch(() => {}); // sem API: fica a lista reserva

/* ---------- Carrossel ---------- */
const track = $('#track');
track.innerHTML = MOMENTOS.map((m, i) => `
  <figure class="slide">
    <div class="media media--hover media--line" data-cursor="VER">
      <span class="media__tag">${esc(m.tag)}</span>
      <img src="${esc(m.img)}" alt="${esc(m.titulo)}" width="478" height="850" loading="lazy" decoding="async">
      <video data-src="${esc(m.vid)}" muted loop playsinline preload="none"></video>
    </div>
    <p>${esc(m.titulo)} <span>${pad(i + 1)}</span></p>
  </figure>`).join('');
const slideBy = dir => { const w = $('.slide', track).getBoundingClientRect().width + 20; track.scrollBy({ left: dir * w, behavior: 'smooth' }); };
$('#trPrev').addEventListener('click', () => slideBy(-1));
$('#trNext').addEventListener('click', () => slideBy(1));
track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') slideBy(1); if (e.key === 'ArrowLeft') slideBy(-1); });
// arrastar com o mouse
{ let down = false, sx = 0, sl = 0, moved = false;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; });
  addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; track.classList.add('is-drag'); } track.scrollLeft = sl - dx; });
  addEventListener('pointerup', () => { if (!down) return; down = false; track.classList.remove('is-drag'); });
  track.addEventListener('click', e => { if (moved) e.preventDefault(); }, true);
}

/* ---------- Vídeos no hover (cards com data-src) ---------- */
function bindHoverVideo(root = document) {
  $$('.media--hover', root).forEach(m => {
    const v = $('video[data-src]', m); if (!v) return;
    const play = () => { if (saveData) return; if (!v.src) v.src = v.dataset.src; m.classList.add('is-live'); v.play().catch(() => {}); };
    const stop = () => { m.classList.remove('is-live'); v.pause(); };
    m.addEventListener('mouseenter', play); m.addEventListener('mouseleave', stop);
  });
}
bindHoverVideo();

/* ---------- Vídeos leves: só baixam e tocam quando aparecem na tela ---------- */
const saveData = !!(navigator.connection && navigator.connection.saveData);
const lazyVideos = $$('video.lazyv');
if ('IntersectionObserver' in window && !reduce && !saveData) {
  const vio = new IntersectionObserver(entries => entries.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); }
    else if (v.src) v.pause();
  }), { rootMargin: '200px 0px' });
  window.__startVideos = () => lazyVideos.forEach(v => vio.observe(v)); // começa depois do "Entrar"
}
// economia de dados ou movimento reduzido: fica só a imagem (poster)

/* ---------- Relógio de MT ---------- */
const clock = $('#clock');
const tick = () => { try { clock.textContent = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Cuiaba' }).format(new Date()); } catch (e) { clock.textContent = ''; } };
tick(); setInterval(tick, 30000);

/* ---------- Showreel modal ---------- */
const modal = $('#modal'), mv = $('#modalVideo');
$('#playReel').addEventListener('click', () => { modal.classList.add('is-open'); document.body.classList.add('is-locked'); lenis && lenis.stop(); mv.play().catch(() => {}); });
const closeModal = () => { modal.classList.remove('is-open'); mv.pause(); document.body.classList.remove('is-locked'); lenis && lenis.start(); };
$('#closeModal').addEventListener('click', closeModal);
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

/* ---------- Cursor ---------- */
const cursor = $('.cursor'), cLabel = $('.cursor__dot span');
if (finePointer) {
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
  addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; });
  (function loop() { cx += (x - cx) * .22; cy += (y - cy) * .22; cursor.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
  document.addEventListener('mouseover', e => {
    const lab = e.target.closest('[data-cursor]');
    const hov = e.target.closest('a,button,.tab,.irow');
    cursor.classList.toggle('is-label', !!lab);
    cursor.classList.toggle('is-hover', !!hov && !lab);
    if (lab) cLabel.textContent = lab.dataset.cursor;
  });
}

/* ---------- Abas dos pilares ---------- */
const tabs = $$('.tab'), pImgs = $$('#pillarStage img'), ind = $('#tabInd');
let tabIdx = 0, tabTimer;
function setTab(i, user) {
  tabIdx = i;
  tabs.forEach((t, k) => { t.classList.toggle('is-active', k === i); t.setAttribute('aria-selected', k === i); });
  pImgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
  ind.style.transform = `translateX(${i * 100}%)`;
  const T = $('#pillarTitle'), P = $('#pillarText');
  if (hasGsap && !reduce) {
    gsap.to([T, P], { opacity: 0, y: -14, duration: .25, onComplete() {
      T.textContent = PILARES[i].t; P.textContent = PILARES[i].p;
      gsap.fromTo([T, P], { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .6, stagger: .06, ease: 'power3.out' });
    } });
  } else { T.textContent = PILARES[i].t; P.textContent = PILARES[i].p; }
  if (user) clearInterval(tabTimer);
}
tabs.forEach((t, i) => t.addEventListener('click', () => setTab(i, true)));
tabTimer = setInterval(() => { if (document.visibilityState === 'visible') setTab((tabIdx + 1) % 4); }, 6000);

/* ---------- Menu ---------- */
const menu = $('#menu'), openBtn = $('#openMenu'), menuImgs = $$('#menuMedia img');
let menuOpen = false, menuTl;
$$('.menu__link').forEach(l => {
  l.addEventListener('mouseenter', () => menuImgs.forEach((im, k) => im.classList.toggle('is-on', k === +l.dataset.prev)));
  l.addEventListener('click', e => { e.preventDefault(); const id = l.getAttribute('href'); toggleMenu(false, () => goTo(id)); });
});
function toggleMenu(open, after) {
  menuOpen = open; openBtn.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open);
  if (!hasGsap) { menu.classList.toggle('is-open', open); $('.menu__nav').style.transform = open ? 'none' : ''; $('.menu__side').style.transform = open ? 'none' : ''; after && after(); return; }
  if (open) {
    menu.classList.add('is-open'); lenis && lenis.stop();
    menuTl = gsap.timeline()
      .to('.menu__nav', { y: 0, duration: .9, ease: 'expo.inOut' })
      .to('.menu__side', { y: 0, duration: .9, ease: 'expo.inOut' }, 0)
      .from('.menu__link > span:first-child', { yPercent: 120, opacity: 0, stagger: .06, duration: .7, ease: 'power3.out' }, .45)
      .from('.menu__card', { scale: .85, rotate: -4, opacity: 0, duration: .8, ease: 'power3.out' }, .5);
  } else {
    gsap.timeline({ onComplete() { menu.classList.remove('is-open'); lenis && lenis.start(); after && after(); } })
      .to('.menu__nav', { y: '-100%', duration: .8, ease: 'expo.inOut' })
      .to('.menu__side', { y: '100%', duration: .8, ease: 'expo.inOut' }, 0);
  }
}
openBtn.addEventListener('click', () => toggleMenu(!menuOpen));
$('#closeMenu').addEventListener('click', () => toggleMenu(false));
addEventListener('keydown', e => { if (e.key === 'Escape') { if (menuOpen) toggleMenu(false); if (modal.classList.contains('is-open')) closeModal(); if (ccx.classList.contains('is-open')) closeCard(); } });

/* ---------- Índice: card flutuante seguindo o cursor ---------- */
const fc = $('#floatcard');
if (finePointer) {
  let fx = 0, fy = 0, tx = 0, ty = 0, rot = 0, active = false;
  $$('.irow').forEach(r => {
    r.addEventListener('mouseenter', () => {
      const [t, n, bg, fg] = r.dataset.card.split('|');
      fc.querySelector('b').textContent = t; fc.querySelector('strong').textContent = n;
      fc.style.background = bg; fc.style.color = fg; active = true;
      hasGsap ? gsap.to(fc, { opacity: 1, scale: 1, duration: .45, ease: 'power3.out' }) : (fc.style.opacity = 1);
    });
    r.addEventListener('mouseleave', () => { active = false; hasGsap ? gsap.to(fc, { opacity: 0, scale: .6, duration: .35 }) : (fc.style.opacity = 0); });
  });
  addEventListener('mousemove', e => { tx = e.clientX + 120; ty = e.clientY; });
  (function loop() {
    const dx = tx - fx; fx += dx * .14; fy += (ty - fy) * .14; rot += ((dx * .05) - rot) * .1;
    if (active || +getComputedStyle(fc).opacity > 0) fc.style.left = fx + 'px', fc.style.top = fy + 'px', fc.style.rotate = Math.max(-12, Math.min(12, rot)) + 'deg';
    requestAnimationFrame(loop);
  })();
}

/* ---------- Click Cards ---------- */
const pile = $('#ccPile'), ccx = $('#ccx');
let cur = 0;
pile.innerHTML = MOMENTOS.map((m, i) => `
  <div class="cc__card" data-i="${i}">
    ${i === 0 ? '<div class="cc__shadow"></div>' : ''}
    <div class="media media--line"><img src="${esc(m.img)}" alt="${esc(m.titulo)}" width="478" height="850" loading="lazy" decoding="async"></div>
  </div>`).join('');
const cards = $$('.cc__card', pile);
function layoutPile(animate = true) {
  cards.forEach((c, i) => {
    const pos = (i - cur + cards.length) % cards.length; // 0 = topo
    const sh = $('.cc__shadow', pile); if (pos === 0 && sh && sh.parentElement !== c) c.prepend(sh);
    const props = { zIndex: cards.length - pos, rotate: pos === 0 ? 0 : (pos % 2 ? 1 : -1) * (pos * 3), x: pos * 10, y: pos * -6, opacity: pos > 3 ? 0 : 1, scale: 1 - pos * .03 };
    if (hasGsap && animate && !reduce) gsap.to(c, { ...props, duration: .7, ease: 'power3.out' });
    else Object.assign(c.style, { zIndex: props.zIndex, transform: `translate(${props.x}px,${props.y}px) rotate(${props.rotate}deg) scale(${props.scale})`, opacity: props.opacity });
  });
  $('#ccCount').textContent = `${pad(cur + 1)} / ${pad(cards.length)}`;
  $('#ccTag').textContent = MOMENTOS[cur].tag;
}
layoutPile(false);
const step = d => {
  if (hasGsap && !reduce && d > 0) {
    const top = cards[cur];
    gsap.to(top, { x: 260, rotate: 16, opacity: 0, duration: .35, ease: 'power2.in', onComplete() { cur = (cur + 1) % cards.length; layoutPile(); } });
  } else { cur = (cur + d + cards.length) % cards.length; layoutPile(); }
};
$('#ccNext').addEventListener('click', () => step(1));
$('#ccPrev').addEventListener('click', () => step(-1));

function fillCard() {
  const m = MOMENTOS[cur];
  $('#ccxVideo').src = m.vid; $('#ccxBg').src = m.vid;
  $('#ccxVideo').play().catch(() => {}); $('#ccxBg').play().catch(() => {});
  $('#ccxTitle').textContent = m.titulo; $('#ccxText').textContent = m.texto;
  $('#ccxType').textContent = m.tipo; $('#ccxN').textContent = `${pad(cur + 1)} / ${pad(MOMENTOS.length)}`;
}
function openCard() {
  fillCard(); ccx.classList.add('is-open'); ccx.setAttribute('aria-hidden', 'false'); ccx.scrollTop = 0;
  document.body.classList.add('is-locked'); lenis && lenis.stop();
  if (hasGsap && !reduce) {
    const r = cards[cur].getBoundingClientRect(), f = $('#ccxFrame').getBoundingClientRect();
    const tl = gsap.timeline();
    tl.to('#ccEnter span', { y: () => gsap.utils.random(-120, 120), x: () => gsap.utils.random(-80, 80), rotate: () => gsap.utils.random(-60, 60), opacity: 0, duration: .5, stagger: .03, ease: 'power2.in' })
      .fromTo('#ccxFrame', { clipPath: `inset(${r.top - f.top}px ${f.right - r.right}px ${f.bottom - r.bottom}px ${r.left - f.left}px)` }, { clipPath: 'inset(0px 0px 0px 0px)', duration: 1, ease: 'expo.inOut' }, .1)
      .fromTo(ccx, { backgroundColor: 'rgba(5,5,5,0)' }, { backgroundColor: 'rgba(5,5,5,1)', duration: .4 }, .1)
      .from('.ccx__body > *, .ccx__pager', { y: 40, opacity: 0, stagger: .08, duration: .7, ease: 'power3.out' }, .7)
      .from('#ccxClose', { scale: 0, duration: .5, ease: 'back.out(2)' }, .9);
  }
}
function closeCard() {
  const done = () => { ccx.classList.remove('is-open'); ccx.setAttribute('aria-hidden', 'true'); $('#ccxVideo').pause(); $('#ccxBg').pause(); document.body.classList.remove('is-locked'); lenis && lenis.start(); layoutPile(false); };
  if (hasGsap && !reduce) {
    gsap.to(ccx, { opacity: 0, duration: .4, onComplete() { done(); gsap.set(ccx, { opacity: 1 }); } });
    gsap.to('#ccEnter span', { x: 0, y: 0, rotate: 0, opacity: 1, duration: .8, stagger: .03, ease: 'power3.out', delay: .3 });
  } else done();
}
pile.addEventListener('click', openCard);
$('#ccEnter').addEventListener('click', openCard);
$('#ccxClose').addEventListener('click', closeCard);
$('#ccxBack').addEventListener('click', closeCard);
$('#ccxNext').addEventListener('click', () => { cur = (cur + 1) % MOMENTOS.length; fillCard(); });
$('#ccxPrev').addEventListener('click', () => { cur = (cur - 1 + MOMENTOS.length) % MOMENTOS.length; fillCard(); });

/* ---------- Navegação suave ---------- */
let lenis = null;
function goTo(id) {
  const el = $(id); if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}
$$('a[href^="#"]').forEach(a => {
  if (a.classList.contains('menu__link')) return;
  a.addEventListener('click', e => { const id = a.getAttribute('href'); if (id.length > 1 && $(id)) { e.preventDefault(); goTo(id); } });
});

/* =========================================================
   ANIMAÇÕES (só com GSAP)
   ========================================================= */
const loader = $('#loader');
function unlock() { document.body.classList.remove('is-locked'); loader.remove(); window.__startVideos && window.__startVideos(); }

if (!hasGsap) {
  document.documentElement.classList.remove('js');
  $('#count').textContent = '100'; unlock();
  $('#jackMedia').style.clipPath = 'none'; $('#jackTxt').style.opacity = 1;
  $$('#statement').forEach(e => e.style.opacity = 1);
} else {
  gsap.registerPlugin(ScrollTrigger);

  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  /* --- Preloader: 00 → 100, logo revelada, botão ENTRAR --- */
  const cnt = { v: 0 };
  gsap.set('.hero__title .ln > span', { yPercent: 110 });
  gsap.set('#heroPhoto', { opacity: 0, y: 60 });
  gsap.timeline()
    .to(cnt, { v: 100, duration: reduce ? .1 : 2.2, ease: 'power2.inOut', onUpdate() { $('#count').textContent = pad(Math.round(cnt.v)); } })
    .to('.loader__logo', { clipPath: 'inset(0 0% 0 0)', duration: reduce ? .1 : 2.2, ease: 'power2.inOut' }, 0)
    .to('#loadbar', { scaleX: 1, duration: reduce ? .1 : 2.2, ease: 'power2.inOut' }, 0)
    .to('#enter', { opacity: 1, y: 0, duration: .6, ease: 'power3.out', onComplete() { loader.classList.add('is-ready'); $('#enter').focus({ preventScroll: true }); } });

  let entered = false;
  const enterSite = () => {
    if (entered || !loader.classList.contains('is-ready')) return; entered = true;
    gsap.timeline({ onComplete: () => { unlock(); lenis && lenis.start(); } })
      .to('.loader__inner, #enter, #loadbar', { opacity: 0, duration: .35 })
      .to('.loader__half--l', { xPercent: -100, duration: 1.1, ease: 'expo.inOut' }, .2)
      .to('.loader__half--r', { xPercent: 100, duration: 1.1, ease: 'expo.inOut' }, .2)
      .to('.hero__title .ln > span', { yPercent: 0, duration: 1.1, stagger: .09, ease: 'expo.out' }, .75)
      .to('#heroPhoto', { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out' }, .8)
      .from('.badge, .arrowcircle', { scale: 0, duration: .9, stagger: .1, ease: 'back.out(1.6)' }, 1.1)
      .from('.header', { y: -40, opacity: 0, duration: .8, ease: 'power3.out' }, 1);
  };
  // clique no botão ou em qualquer lugar da tela de abertura
  loader.addEventListener('click', enterSite);
  addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') enterSite(); });

  /* --- Header muda o botão de menu ao rolar --- */
  ScrollTrigger.create({ start: 80, end: 'max', onToggle: s => $('#header').classList.toggle('is-scrolled', s.isActive) });

  /* --- Header: botão escuro quando passa por fundo dourado --- */
  ['#jack', '.footer'].forEach(sel => ScrollTrigger.create({ trigger: sel, start: 'top 60px', end: 'bottom 60px', onToggle: s => $('#header').classList.toggle('on-gold', s.isActive) }));

  /* --- Reveals genéricos --- */
  $$('.reveal').forEach(el => gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));

  /* --- Hero: profundidade 3D seguindo o mouse --- */
  if (finePointer && !reduce) {
    const ph = $('.hero__photo-in');
    const qx = gsap.quickTo(ph, 'rotationY', { duration: .9, ease: 'power3' });
    const qy = gsap.quickTo(ph, 'rotationX', { duration: .9, ease: 'power3' });
    const qm = gsap.quickTo(ph, 'x', { duration: 1.1, ease: 'power3' });
    $('.hero').addEventListener('mousemove', e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      qx(nx * 14); qy(-ny * 10); qm(nx * -24);
    });
  }
  if (!reduce) {
    // círculos em parallax e reel que "abre" ao rolar (como a referência)
    gsap.to('.arrowcircle', { y: -160, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.badge', { y: -220, rotate: 40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('#heroPhoto img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.fromTo('#reelFrame', { clipPath: 'inset(0% 4% 0% 4%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '#reel', start: 'top 85%', end: 'top 15%', scrub: true } });
    gsap.to('.reel__dot', { y: -200, ease: 'none', scrollTrigger: { trigger: '#reel', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* --- Marquees com aceleração pela velocidade do scroll --- */
  const mqs = $$('[data-marquee]').map(row => {
    const dir = +row.dataset.marquee;
    const tw = gsap.fromTo(row.children, { xPercent: dir > 0 ? 0 : -100 }, { xPercent: dir > 0 ? -100 : 0, duration: row.closest('.strip') ? 38 : 26, ease: 'none', repeat: -1 });
    return tw;
  });
  if (!reduce) ScrollTrigger.create({ onUpdate: s => { const v = Math.min(Math.abs(s.getVelocity()) / 300, 5); mqs.forEach(t => gsap.to(t, { timeScale: 1 + v, duration: .2, overwrite: true, onComplete: () => gsap.to(t, { timeScale: 1, duration: .8 }) })); } });

  /* --- 01: palavras acendendo com o scroll --- */
  const st = $('#statement');
  st.innerHTML = st.textContent.split(' ').map(w => `<span class="w">${esc(w)}</span>`).join(' ');
  gsap.to('#statement .w', { opacity: 1, stagger: .08, ease: 'none', scrollTrigger: { trigger: st, start: 'top 80%', end: 'bottom 40%', scrub: true } });
  gsap.from('.m01 .stat', { y: 40, opacity: 0, stagger: .1, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.m01__grid', start: 'top 85%' } });
  gsap.from('.events li', { y: 24, opacity: 0, stagger: .05, duration: .7, ease: 'power3.out', scrollTrigger: { trigger: '.events', start: 'top 85%' } });

  /* --- 02: prisma 3D gira com o scroll e inclina com o mouse --- */
  const prism = $('#prism');
  const pr = { x: -12, y: -14, z: -6, s: 0 };
  const applyPrism = () => gsap.set(prism, { rotationX: pr.x - pr.s, rotationY: pr.y, rotationZ: pr.z });
  ScrollTrigger.create({ trigger: '.m02', start: 'top bottom', end: 'bottom top', scrub: true, onUpdate: s => { pr.s = s.progress * 270; applyPrism(); } });
  if (finePointer && !reduce) {
    const ph2 = gsap.quickTo('#stagePhoto', 'x', { duration: 1, ease: 'power3' });
    $('.m02').addEventListener('mousemove', e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      gsap.to(pr, { y: -14 + nx * 40, z: -6 + nx * 10, x: -12 + ny * -24, duration: .8, ease: 'power3.out', onUpdate: applyPrism });
      ph2(nx * -30);
    });
  }
  gsap.from('.stage__circle', { scale: .6, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.m02', start: 'top 70%' } });
  gsap.from('#stagePhoto', { yPercent: 18, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.m02', start: 'top 65%' } });

  /* --- 03: entrada da pilha --- */
  gsap.from('#ccPile', { y: 80, opacity: 0, rotate: -6, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.m03', start: 'top 70%' } });
  gsap.from('#ccEnter span', { yPercent: 100, opacity: 0, stagger: .05, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.m03', start: 'top 60%' } });

  /* --- 04: scroll jack — mídia cresce até tela cheia, texto aparece --- */
  const jt = gsap.timeline({ scrollTrigger: { trigger: '#jack', start: 'top top', end: 'bottom bottom', scrub: true } });
  jt.to('#jackMedia', { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', duration: 1 })
    .to('#jackTxt', { opacity: 1, y: 0, duration: .4 }, .7)
    .fromTo('#jackTxt h2', { y: 60 }, { y: 0, duration: .4 }, .7);
  gsap.from('.setcard', { y: 60, opacity: 0, stagger: .12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.sets__grid', start: 'top 85%' } });

  /* --- 05: agenda --- */
  gsap.from('.arow', { y: 40, opacity: 0, stagger: .08, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '#agendaList', start: 'top 85%' } });
  gsap.from('.m05__head h2', { yPercent: 30, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.m05', start: 'top 75%' } });

  /* --- Footer --- */
  gsap.from('.footer__h', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 75%' } });
  gsap.from('.footer__logo', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.footer__logo', start: 'top 95%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
}
}
