# Site DJ Deivid Carvalho + Painel da Agenda

## O que tem nesta pasta

```
site-dj-deivid/
├── public/              ← o site (o que o visitante vê)
│   ├── index.html
│   ├── css/  js/  assets/
│   └── admin/index.html ← painel da agenda (seusite.com.br/admin)
├── src/worker.js        ← API que guarda a agenda
├── wrangler.jsonc       ← configuração do Cloudflare
└── .gitignore
```

A agenda fica guardada no Cloudflare KV. O site lê as datas em `/api/agenda`,
e o painel `/admin` (com senha) salva as alterações.
Datas que já passaram somem do site sozinhas.

## Publicar (GitHub + Cloudflare)

Código: github.com/araguaiatickets/deivid-carvalho
Cloudflare: conta marquezzpages, Worker **dj-deivid-carvalho**.
O KV da agenda já foi criado (dj-deivid-carvalho-agenda) e o id já está no `wrangler.jsonc`.

**Opção A, pelo painel (padrão GitHub → Cloudflare):**
Workers & Pages → Create → Import a repository → escolha `deivid-carvalho`.
Deploy command: `npx wrangler deploy` (build command em branco). A cada push no GitHub, o site atualiza sozinho.

**Opção B, pelo terminal (dentro desta pasta):**

```bash
npx wrangler login
npx wrangler deploy
```

**Nos dois casos, defina a senha do painel:**
Workers & Pages → dj-deivid-carvalho → Settings → Variables and Secrets → Add →
tipo *Secret*, nome `ADMIN_PASSWORD`, valor = a senha do DJ.
(ou no terminal: `npx wrangler secret put ADMIN_PASSWORD`)

Depois, ligue o domínio em Settings → Domains & Routes.

## Como o DJ usa o painel

1. Acessa `seusite.com.br/admin` pelo celular e digita a senha.
2. **+ Nova data** → escolhe o dia, digita o nome do evento e, se quiser, o período (Dia, Tarde, Noite).
3. **+ Evento no mesmo dia** quando tem mais de um evento na data.
4. Status: Confirmado, A confirmar ou Data fechada.
5. Toca em **Salvar agenda**. Pronto, o site já mostra.

O login fica salvo no celular por 30 dias. Depois de 8 senhas erradas, o painel bloqueia por 15 minutos.

## Trocar a senha

```bash
npx wrangler secret put ADMIN_PASSWORD
```

Trocar a senha desconecta todos os celulares logados.

## Testar no computador

Crie um arquivo `.dev.vars` com `ADMIN_PASSWORD="uma-senha-de-teste"` e rode `npx wrangler dev`.
Abrir o `index.html` direto (sem o Cloudflare) também funciona, mas aí a agenda mostrada é a lista
reserva `AGENDA_RESERVA` de `public/js/main.js`.
