/* =========================================================
   DJ DEIVID CARVALHO — Worker (Cloudflare)
   - Serve o site (pasta /public)
   - GET  /api/agenda  → agenda pública (lida pelo site)
   - POST /api/login   → troca a senha por um token de 30 dias
   - PUT  /api/agenda  → salva a agenda (precisa do token)
   A agenda fica guardada no KV (binding AGENDA_KV).
   A senha fica no segredo ADMIN_PASSWORD (wrangler secret put ADMIN_PASSWORD).
   ========================================================= */

const KEY = 'agenda';
const TOKEN_DAYS = 30;

// Agenda inicial (usada só enquanto nada foi salvo pelo painel)
const AGENDA_INICIAL = [
  { data: '2026-12-04', status: 'confirmado', eventos: [{ nome: 'Formatura Filinto', periodo: '' }] },
  { data: '2026-12-05', status: 'confirmado', eventos: [{ nome: 'Confraternização', periodo: 'Tarde' }, { nome: 'Formatura Filinto', periodo: 'Noite' }] },
  { data: '2026-12-12', status: 'confirmado', eventos: [{ nome: 'Confraternização', periodo: 'Dia' }, { nome: 'Festa da Unimed', periodo: 'Noite' }] },
  { data: '2026-12-18', status: 'confirmado', eventos: [{ nome: 'Confraternização Pop Dentes', periodo: '' }] },
  { data: '2026-12-19', status: 'confirmado', eventos: [{ nome: 'Formatura Militar', periodo: '' }] },
  { data: '2026-12-31', status: 'confirmado', eventos: [{ nome: 'Réveillon das Águas / Réveillon de Outro Mundo', periodo: '' }] },
];

const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

/* ---------- token assinado (HMAC-SHA256) ---------- */
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode('agenda-admin:' + secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
async function makeToken(secret) {
  const exp = String(Date.now() + TOKEN_DAYS * 864e5);
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(exp));
  return `${exp}.${b64u(sig)}`;
}
async function checkToken(token, secret) {
  if (!token || !secret) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expected = b64u(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(exp)));
  return safeEqual(expected, sig);
}
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function samePassword(given, real) {
  // compara os hashes para não vazar o tamanho da senha
  const h = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(String(s))));
  return safeEqual(await h(given), await h(real));
}

/* ---------- validação da agenda ---------- */
const STATUS = ['confirmado', 'a-confirmar', 'esgotado'];
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
function sanitize(list) {
  if (!Array.isArray(list)) throw new Error('Formato inválido.');
  if (list.length > 200) throw new Error('Máximo de 200 datas.');
  const out = list.map((d, i) => {
    const data = clean(d?.data, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || isNaN(new Date(data + 'T12:00:00'))) throw new Error(`Data inválida na linha ${i + 1}.`);
    const eventos = (Array.isArray(d?.eventos) ? d.eventos : [])
      .map(e => ({ nome: clean(e?.nome, 120), periodo: clean(e?.periodo, 30) }))
      .filter(e => e.nome).slice(0, 6);
    if (!eventos.length) throw new Error(`A data ${data.split('-').reverse().join('/')} está sem nome de evento.`);
    const status = STATUS.includes(d?.status) ? d.status : 'confirmado';
    return { data, status, eventos };
  });
  return out.sort((a, b) => a.data.localeCompare(b.data));
}

/* ---------- limite simples de tentativas de login ---------- */
async function tooManyTries(env, ip) {
  const k = 'tries:' + ip;
  const n = Number(await env.AGENDA_KV.get(k)) || 0;
  return { n, k, blocked: n >= 8 };
}

/* ---------- SEO: domínio oficial, agenda no HTML e noindex em endereços de teste ---------- */
const CANON = 'www.deividcarvalho.com.br';           // endereço oficial (o Google indexa só este)
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const STATUS_TXT = { confirmado: 'CONFIRMADO', 'a-confirmar': 'A CONFIRMAR', esgotado: 'DATA FECHADA' };
const escHtml = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// Linha da agenda já pronta no HTML (o Google lê as datas sem precisar rodar JavaScript)
function agendaItemHtml(d) {
  const [ano, mes, dia] = d.data.split('-').map(Number);
  const wd = DIAS[new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()];
  const evs = (d.eventos || []).map(e => `<div>${escHtml(e.nome)}${e.periodo ? `<em>${escHtml(e.periodo)}</em>` : ''}</div>`).join('');
  const pad = n => String(n).padStart(2, '0');
  return `<li class="arow"><div class="arow__date">${pad(dia)}.${pad(mes)}<small>${escHtml(wd)}</small></div>` +
    `<div class="arow__ev">${evs}</div><span class="status">${STATUS_TXT[d.status] || 'CONFIRMADO'}</span></li>`;
}

// Página inicial: injeta a agenda atual (datas futuras, horário de Brasília) no HTML
async function paginaInicial(res, env) {
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const saved = await env.AGENDA_KV.get(KEY, 'json');
  const lista = (saved || AGENDA_INICIAL).filter(d => d.data >= hoje).sort((a, b) => a.data.localeCompare(b.data));
  const html = lista.length
    ? lista.map(agendaItemHtml).join('')
    : '<li class="arow"><div class="arow__ev" style="grid-column:1/-1"><div>Agenda em atualização. Consulte sua data pelo WhatsApp.</div></div></li>';
  const out = new HTMLRewriter().on('#agendaList', { element(el) { el.setInnerContent(html, { html: true }); } }).transform(res);
  const headers = new Headers(out.headers);
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(out.body, { status: out.status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method;

    // domínio sem "www" vai para o endereço oficial (301: o Google junta os dois)
    if (url.hostname === 'deividcarvalho.com.br') {
      return Response.redirect(`https://${CANON}${pathname}${url.search}`, 301);
    }
    const resp = await handle(request, env, url, pathname, method);
    // endereços de teste (workers.dev, prévias) não devem aparecer no Google
    if (url.hostname !== CANON && !url.hostname.startsWith('localhost') && !url.hostname.startsWith('127.')) {
      const r = new Response(resp.body, resp);
      r.headers.set('x-robots-tag', 'noindex, nofollow');
      return r;
    }
    return resp;
  },
};

async function handle(request, env, url, pathname, method) {

    if (pathname === '/api/agenda' && method === 'GET') {
      const saved = await env.AGENDA_KV.get(KEY, 'json');
      return json({ agenda: saved || AGENDA_INICIAL, atualizado: (await env.AGENDA_KV.get(KEY + ':updated')) || null });
    }

    if (pathname === '/api/login' && method === 'POST') {
      if (!env.ADMIN_PASSWORD) return json({ erro: 'Senha do painel ainda não configurada no Cloudflare (ADMIN_PASSWORD).' }, 500);
      const ip = request.headers.get('cf-connecting-ip') || 'local';
      const t = await tooManyTries(env, ip);
      if (t.blocked) return json({ erro: 'Muitas tentativas. Tente de novo em 15 minutos.' }, 429);
      let body = {};
      try { body = await request.json(); } catch {}
      if (!(await samePassword(body.senha ?? '', env.ADMIN_PASSWORD))) {
        await env.AGENDA_KV.put(t.k, String(t.n + 1), { expirationTtl: 900 });
        return json({ erro: 'Senha incorreta.' }, 401);
      }
      return json({ token: await makeToken(env.ADMIN_PASSWORD) });
    }

    if (pathname === '/api/agenda' && method === 'PUT') {
      const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      if (!(await checkToken(token, env.ADMIN_PASSWORD))) return json({ erro: 'Sessão expirada. Entre de novo.' }, 401);
      let body;
      try { body = await request.json(); } catch { return json({ erro: 'Formato inválido.' }, 400); }
      let agenda;
      try { agenda = sanitize(body.agenda); } catch (e) { return json({ erro: e.message }, 400); }
      const now = new Date().toISOString();
      await env.AGENDA_KV.put(KEY, JSON.stringify(agenda));
      await env.AGENDA_KV.put(KEY + ':updated', now);
      return json({ ok: true, agenda, atualizado: now });
    }

    if (pathname.startsWith('/api/')) return json({ erro: 'Não encontrado.' }, 404);

    // todo o resto: arquivos do site
    const res = await env.ASSETS.fetch(request);
    if (pathname === '/' || pathname === '/index.html') return paginaInicial(res, env);
    if (pathname.startsWith('/admin')) {
      const r = new Response(res.body, res);
      r.headers.set('x-robots-tag', 'noindex, nofollow');
      r.headers.set('cache-control', 'no-store');
      return r;
    }
    return res;
}
