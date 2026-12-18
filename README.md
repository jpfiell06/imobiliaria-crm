# imobiliaria-crm

Sistema para imobiliárias, com uma **vitrine pública** de imóveis e um **painel privado** para os corretores acompanharem os contatos recebidos.

## Como funciona

1. O cliente abre o site e vê a página de boas-vindas, com duas opções: **Vitrine de imóveis** e **Área do corretor**.
2. A nossa equipe cadastra a imobiliária e cria o acesso do corretor.
3. O corretor cadastra os dados dos imóveis. A equipe sobe até 3 fotos autorizadas e libera o imóvel na vitrine.
4. O comprador vê os imóveis, com foto, título, preço e quem anunciou, e clica em **Tenho interesse**.
5. Ele informa nome e WhatsApp e autoriza o contato. O contato aparece no painel da imobiliária, ligado ao imóvel.
6. O corretor acompanha cada contato pelas etapas: novo, visita marcada, negociação e venda.

Não há integração automática com WhatsApp nesta versão. O botão do painel apenas abre a conversa.

## Tecnologia

- **GitHub / GitHub Pages:** guarda o código e publica o site.
- **Supabase:** login, banco de dados (Postgres) e armazenamento das fotos.
- **Site estático** (HTML, CSS e JavaScript), responsivo para celular e computador.

## Estrutura de arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | Página de boas-vindas |
| `vitrine.html` e `vitrine.js` | Vitrine pública: lista de imóveis, carrossel, filtros e "Tenho interesse" |
| `login.html` e `auth.js` | Entrada do corretor |
| `painel.html` e `painel.js` | Painel privado de contatos |
| `supabase.js` | Conexão com o Supabase |
| `style.css` | Visual (cores da marca) |
| `database/schema.sql` | Tabelas e regras de privacidade |
| `database/atualizacao-01-fotos-admin.sql` | Administradores e carrossel de fotos |

## Cores da marca

- Azul-marinho `#14263D`
- Branco `#FFFFFF`
- Cinza-claro `#F1F4F8`
- Dourado `#D4A84B`

## Links da vitrine

Formato: `SEU-SITE/vitrine.html?i=slug-da-imobiliaria&origem=instagram`

- `i` é o link da imobiliária (campo `slug`).
- `origem` mostra de onde veio o contato. Exemplos: `instagram`, `facebook`, `stories`, `whatsapp`. Sem `origem`, o contato fica como `direto`.
- Links antigos no formato `index.html?i=...` redirecionam para a vitrine.
- Por enquanto, o botão **Vitrine de imóveis** da página inicial abre só a Imobiliária JS (`?i=imobiliaria-js`).

## Privacidade

- O público vê só imóveis **disponíveis** e com **fotos autorizadas**.
- O público **só consegue enviar** um contato. Não consegue ler nenhum.
- Cada corretor vê e edita só os dados da **própria imobiliária**.
- Só a **equipe (administradores)** sobe fotos e libera imóveis na vitrine.
- No site entra apenas a **chave publicável** do Supabase. **Nunca** coloque no código a chave secret, a service_role nem a senha do banco.

## Como montar o projeto do zero

1. Crie um projeto no Supabase (região São Paulo).
2. No **SQL Editor**, rode **uma vez** o `database/schema.sql`.
3. Depois rode **uma vez** o `database/atualizacao-01-fotos-admin.sql`.
4. Em `supabase.js`, coloque a **Project URL** e a **chave publicável**.
5. Ative o **GitHub Pages** (Settings > Pages > branch `main`, pasta `/ (root)`).

## Rotina da equipe

**Cadastrar um administrador**
1. Supabase > Authentication > Users > Add user (marque Auto Confirm User).
2. No SQL Editor, rode (trocando nome e e-mail):

```sql
insert into public.administradores (id, nome)
select id, 'Nome do administrador'
from auth.users
where email = 'email@exemplo.com';
```

**Cadastrar uma imobiliária**

```sql
insert into public.imobiliarias (nome, slug)
values ('Nome da Imobiliária', 'nome-da-imobiliaria');
```

O `slug` usa só letras minúsculas, números e hífen.

**Cadastrar um corretor**
1. Crie o usuário em Authentication > Users.
2. Ligue o usuário à imobiliária:

```sql
insert into public.perfis (id, imobiliaria_id, nome)
select u.id, i.id, 'Nome do corretor'
from auth.users u, public.imobiliarias i
where u.email = 'email-do-corretor@exemplo.com'
  and i.slug = 'nome-da-imobiliaria';
```

**Fotos de um imóvel (máximo 3)**
1. Envie as fotos em Supabase > Storage > `fotos-imoveis`.
2. Registre cada foto na tabela `imovel_fotos` (url e posição de 1 a 3).
3. Marque o imóvel com `fotos_autorizadas = true` para ele aparecer na vitrine.

> Não salve neste repositório SQLs com e-mails ou dados pessoais.

## Estado atual

- Página de boas-vindas, vitrine pública com carrossel, filtros e "Tenho interesse": prontas.
- Login e painel do corretor: prontos.
- Equipe com 3 administradores cadastrados.
- Imobiliária JS, imóvel e corretor de teste criados no Supabase.

## Próximos passos

- Criar uma tela de administração, para a equipe cadastrar imobiliárias, imóveis e fotos sem usar SQL.
- Ajustar o visual (logo, fonte, fotos de destaque, espaçamento).
- Testar com uma imobiliária real e combinar o limite mensal de posts e stories.
- Validar o preço (R$ 70 por mês por imobiliária) com clientes reais.
