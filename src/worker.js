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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method;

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
    if (pathname.startsWith('/admin')) {
      const r = new Response(res.body, res);
      r.headers.set('x-robots-tag', 'noindex, nofollow');
      r.headers.set('cache-control', 'no-store');
      return r;
    }
    return res;
  },
};
