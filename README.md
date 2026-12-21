# ComuniClean CRM (Next.js + Supabase — Hardened)

Versão totalmente migrada de Cloudflare D1/R2 + ChatGPT Auth para **Next.js (App Router) + Supabase (PostgreSQL + Auth + Storage)** com foco em defesa em profundidade.

> A pasta original `ComuniClean_Codigo_Completo/` foi preservada intacta como backup.

## Como rodar localmente

1. Preencha as variáveis comentadas em `.env.local`:
   - `SUPABASE_SECRET_KEY`: chave *Secret* / *Service Role* no painel do Supabase (`Settings → API Keys`). Necessária para o formulário público protegido `/captacao` e bootstrap automático do fundador.
   - `CRM_OWNER`: e-mail da conta fundadora (será vinculada automaticamente como `Liderança` no primeiro login confirmado).
   - `AUDIT_HASH_SALT`: string aleatória de 32+ bytes para hash de IP/telefone em `audit_logs` e `rate_limits`.

2. Crie o usuário fundador no Supabase Auth (`Authentication → Users → Add user`, marcando *Auto Confirm User*).

3. Inicie o servidor:
   ```bash
   npm run dev
   ```
   Acesse `http://localhost:3000` (redireciona para `/login`).

## Camadas de Segurança Implementadas

- **Banco de Dados (PostgreSQL + RLS forçado):**
  - `ENABLE ROW LEVEL SECURITY` e `FORCE ROW LEVEL SECURITY` em **todas** as tabelas (`members`, `records`, `settings`, `audit_logs`, `rate_limits`).
  - Privilégio mínimo: `PUBLIC` e `anon` possuem **zero** permissões em tabelas ou funções do schema `public`.
  - Schema `private` não exposto ao PostgREST com funções auxiliares `SECURITY DEFINER` e `SET search_path = ''`.
  - Policies com `TO authenticated`, `(select private.is_active_member())` / `(select private.is_leader())` — nunca usa `user_metadata` nem `auth.role()`.
  - `public.rls_auto_enable()` bloqueada para `anon` e `authenticated`.
  - `audit_logs` imutável (inserção apenas via RPCs autenticadas/servidor, leitura exclusiva para liderança).
  - `rate_limits` persistente em banco, invisível a `anon`/`authenticated`.
  - Índices únicos de integridade (`records_live_contact_uniq`, `records_meeting_slot_uniq`) + concorrência otimista (CAS) via RPCs atômicas.
- **Storage Privado (`contracts`):**
  - Bucket privado, limite de 5 MB, MIME restrito a `application/pdf`, validação de magic bytes `%PDF-` e controle por registro via `canReadContract()` em `/api/crm`.
  - Downloads com `X-Content-Type-Options: nosniff` e `Cache-Control: private, no-store`.
- **Aplicação & HTTP:**
  - `middleware.ts` validando sessão com `supabase.auth.getUser()` (JWT verificado no servidor).
  - Cookies `HttpOnly`, `SameSite=Lax`, `Secure` (em produção).
  - `next.config.ts` com `CSP`, `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP` e `poweredByHeader: false`.
  - Proteção CSRF (`Sec-Fetch-Site` + verificação de `Origin` contra `Host`/`NEXT_PUBLIC_APP_URL`).
  - Sanitização recursiva contra Prototype Pollution (`__proto__`, `constructor`, `prototype`).
  - Rate limiting persistente por IP/usuário/telefone.
  - Validação anti-SSRF no check da API do WhatsApp (`WA_PHONE_ID` numérico estrito e `redirect: 'error'`).
  - Prevenção de Open Redirect em `/login` e `/auth/callback`.
  - Formulário público `/captacao` → `/api/capture` com `zod.strict()`, honeypot invisível, tempo mínimo de preenchimento (`>= 2s`), rate limit duplo e supressão de enumeração de contatos existentes.
