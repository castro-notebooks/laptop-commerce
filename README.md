# Castro Notebooks — catálogo online

Landing page construída com Next.js, React e TypeScript. Inclui catálogo pesquisável, filtros por perfil, marca e preço, páginas de detalhes, contatos por WhatsApp, Instagram e e-mail, e carrinho persistido no navegador com finalização do pedido pelo WhatsApp.

## Organização do código

- `src/app/`: rota principal, páginas de detalhes em `/produtos/[slug]`, layout e estilos globais.
- `src/components/layout/`: cabeçalho e rodapé.
- `src/components/sections/`: hero, benefícios e chamada para contato.
- `src/components/catalog/`: catálogo interativo, cartões, ações de compra e galerias de fotos.
- `src/components/cart/`: estado compartilhado, botão e painel do carrinho.
- `src/components/icons/`: ícones SVG usados na navegação e nas ações de compra.
- `src/data/`: dados, especificações e informações complementares dos notebooks.
- `src/lib/`: utilitários compartilhados, como a integração com WhatsApp.

## Rodar localmente

1. Instale as dependências com `npm install`.
2. O WhatsApp da loja já está configurado. Se precisar alterá-lo, copie `.env.example` para `.env.local` e informe `NEXT_PUBLIC_WHATSAPP_NUMBER` com código do país, DDD e número (somente dígitos).
3. Inicie o servidor com `npm run dev` e abra `http://localhost:3000`.

## Antes de publicar

- O símbolo transparente está em `public/images/castro-notebooks-symbol.png` e é usado também no favicon em `src/app/icon.png`. As fotos do catálogo estão em `public/images/`; as galerias das páginas de detalhes estão em `public/images/product-gallery/`, extraídas e ajustadas das capturas enviadas.
- Atualize produtos, preços, especificações, detalhes comerciais e associações de imagens em `src/data/products.ts`.
- Ajuste os textos à identidade e às condições comerciais da loja.
- Confirme disponibilidade e direitos de uso das imagens e fontes externas.

Use `npm run lint` e `npm run build` para validar o projeto.
## Configurar a Área do lojista

1. Crie um projeto Supabase e execute [supabase/catalog.sql](supabase/catalog.sql) no SQL Editor.
2. Em Authentication, desative o cadastro público e crie a conta do lojista em Users, com e-mail confirmado. Copie o ID dessa conta.
3. Configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVER_KEY` (chave secreta do projeto) e `CATALOG_ADMIN_USER_ID` no ambiente do deploy. Para testar localmente, use `.env.local`. Mantenha as chaves fora do Git e de variáveis `NEXT_PUBLIC_*`.
4. Publique o código em um ambiente Next.js com servidor. O cliente acessa **Área do lojista** no rodapé e entra com o e-mail e senha cadastrados.

Depois dessa configuração, cada cadastro, edição ou remoção feito pelo lojista aparece nas próximas visitas ao catálogo. O catálogo atual serve de base, e as mudanças ficam no Supabase.

## Conectar o catálogo do site ao WhatsApp

1. Configure a Área do lojista e defina `CATALOG_SITE_URL` com o endereço HTTPS definitivo da loja no ambiente de produção. Publique a revisão.
2. Cadastre um notebook real, marque **Incluir produto no feed da Meta** e selecione a condição e a disponibilidade. Abra `/catalogo-meta.tsv` no domínio publicado e confira o item e o link da foto.
3. No Commerce Manager do cliente, selecione o catálogo vinculado ao WhatsApp Business. Em **Catálogo → Fontes de dados**, adicione uma fonte dedicada por feed agendado e use `https://seudominio.com.br/catalogo-meta.tsv`. Configure a substituição completa desse feed para que a Meta também remova os itens excluídos do site. Preserve as fontes existentes.
4. Confira o relatório de importação e verifique se o produto aparece no catálogo do WhatsApp. Depois do piloto, marque a opção nos demais cadastros elegíveis.

O site atualiza o catálogo ao salvar. Alterar nome, preço, fotos ou disponibilidade mantém o mesmo link e ID no feed. Produtos marcados como indisponíveis seguem no feed com `out of stock`. Se a tabela já existir, reaplique `supabase/catalog.sql` antes do deploy para habilitar edição e preservar o estado de remoção. O WhatsApp recebe os itens conforme o agendamento e o processamento da Meta. O catálogo existente no site só entra no feed quando há uma publicação explícita com condição e disponibilidade.
