# ComuniClean CRM (Next.js + Supabase — Arquitetura Modular & Hardened)

Aplicação comercial da **Clean Design** e **Minimum Design**, construída com **Next.js 16 (App Router) + Supabase (PostgreSQL + Auth + Storage)**, arquitetura modular em `src/` e camada isolada pronta para a **WhatsApp Business Cloud API (Meta v23.0)**.

## Estrutura de Pastas

```text
src/
├── app/                         # Rotas App Router (somente routing, layout e API handlers)
│   ├── api/
│   │   ├── capture/route.ts     # Captação pública protegida (zod, honeypot, rate limit)
│   │   ├── crm/route.ts         # API autenticada do CRM + Storage privado de PDFs
│   │   └── webhooks/
│   │       └── whatsapp/route.ts# Webhook Meta Cloud API (GET challenge + POST HMAC-SHA256)
│   ├── auth/callback/route.ts   # Callback seguro do Supabase Auth
│   ├── captacao/                # Página pública do formulário de leads
│   ├── login/                   # Tela de login (senha + link por e-mail)
│   ├── globals.css              # Design system Quiet Precision (Light padrão + Dark)
│   ├── layout.tsx               # Root layout + ThemeProvider (light default)
│   └── page.tsx                 # Entrypoint que renderiza <CRM />
├── components/                  # Primitivos de UI compartilhados
│   ├── sliding-tabs.tsx         # Tabs deslizantes com clip-path (Emil Kowalski)
│   ├── theme-provider.tsx       # Wrapper next-themes
│   ├── theme-toggle.tsx         # Alternador Light / Dark
│   └── ui/                      # Biblioteca de componentes UI (shadcn)
├── features/                    # Módulos verticais de interface
│   ├── crm/                     # Shell do CRM, funis, financeiro, agenda, regras, reviews
│   ├── inbox/                   # Caixa de entrada, conversas e simulações
│   └── implementation/          # Plano de implementação e tarefas
├── domain/                      # Regras de negócio puras (zero dependência de DB/HTTP)
├── repositories/                # Persistência Supabase PostgreSQL + RPCs atômicas (CAS)
├── integrations/                # Adaptadores externos isolados
│   └── whatsapp/
│       ├── types.ts             # Contratos tipados Meta Cloud API v23.0
│       ├── security.ts          # Verificação timing-safe de challenge + HMAC-SHA256
│       ├── client.ts            # verifyWhatsAppConnection + sendWhatsAppText (anti-SSRF)
│       └── parser.ts            # Parser puro de payloads de webhook
├── lib/                         # Utilitários transversais e clientes Supabase
│   ├── security.ts              # CSRF/Origin, sanitização JSON, rate limit, PDF check
│   ├── utils.ts
│   └── supabase/                # client.ts, server.ts, admin.ts
├── hooks/                       # Hooks React compartilhados
└── middleware.ts                # Proteção de sessão (Supabase getUser)
```

## Variáveis de Ambiente

Crie um arquivo `.env.local` na raiz do projeto com as variáveis abaixo:

- `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: públicas.
- `SUPABASE_SECRET_KEY`: somente servidor (captação pública `/captacao` e rate limit em banco).
- `CRM_OWNER`: e-mail da conta fundadora (`Liderança`).
- `AUDIT_HASH_SALT`: salt aleatório (32+ bytes) para hash de IP/telefone.
- **WhatsApp Business Cloud API (quando ativar):**
  - `WA_PHONE_ID`: ID numérico do número comercial na Meta.
  - `WA_TOKEN`: token de acesso da Meta.
  - `WA_APP_SECRET`: segredo do app Meta usado para validar `X-Hub-Signature-256` (HMAC-SHA256).
  - `WA_WEBHOOK_VERIFY_TOKEN`: token aleatório usado no handshake `GET /api/webhooks/whatsapp`.

## Como rodar

```bash
npm install
npm run dev
```

Validação de tipos e build:

```bash
npm run typecheck
npm run build
```
