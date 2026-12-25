# Castro Gestão | Checklist de entrega

**Situação em 23/12/2026** — O painel funciona localmente. A gestão ainda precisa de homologação antes de receber dados reais. A loja publicada continua com o catálogo atual.

Consulte os [requisitos completos](REQUISITOS-CASTRO-GESTAO.md) e o [guia de execução](GESTAO.md).

Marque uma tarefa quando o resultado descrito tiver sido verificado. Uma tarefa local concluída não comprova funcionamento em produção. A ordem abaixo é uma proposta de trabalho.

## 1. Próximas entregas

| Ordem | Frente | Responsável | Resultado esperado |
|---|---|---|---|
| 1 | Regras da loja | Proprietário e equipe de desenvolvimento | Decisões da seção 2 registradas |
| 2 | Fotos, financeiro e PDV | Desenvolvimento | Funcionalidades da seção 3 testadas localmente |
| 3 | Dados e acessos | Desenvolvimento e administrador das contas | Ambiente de teste isolado, com recuperação verificada |
| 4 | Homologação | Lojista e desenvolvimento | Cenários da seção 5 aprovados com dados de teste |
| 5 | Publicação | Responsável pelo projeto | Dados conciliados e plano de retorno disponível |

## 2. Decisões do cliente

Use o [questionário para o lojista](QUESTIONARIO-CASTRO-GESTAO.md) para coletar as respostas e reconfirmar as regras já decididas.

| Assunto | O que confirmar | Impacto |
|---|---|---|
| [ ] PDV | Solicitações adicionais, preço mínimo, limites de desconto e quem autoriza exceções | Fechamento da venda |
| [ ] Cartões | Confirmar maquininhas, operadoras, taxas reais por número de parcelas, prazos, antecipações e quando a loja absorve ou repassa a taxa | Recebíveis e margem |
| [ ] Trocas | Quem avalia, como devolver o crédito e o que fazer se o equipamento recebido já foi reparado ou revendido | Estornos e estoque |
| [ ] Equipe | Funcionários, funções e permissões individuais | Acesso aos dados |
| [ ] Assistência | Garantias, aprovação dos orçamentos e prazo das reservas | OS, recibos e alertas |
| [ ] Migração | Planilhas, saldos por conta, custos históricos e quantidade física por produto | Estoque e caixa iniciais |
| [ ] Indicadores | Vendas válidas e composição do resultado líquido gerencial | Relatórios |

## 3. Desenvolvimento local pendente

### Fotos e catálogo

- [x] Converter novos envios para WebP com até 1600 px e qualidade inicial de 85%. Em seis fotos reais, o Edge carregou o zoom com altura original de 1600 px. A galeria WebP ocupou 575 KB, ante 342 KB com JPEG de 900 px, com mais resolução disponível no zoom.
- [x] Aceitar até seis fotos por galeria. Publicação e abertura do zoom verificadas localmente no Edge em uma janela de 375 px. O teste em celulares físicos continua na homologação.
- [x] Gerar miniaturas WebP de até 320 px e armazenar os novos envios no bucket público `catalog-photos`. A migração e os testes locais verificaram a separação do bucket privado `gestao`. A aplicação no Supabase de teste fica na seção 4.
- [x] Preparar a migração das galerias antigas preservando links e identificadores. O inventário local encontrou todos os vínculos e nenhum arquivo sem referência em `public/images/product-gallery`. O script também inventaria o bucket e migra fotos antigas salvas no banco. Nenhum arquivo foi excluído.
- [x] Limpar fotos e miniaturas do Storage na remoção definitiva de um anúncio, preservando fotos ainda referenciadas. Testes locais cobrem ocultação, remoção e tentativa após falha do Storage.

### Vendas e financeiro

- [x] Restringir descontos no PDV e em orçamentos ao proprietário, conforme decisão da loja. O valor e o autor ficam registrados na venda e na auditoria.
- [ ] Confirmar se devolução parcial faz parte do escopo e, se aprovada, definir os ajustes de estoque, recebíveis, caixa e resultado.
- [ ] Aplicar as regras aprovadas para estornos com troca, inclusive quando o equipamento já saiu do estoque.
- [x] Exibir evolução do resultado gerencial e do estoque, comparação com o período anterior de mesma duração e recebimentos e pagamentos previstos e realizados.
- [ ] Validar o resultado líquido gerencial com um mês de referência fornecido pela loja.

### Maquininhas e parcelamento no PDV

- [x] Cadastrar taxas independentes por maquininha, modalidade e número de parcelas.
- [ ] Configurar prazos de liquidação e antecipação de recebíveis.
- [x] Permitir escolher, em cada venda, se a loja absorve a taxa ou a repassa ao cliente.
- [x] Calcular automaticamente quanto cobrar no cartão para a loja receber o valor líquido desejado após a taxa.
- [x] Simular pagamentos de 1x a 12x no PDV com as taxas da maquininha selecionada.
- [x] Exibir para cada opção o total a cobrar, o valor de cada parcela, a taxa em percentual e em reais e o valor líquido da loja.

O cenário de absorção e repasse foi validado por teste automatizado local. A conferência com as taxas reais continua na seção 5.

### Segurança, auditoria e desempenho

- [x] Paginar a auditoria no banco. O proprietário pode carregar eventos anteriores aos 100 mais recentes em lotes de 50.
- [x] Paginar a leitura dos registros em lotes de 200 do mesmo estado do banco. Os relatórios usam todos os registros lidos.
- [x] Preparar dois backups externos por mês, nos dias 1 e 15. A cópia concluída mais recente substitui a anterior. Em caso de falha, a cópia anterior fica disponível.
- [x] Preparar coleta de tamanho do banco, Storage, transferência e processamento no Supabase, com aviso a partir de 80% dos limites configurados. Os limites e acessos reais ficam para homologação.

## 4. Preparar a homologação

- [ ] Criar um ambiente separado do site publicado e aplicar as migrações da gestão no Supabase de teste.
- [ ] Validar tabelas, transações, permissões e acesso aos arquivos privados.
- [ ] Configurar SMTP, modelos de convite e recuperação por código.
- [ ] Configurar as variáveis na Netlify de teste e ativar a gestão somente nesse ambiente. Manter credenciais locais fora do deploy.
- [ ] Restaurar uma cópia do banco e dos anexos em ambiente isolado. Conferir amostras e registrar o procedimento de recuperação.
- [ ] Ativar o agendamento externo de backup, consumo e push. Validar o destino privado, os limites dos planos e a entrega de uma notificação autorizada.
- [ ] Inventariar os dados publicados e ensaiar a migração das planilhas e do catálogo. Comparar saldos e quantidades antes e depois.

## 5. Testes de aceite antes da publicação

Os testes locais da seção 8 são a base para repetir estes cenários em homologação.

**Ensaio local de 25/12/2026, com dados fictícios.** Os 25 testes automatizados passaram. As cinco migrações foram aplicadas em ordem e reaplicadas em PostgreSQL embarcado, com verificação das permissões e da separação entre os buckets público e privado. No Edge, passaram o fluxo de venda com troca, a geração de recibo Word e PDF A4, a publicação e a reordenação de um anúncio e o teste de acesso e desativação de um vendedor. Os itens abaixo registram o aceite no ambiente integrado.

- [ ] **Acessos** — Entrar como proprietário, gerente, vendedor e técnico. Testar convite, recuperação, segundo fator, desativação e bloqueio de dados restritos por tela, URL, API e exportação.
- [ ] **Compra e manutenção** — Compra de R$ 2.000 e peças de R$ 150 e R$ 100 resultam em R$ 2.250. Usar uma peça já comprada não gera nova saída.
- [ ] **Caixa** — Conferir pagamentos parciais, vencimentos, recorrências, transferências e fechamento. Apenas valores liquidados afetam o saldo.
- [ ] **Troca** — Venda de R$ 3.000 com crédito de R$ 1.000 gera uma unidade recebida e R$ 2.000 de entrada monetária.
- [ ] **Taxa da maquininha** — Com preço de R$ 970 e taxa de teste de 3%, a loja que absorve a taxa cobra R$ 970 e recebe R$ 940,90. Com repasse, cobra R$ 1.000 e recebe R$ 970. Conferir a soma das parcelas, o líquido e o lançamento único da taxa no financeiro.
- [ ] **Resultado** — Venda de R$ 3.000 menos R$ 2.250 de custo, R$ 90 de taxa e R$ 25 de entrega resulta em R$ 635 e margem de 21,17%.
- [ ] **Devoluções** — Testar cancelamento, devoluções integrais e parciais, reparo após venda e estornos. Conferir caixa, estoque, margem e auditoria.
- [ ] **Concorrência** — Dois usuários tentam vender a última unidade. Apenas uma venda é confirmada. Reenviar após falha de conexão não duplica registros.
- [ ] **Assistência** — Equipamento de cliente gera OS sem entrar no estoque de revenda. Manutenção interna bloqueia a venda até a liberação.
- [ ] **Catálogo** — Conferir fotos, links, IDs, descrições, destaques e itens ocultos. Vender a última unidade e depois repor. Verificar vitrine e TSV sem dados internos.
- [ ] **Meta** — Conferir as fotos adicionais, descrições, disponibilidade e divergências entre a lista do feed e os itens do Facebook e WhatsApp após sincronização.
- [ ] **Recibo** — Abrir o DOCX no Word e conferir impressão, dados do cliente, pagamentos, data, testes e assinaturas.
- [ ] **Aplicativo** — Testar instalação, login, atualização, desconexão e reconexão em Android, iPhone, Windows e macOS. Verificar que outra sessão não vê dados anteriores.

## 6. Publicação pelo responsável pelo projeto

- [ ] Registrar o aceite do lojista, a janela de publicação e o plano de retorno.
- [ ] Fazer cópia dos dados publicados e verificar a possibilidade de recuperação.
- [ ] Aplicar as migrações de produção e configurar os acessos e variáveis de ambiente.
- [ ] Conciliar produtos, saldos e custos reais. Manter custos desconhecidos como pendentes. Não copiar usuários de teste nem importar o saldo inicial como despesa.
- [ ] Publicar e ativar a gestão após as conferências. Verificar login, loja, painel, feed e acompanhamento de erros e consumo.

## 7. Melhorias complementares a priorizar com o cliente

- [x] Gerar o recibo oficial em PDF a partir do mesmo modelo usado no Word. O painel abre a impressão A4 para salvar o PDF.
- [x] Exibir vencimento informado nas vendas e ordens de serviço e histórico de atendimentos por equipamento. Prazos automáticos dependem da regra de garantia aprovada pela loja.
- [x] Exibir alertas no painel para contas e garantias com vencimento nos próximos sete dias.
- [x] Preparar notificações push com autorização por aparelho. O envio na homologação depende de chaves VAPID e do agendamento.
- [x] Melhorar a navegação sem conexão. O painel mantém rascunhos na aba aberta, bloqueia envios enquanto estiver desconectado e reconecta a tela de entrada sem armazenar dados privados. Testado no Edge local.

## 8. Já implementado e verificado localmente

- [x] Painel responsivo, navegação, tema, transições e estrutura do aplicativo instalável.
- [x] Cadastro de usuários, perfis, permissões e bloqueio de acesso local. Integração com Supabase Auth implementada.
- [x] Clientes, fornecedores, compras, estoque, reservas, movimentações, custos adicionais e custos após venda.
- [x] Caixa, contas a pagar e receber, despesas recorrentes, pagamentos parciais, transferências e fechamento.
- [x] PDV, entrada rápida, orçamentos, parcelamento, pagamentos combinados, trocas e devolução integral.
- [x] Ordens de serviço, manutenção interna, entregas e motoboys.
- [x] Dashboard, histórico, ticket médio, filtros e exportações básicas.
- [x] Recibo oficial em Word com preenchimento automático e testes opcionais. Download validado com uma venda fictícia.
- [x] Importação local de 17 notebooks e 1 monitor, sem despesas fictícias. Nova publicação disponível cria uma unidade vinculada.
- [x] Prévia local do TSV com 17 notebooks e 73 links de fotos verificados. O monitor não está no feed.
- [x] Última rodada registrada com 14 testes automatizados, verificação de tipos, lint, build e testes no Edge.
