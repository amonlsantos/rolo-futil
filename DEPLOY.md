# Deploy do rolo futil

Arquitetura: **Cloudflare Worker** (site + proxy) → **Render** (backend) → **Neon** (Postgres),
com os pôsteres no **Cloudflare R2**. Tudo sai do mesmo endereço, então não há CORS.

```mermaid
flowchart LR
    U["Navegador"] --> W["Cloudflare Worker<br/>rolo-futil.workers.dev"]
    W -->|"/ , /posts ..."| A["Angular (assets)"]
    W -->|"/media/*"| R2[("R2<br/>rolo-futil-media")]
    W -->|"/api/*"| RD["Render (free)<br/>Spring Boot"]
    RD --> DB[("Neon Postgres")]
    RD -->|"grava pôsteres (S3 API)"| R2
    RD --> TMDB["TMDB"]
```

| Peça | Onde está no repo |
|---|---|
| Worker (site, `/api` → Render, `/media` → R2) | `cloudflare/` |
| Serviço no Render (Blueprint) | `render.yaml` |
| Imagem do backend | `backend/Dockerfile` |
| Configuração de produção | `backend/src/main/resources/application-prod.properties` |
| Schema do banco (Flyway) | `backend/src/main/resources/db/migration/` |
| Pôsteres no R2 | `backend/.../storage/R2ImageStorage.java` |

> Os planos grátis mudam com frequência. Confira limites e preços em cada serviço antes de começar.

**Sobre o plano grátis do Render:** o backend dorme depois de ~15 min sem visitas e leva **~1,5–2 min**
para acordar (medido simulando a máquina grátis: 0,1 CPU, 512 MB). Nesse tempo o site e os pôsteres
abrem normalmente (vêm da Cloudflare); só as chamadas à API esperam. O plano pago (Starter) fica
sempre ligado, sem mudar nada no código.

O backend é um container Docker comum, então também roda no Cloud Run, Fly.io etc. sem mudanças.

---

## 1. Neon (banco)

1. Crie um projeto na região **AWS US East (N. Virginia)**, a mesma região do Render (`virginia`).
   Banco e backend longe um do outro deixam cada página bem mais lenta.
2. Em **Connect**, desligue "Connection pooling" (use o endpoint **direto**) e anote:
   - `DB_URL` = `jdbc:postgresql://<host>/<database>?sslmode=require`
     (o host é a parte depois do `@` na connection string, sem usuário e senha)
   - `DB_USERNAME` e `DB_PASSWORD`

O schema é criado sozinho pelo Flyway na primeira subida do backend.

## 2. Cloudflare R2 (pôsteres)

1. Crie o bucket **`rolo-futil-media`** e deixe-o **privado** (sem acesso público nem `r2.dev`):
   quem entrega os arquivos é o Worker.
2. Em **R2 → Manage API tokens → Create API token**: permissão **Object Read & Write**, aplicada **só**
   ao bucket `rolo-futil-media`. Anote `R2_ACCESS_KEY_ID` e `R2_SECRET_ACCESS_KEY`, e o Account ID
   (`R2_ACCOUNT_ID`).

Guarde os valores dos passos 1 e 2 no `.env.prod` da raiz (gitignored).

## 3. Render (backend)

1. Crie uma conta em render.com entrando com o **GitHub** e dê acesso ao repositório `rolo-futil`.
2. **New → Blueprint** → escolha o repositório. O Render lê o `render.yaml` e mostra o serviço
   `rolo-futil-api`.
3. Preencha as variáveis pedidas copiando do `.env.prod`: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`,
   `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, e `TMDB_API_KEY` (do `.env`).
   O `JWT_SECRET` é gerado pelo próprio Render.
4. **Apply.** O primeiro build demora alguns minutos. No fim, a URL do serviço aparece no topo:
   `https://rolo-futil-api-xxxx.onrender.com`. Guarde para o passo 4.

A cada push na branch `main`, o Render faz o deploy sozinho (`autoDeployTrigger: commit`).

## 4. Cloudflare Worker (site)

1. Em `cloudflare/wrangler.jsonc`, troque `API_ORIGIN` pela URL do Render (sem barra no fim).
2. Publique:

```bash
cd cloudflare
npm install
npx wrangler login
npm run deploy      # faz o ng build do front e publica o Worker
```

O site fica em `https://rolo-futil.<sua-conta>.workers.dev`.

## 5. Primeiro acesso: virar admin

1. Abra o site e **cadastre-se** com o seu e-mail.
2. No Render: serviço → **Environment** → adicione `ADMIN_EMAIL=<seu-email>` → **Save and deploy**.
3. Saia e entre de novo no site para conferir que virou admin. Depois **apague** a variável
   `ADMIN_EMAIL` (a permissão fica salva no banco).

---

## Atualizar depois

- **Backend:** `git push` na `main`; o Render faz o deploy sozinho.
- **Front:** `cd cloudflare && npm run deploy`.
- **Mudou uma entidade (coluna nova etc.)?** Crie uma migração `V2__descricao.sql` em
  `backend/src/main/resources/db/migration/`. O Hibernate só confere o schema (`ddl-auto=validate`):
  sem a migração, o backend não sobe, nem local nem em produção. Nunca edite um `V*.sql` já aplicado.

## Testar o Worker localmente

Com o backend rodando em `localhost:8080`:

```bash
cd cloudflare
cp .dev.vars.example .dev.vars
npm run build:front && npm run dev   # http://localhost:8787, R2 simulado em .wrangler/
```

## Backup

- **Banco:** o Neon guarda um histórico curto para restaurar (veja o limite do plano). Para um backup
  seu, de tempos em tempos: `pg_dump "<connection string do Neon>" > backup.sql`.
- **Pôsteres:** o R2 é redundante. Os arquivos `-master.jpg` permitem regenerar os outros tamanhos
  (`POST /api/v1/admin/posters/regenerate`).
