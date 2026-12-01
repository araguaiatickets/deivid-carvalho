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

- **Código-fonte:** github.com/araguaiatickets/deivid-carvalho (é aqui que se edita)
- **Cloudflare:** conta marquezzpages, Worker **dj-deivid-carvalho**, KV `dj-deivid-carvalho-agenda`
- **Domínio:** deividcarvalho.com.br e www.deividcarvalho.com.br (DNS: cameron / sreeni .ns.cloudflare.com)

O Worker tem um build (Workers Builds) cujo comando de deploy busca a versão mais nova deste repositório:

```
rm -rf /tmp/site && git clone --depth 1 https://github.com/araguaiatickets/deivid-carvalho.git /tmp/site && cd /tmp/site && npx wrangler deploy
```

Para publicar uma mudança: envie para a branch `main` daqui e rode o build
(Cloudflare → dj-deivid-carvalho → Implantações → Implantar / "Retry build", ou pela API).
O repositório `marquezzpages/dj-deivid-carvalho` foi criado pelo Cloudflare só como ponte; não precisa editar nele.

**Senha do painel:** Workers & Pages → dj-deivid-carvalho → Settings → Variables and Secrets →
tipo *Secret*, nome `ADMIN_PASSWORD`.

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

## SEO e anúncios (o que já está pronto)

- Endereço oficial: **https://www.deividcarvalho.com.br**. O domínio sem "www" redireciona para ele (301), e os endereços de teste (`*.workers.dev`) ficam com `noindex`.
- Título, descrição, Open Graph e Twitter (imagem `assets/img/og-image.jpg`, 1200x630) apontam para o endereço oficial.
- Dados estruturados (Person + WebSite) em `index.html`.
- `robots.txt` e `sitemap.xml` prontos. O `/admin` fica fora do Google.
- A agenda entra no HTML pelo Worker (datas futuras), então o Google lê as datas sem depender de JavaScript.
- Botões de WhatsApp já têm o link real no HTML (bom para os revisores de anúncio).
- Cada clique no WhatsApp envia o evento `whatsapp_click` (e `generate_lead` / `Contact` se o Google Tag ou o Meta Pixel estiverem instalados).

### Passos que só você faz

1. **Registro.br**: colocar os DNS do Cloudflare (`cameron.ns.cloudflare.com` e `sreeni.ns.cloudflare.com`) em deividcarvalho.com.br.
2. **Google Search Console** (search.google.com/search-console): adicionar a propriedade `https://www.deividcarvalho.com.br`, escolher o método "Tag HTML", colar a meta tag no lugar indicado no `index.html` e publicar. Depois enviar o `sitemap.xml`.
3. **Google Business Profile** (opcional, mas ajuda a aparecer na busca local de Barra do Garças): criar o perfil do DJ como serviço na região.
4. **Anúncios**: criar a conta do Google Ads e/ou do Meta, pegar o ID (G-XXXX ou pixel) e avisar para eu instalar. Antes de rastrear visitantes, o site precisa de aviso de cookies (LGPD).
