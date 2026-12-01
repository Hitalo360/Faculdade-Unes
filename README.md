# UNES Universidade — Portal Institucional e Sistema Acadêmico

Portal institucional e plataforma acadêmica da **UNES Universidade** (instituição fictícia especializada em Tecnologia da Informação, fundada em Belo Horizonte em 2008 e com campus em Betim, Minas Gerais), desenvolvido com React, TypeScript, Vite, Tailwind CSS, Supabase e Vercel.

---

## 1. Como criar o projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie uma conta ou faça login.
2. Clique em **New Project** e selecione sua organização.
3. Defina o nome do projeto (ex.: `unes-universidade`), uma senha forte para o banco PostgreSQL e escolha a região mais próxima (ex.: `South America (São Paulo)`).
4. Aguarde a conclusão do provisionamento.
5. No painel do projeto, acesse **Project Settings → API** para localizar:
   - `Project URL` (`VITE_SUPABASE_URL`)
   - `anon public` key (`VITE_SUPABASE_ANON_KEY`)
   - `service_role` key (`SUPABASE_SERVICE_ROLE_KEY` — uso exclusivo em ambiente de servidor/Vercel).

---

## 2. Como executar os arquivos SQL

1. No painel do Supabase, abra o menu **SQL Editor** na barra lateral esquerda.
2. Clique em **New query**.
3. Copie integralmente o conteúdo de `supabase/schema.sql`, cole no editor e clique em **Run**.
   - Esse script cria todas as 17 tabelas normalizadas (`perfis`, `categorias_cursos`, `cursos`, `disciplinas`, `grades_curriculares`, `noticias`, `eventos`, `contatos`, `inscricoes`, `alunos`, `professores`, `turmas`, `turmas_disciplinas`, `matriculas`, `avaliacoes`, `notas`, `frequencias`), índices, triggers de proteção de perfil, políticas de Row Level Security (RLS) e o bucket público `unes-media` no Storage.
4. Abra uma nova query (**New query**), copie o conteúdo de `supabase/seed.sql`, cole e execute (**Run**).
   - Esse script popula as 3 categorias, os 12 cursos oficiais com matrizes curriculares demonstrativas, as 3 notícias iniciais e os eventos iniciais.

---

## 3. Como configurar as variáveis de ambiente

1. Na raiz do projeto local, crie um arquivo `.env` a partir do modelo `.env.example` (o arquivo `.env` já está protegido pelo `.gitignore` e não será enviado ao repositório).
2. Preencha as variáveis:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anon_publica
SUPABASE_SERVICE_ROLE_KEY=sua_chave_service_role_somente_servidor
```

> **Importante:** Nunca utilize o prefixo `VITE_` na chave `SUPABASE_SERVICE_ROLE_KEY`. Ela deve existir apenas nas configurações de servidor da Vercel (Environment Variables), sendo consumida exclusivamente por `api/admin-users.ts`.

---

## 4. Como criar o primeiro administrador de forma segura

Por segurança, o sistema não possui senhas fixas no código nem permite auto-promoção de perfil via interface pública. Todo novo usuário criado pelo Supabase Auth recebe automaticamente o perfil padrão `aluno`.

Para criar o primeiro administrador:

1. No painel do Supabase, acesse **Authentication → Users → Add user → Create new user**.
2. Informe o e-mail institucional desejado (ex.: `admin@unes.edu.br`) e uma senha forte, mantendo **Auto Confirm User** marcado.
3. Em seguida, no **SQL Editor** do Supabase, promova esse usuário específico executando:

```sql
update public.perfis
set perfil = 'administrador',
    nome_completo = 'Administrador UNES'
where email = 'admin@unes.edu.br';
```

4. A partir desse momento, faça login em `/portal-academico` com essa conta para acessar `/admin` e gerenciar usuários (`administrador`, `secretaria`, `professor`, `aluno`) diretamente pelo painel.

---

## 5. Como executar o projeto localmente

Certifique-se de ter o Node.js 20+ instalado:

```bash
npm install
npm run dev
```

O portal estará disponível em `http://localhost:3000`.

Para validar tipagem TypeScript e build de produção:

```bash
npm run lint
npm run build
```

---

## 6. Como enviar o código para o GitHub

1. Inicialize o repositório Git (caso ainda não esteja inicializado) e confirme que `.env` não está listado:

```bash
git status
```

2. Crie um repositório vazio no GitHub.
3. Envie o código:

```bash
git add .
git commit -m "Implementa portal institucional e sistema acadêmico UNES Universidade"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/unes-universidade.git
git push -u origin main
```

---

## 7. Como conectar o GitHub à Vercel

1. Acesse [vercel.com](https://vercel.com) e clique em **Add New… → Project**.
2. Conecte sua conta do GitHub e importe o repositório `unes-universidade`.
3. Confirme as configurações de build detectadas automaticamente (Vite):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Em **Environment Variables**, cadastre:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

> O arquivo `vercel.json` já está configurado com reescrita de rotas SPA (`/(.*) -> /index.html`) para evitar erros 404 ao recarregar páginas internas.

---

## 8. Como publicar o site

1. Após configurar as variáveis de ambiente na Vercel, clique em **Deploy**.
2. No painel do Supabase, acesse **Authentication → URL Configuration** e adicione a URL de produção da Vercel em:
   - **Site URL:** `https://seu-dominio.vercel.app`
   - **Redirect URLs:** `https://seu-dominio.vercel.app/redefinir-senha`
3. A partir da publicação inicial, qualquer novo `git push` para a branch `main` acionará automaticamente um novo deploy contínuo na Vercel.
