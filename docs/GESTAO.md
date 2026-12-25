# Castro Gestão

Os requisitos estão em [REQUISITOS-CASTRO-GESTAO.md](REQUISITOS-CASTRO-GESTAO.md).

## Teste local

1. Com as dependências instaladas e sem SUPABASE_URL configurada, execute `npm run gestao:local`.
2. Abra http://127.0.0.1:3000/gerenciar ou use a porta indicada pelo terminal.
3. Entre com `admin@castro.local` e a senha temporária impressa no terminal. Ela muda a cada inicialização.

Use dados fictícios. O servidor escuta apenas no próprio computador. A pasta .castro-local guarda o estado da gestão, os anexos locais e, após a primeira edição da loja, uma cópia do catálogo em catalog.json. Essa cópia passa a prevalecer sobre mudanças no catálogo do código durante o teste local. Os dados persistem entre reinicializações e não são enviados ao Supabase.

## Conferência do fluxo

1. Com a gestão ativa, abra Estoque → Importar do catálogo. Selecione os anúncios que representam uma unidade física disponível. Itens ocultos, marcados como esgotados ou já vinculados ficam de fora. Novos anúncios disponíveis criados pela Loja virtual já entram com uma unidade. Em Estoque → Custo pendente, abra o equipamento e escolha Informar custo de aquisição. Informe R$ 2.000 para o exemplo. Essa operação registra o custo histórico sem alterar o caixa. Para uma compra nova de outra unidade, use Nova entrada e vincule o anúncio existente.
2. Lance memória de R$ 150 e uma peça de R$ 100. Confira o custo de R$ 2.250 e os lançamentos individuais. Não registre as mesmas saídas manualmente.
3. Venda por R$ 3.000, aceite outro notebook por R$ 1.000 e receba R$ 2.000 por PIX. Confira a entrada do equipamento recebido e o recebimento de apenas R$ 2.000. Sem outras despesas, a margem bruta em reais é R$ 750.
4. Verifique a vitrine e /catalogo-meta.tsv. Quando a última unidade vinculada deixa de estar disponível, o anúncio sai da vitrine e o feed indica indisponibilidade nos itens com cadastro Meta. Anúncios sem vínculo continuam seguindo a visibilidade manual.

## Ambiente integrado

Em um projeto separado de homologação com o catálogo configurado, aplique supabase/migrations/202612230001_gestao.sql. Configure as variáveis de .env.example, com a chave privilegiada apenas no servidor e CATALOG_ADMIN_USER_ID igual ao UUID do proprietário no Auth. Ative CASTRO_GESTAO=true e reinicie. Em Usuários e acessos → Novo usuário, o proprietário pode convidar por e-mail ou vincular um UUID existente. Inclua {{ .Token }} nos modelos de convite e recuperação do Supabase e indique o endereço /gerenciar no convite. O convidado abre “Ativar convite ou recuperar senha”, marca o convite e informa e-mail, código e nova senha. Se o convite for enviado e a gravação do perfil falhar, vincule a conta já criada pelo UUID. No modo local, use um e-mail fictício e uma senha de teste exclusiva. Nenhum convite é enviado nesse modo.

Confira permissões com contas distintas, anexos privados, recuperação, autenticação em dois fatores e instalação pelo navegador em HTTPS no celular. O aplicativo exige conexão para operar. A tela offline não registra vendas.

Antes de usar dados reais, reconcilie estoque e saldos iniciais e configure cópias de segurança do banco e dos arquivos com teste de restauração. A exportação do painel inclui apenas o histórico recente e não substitui esse procedimento.

## Fotos do catálogo

Em homologação, aplique `supabase/migrations/202612240001_catalog_photos.sql` e `supabase/migrations/202612240002_catalog_photo_cleanup.sql` depois de `supabase/catalog.sql`, antes de publicar a versão que lê o novo bucket. Os próximos envios usarão `catalog-photos`, com foto para zoom e miniatura WebP de até 320 px. Endereços de fotos desse bucket são públicos mesmo após ocultar um produto. Comprovantes e anexos da gestão continuam no bucket privado `gestao`.

1. Com Node.js 22.18 ou superior, execute `node scripts/catalog-photos.mjs` para conferir arquivos estáticos. Com `SUPABASE_URL` e `SUPABASE_SERVER_KEY` do ambiente de teste definidos no terminal, o mesmo comando também lista as fotos pendentes, vínculos ausentes e objetos sem referência no bucket.
2. Faça uma cópia da tabela `catalog_overrides` e execute `node scripts/catalog-photos.mjs --apply` no ambiente de teste. Cada produto só é atualizado depois do envio das fotos e se o registro ainda corresponder ao que o script leu. Uma execução interrompida pode ser repetida.
3. Confira a vitrine, o zoom e os URLs de imagem do TSV antes e depois. Fotos estáticas continuam nos caminhos publicados. As fotos antigas embutidas migram para o bucket e o endereço antigo continua servindo a imagem. Compare as listas do inventário antes de qualquer exclusão. O script apenas lista arquivos sem referência.
4. Remova um anúncio de teste com fotos no bucket e confira que a foto e a miniatura desapareceram do Storage. Ocultar mantém os arquivos para restauração. A remoção definitiva enfileira a limpeza no mesmo momento em que altera o anúncio. Se o Storage falhar, o painel tenta novamente quando o proprietário o acessar.

## Verificações

Em uma venda concluída, **Salvar recibo oficial em PDF** preenche o modelo Word da loja e abre a impressão A4 no navegador. Escolha **Salvar como PDF**. O arquivo Word editável continua disponível no mesmo formulário.

Para navegar além dos 100 eventos mais recentes em **Auditoria**, aplique também a migração `supabase/migrations/202612250001_gestao_auditoria.sql` no ambiente integrado. O proprietário usa **Carregar eventos anteriores** para buscar lotes de 50. A busca por texto filtra os eventos já carregados.

Execute `npm run test:gestao`, `npm run lint` e `npm run build`. A suíte usa PostgreSQL embarcado para testar a migração sem acessar o banco da loja.

Para fotos, execute também `node --experimental-strip-types --test tests/catalog-photo-storage.test.mjs tests/meta-photos.test.mjs`.

## Backup, consumo e notificações

Em homologação, aplique `supabase/migrations/202612250002_gestao_operacao.sql` antes do deploy do painel. A gestão monta o estado a partir de páginas de 200 registros da mesma versão. Os relatórios continuam usando o conjunto completo.

### Dois backups por mês

- Em uma máquina ou executor externo, use Node.js 22.18 ou superior e um `pg_dump` compatível com a versão do banco. Configure `CASTRO_BACKUP_DIR` como caminho absoluto de um disco ou volume externo privado. Restrinja o acesso da pasta à conta que roda o agendamento. No Windows, configure essa permissão pela ACL do destino.
- Configure a conexão PostgreSQL com `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, a credencial via `PGPASSFILE` ou segredo do executor e TLS. Configure também `SUPABASE_URL` e `SUPABASE_SERVER_KEY` do mesmo projeto para copiar os buckets `gestao` e `catalog-photos`.
- Agende `node scripts/gestao-backup.mjs` nos dias **1 e 15** de cada mês, no fuso de São Paulo. No cron com esse fuso, a expressão `0 3 1,15 * *` executa às 3h. O comando grava o dump e os arquivos e mantém só a cópia concluída mais recente. A antiga só é apagada depois que a nova for gravada com seu manifesto. Se falhar, pode repetir dentro do mesmo período (dias 1 a 14 ou dia 15 até o fim do mês). Repetições após concluir reaproveitam a cópia. As pastas de teste ficam separadas com `--local`.
- Se o executor for encerrado à força e sobrar um arquivo `.backup.lock`, confirme que nenhuma execução está ativa antes de removê-lo e repetir a tarefa.
- Antes do aceite, confira o dump com `pg_restore --list`, restaure em um PostgreSQL isolado compatível e copie os arquivos para buckets de teste. Confira estoque, caixa e uma amostra de comprovantes e fotos. Em um projeto Supabase gerenciado, confira também as permissões, funções e a configuração de Auth no destino após a restauração.

### Consumo

Agende `node scripts/gestao-operacao.mjs consumo` e guarde a saída do comando nos logs privados do executor. Ele mede o banco e o Storage do projeto. Com `CASTRO_USAGE_TOKEN`, `CASTRO_USAGE_ORGANIZATION` e `CASTRO_USAGE_CYCLE_START` (ISO 8601, atualizado na virada do ciclo), também consulta transferência com e sem cache e horas de processamento da organização. Use um token com acesso de leitura de consumo. A API de medidores está em Alpha. Se estiver indisponível, confira esses números no painel e forneça `CASTRO_EGRESS_USED_BYTES`, `CASTRO_CACHED_EGRESS_USED_BYTES` e `CASTRO_COMPUTE_USED_HOURS` ao comando.

Configure `CASTRO_DATABASE_LIMIT_BYTES`, `CASTRO_STORAGE_LIMIT_BYTES`, `CASTRO_EGRESS_LIMIT_BYTES`, `CASTRO_CACHED_EGRESS_LIMIT_BYTES` e `CASTRO_COMPUTE_LIMIT_HOURS` conforme os limites que quer acompanhar. Use limites do mesmo escopo da medição, pois os tamanhos são do projeto e os medidores do ciclo são da organização. O comando retorna código 2 a partir de 80%. Configure o agendador para avisar nesse código. Acompanhe também banda e processamento de hospedagem em **Usage & billing** na Netlify. [Medidores do Supabase](https://supabase.com/docs/reference/api/v2-get-organization-usage-meter) e [consumo na Netlify](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/monitor-usage-for-credit-based-plans/).

### Push

Gere as chaves com `npx web-push generate-vapid-keys`. Configure `CASTRO_PUSH_PUBLIC_KEY` no servidor da aplicação. No executor, configure a mesma chave pública, `CASTRO_PUSH_PRIVATE_KEY`, `CASTRO_PUSH_CONTACT` (por exemplo, um contato `mailto:`), `CATALOG_ADMIN_USER_ID` e as credenciais do Supabase. Agende `node scripts/gestao-operacao.mjs push` diariamente, em execução única.

O proprietário ativa ou desativa as notificações em **Configurações** em cada aparelho. O aviso aparece quando há contas ou garantias em **Pendências** e contém apenas um link para o painel. O comando envia no máximo um lembrete diário por inscrição em execuções sequenciais e remove inscrições expiradas. Em homologação, confirme a entrega e a desativação em um navegador autorizado.
