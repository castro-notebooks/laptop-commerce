# Castro Gestão — Sistema integrado de gestão financeira e operacional

**Empresa** — Castro Informática / Castro Notebooks  
**Data de referência** — 23/12/2026  
**Versão** — 1.0 · Documento de requisitos e orientação para desenvolvimento  
**Área de acesso** — `/gerenciar`, dentro do site existente

Este documento reúne as solicitações do cliente e as propostas complementares discutidas para o sistema. Descreve o que será desenvolvido. A implementação dos módulos de gestão ainda não foi validada. O cliente informou que enviará requisitos adicionais para o PDV.

## 1. Objetivo e escopo

Transformar a Área do Lojista em um sistema de gestão integrado (ERP) que substitua as planilhas e centralize compras, estoque, custos por equipamento, vendas, trocas, assistência técnica, entregas, movimentações financeiras e resultados.

O proprietário precisa acompanhar a operação completa. O colaborador deve conseguir registrar suas vendas sem acesso aos custos, lucros e valores gerenciais da empresa. Todos os módulos devem funcionar no computador e no celular, com opção de instalar a área de gestão como aplicativo web.

### Prioridades informadas pelo cliente

- Fluxo de caixa completo, com entradas e saídas individualizadas.
- Despesas fixas e variáveis, contas a pagar e a receber.
- Compras, estoque e atualização do custo de cada notebook após a aquisição.
- Ordens de serviço e manutenção de equipamentos.
- PDV, recebimento de notebooks como parte do pagamento e custos de motoboy.
- Histórico de vendas e ticket médio.
- Acesso total do proprietário e acesso restrito dos colaboradores.
- Gestão centralizada na Área do Lojista, responsiva e instalável pelo site.

### Propostas complementares a validar

Os perfis de gerente e técnico, a matriz detalhada de permissões, os indicadores adicionais, orçamentos, devoluções, notificações, leitura de códigos, exportações e a ordem das etapas são propostas para detalhar o escopo. Confirmar com o cliente as regras pendentes da seção 22.

## 2. Tecnologias e arquitetura

- Preservar o projeto existente em Next.js com App Router, React e TypeScript.
- Utilizar PostgreSQL no Supabase para dados operacionais, Supabase Auth para identidade e Supabase Storage para fotografias, documentos e comprovantes.
- Manter compatibilidade com o deploy atual na Netlify e as integrações existentes.
- Implementar uma aplicação web progressiva (PWA) para computadores e celulares.
- Persistir os dados no banco, validar operações no servidor e aplicar permissões no banco.
- Centralizar gradualmente os dados de estoque e gestão no Supabase. Planejar a migração dos produtos cadastrados em código e pelo painel conforme a seção 17.
- Distinguir o modelo comercial anunciado, a unidade física individual e o saldo de peças ou acessórios vendidos por quantidade.
- Vincular vendas, compras, custos, pagamentos, entregas e ordens de serviço por identificadores estáveis. Permitir consultar a operação de origem a partir de cada lançamento.

## 3. Interface e experiência do usuário

Preservar a identidade visual da Castro Informática. Priorizar vendas, consultas de estoque e lançamentos financeiros com poucos passos.

### Computador

- Menu lateral recolhível, cabeçalho com busca global e atalhos para operações frequentes.
- Indicadores financeiros, gráficos interativos e tabelas com filtros e paginação.
- Notificações, tema claro e escuro e navegação por teclado.

### Celular

- Navegação inferior com os módulos principais e menu complementar para as demais funções.
- Botões adequados ao toque, formulários adaptados e teclado numérico nos campos financeiros.
- Converter tabelas em cartões quando necessário. Evitar rolagem horizontal desnecessária.
- Fotografar equipamentos diretamente pela câmera e permitir leitura de códigos de barras e QR Codes em dispositivos compatíveis.
- Testar consultas, lançamentos e finalização de vendas em telas pequenas, inclusive com o teclado virtual aberto.

## 4. Estrutura proposta do menu

Exibir apenas os módulos permitidos para o usuário autenticado.

```text
Castro Gestão
├── Dashboard
├── Vendas
│   ├── PDV
│   ├── Histórico de vendas
│   ├── Orçamentos
│   ├── Trocas
│   └── Devoluções
├── Financeiro
│   ├── Fluxo de caixa
│   ├── Entradas
│   ├── Saídas
│   ├── Contas a pagar
│   ├── Contas a receber
│   ├── Despesas fixas
│   ├── Despesas variáveis
│   └── Fechamento de caixa
├── Estoque
│   ├── Equipamentos
│   ├── Produtos e acessórios
│   ├── Compras
│   ├── Custos adicionais
│   ├── Reservas
│   └── Movimentações
├── Assistência técnica
│   ├── Ordens de serviço
│   ├── Manutenções internas
│   ├── Equipamentos de clientes
│   └── Garantias
├── Entregas
│   ├── Motoboys
│   ├── Entregas pendentes
│   └── Histórico de entregas
├── Cadastros
│   ├── Clientes
│   ├── Fornecedores
│   └── Colaboradores
├── Loja virtual
│   ├── Catálogo
│   ├── Produtos publicados
│   ├── Produtos ocultos
│   ├── Ofertas e destaques
│   └── Integração com a Meta
├── Relatórios
└── Configurações
    ├── Dados da empresa
    ├── Usuários e permissões
    ├── Categorias financeiras
    ├── Formas de pagamento
    ├── Taxas de cartão
    ├── Histórico de atividades
    └── Segurança
```

## 5. Dashboard gerencial

Calcular os indicadores a partir de movimentações reais e de acordo com as permissões do usuário.

| Grupo | Indicadores |
|---|---|
| Vendas | Faturamento diário e mensal, quantidade de vendas e ticket médio |
| Resultado | Lucro bruto, margem de contribuição e resultado líquido gerencial |
| Caixa | Saldo disponível, entradas, saídas, contas a pagar e a receber |
| Estoque | Capital investido, equipamentos disponíveis e em manutenção |
| Operação | Ordens de serviço abertas e entregas pendentes |

Exibir gráficos de faturamento por período, receitas versus despesas, evolução do lucro, vendas por colaborador, despesas por categoria, produtos mais vendidos, formas de pagamento e evolução do estoque.

Oferecer filtros para hoje, ontem, últimos sete dias, mês atual, mês anterior, ano e período personalizado. Identificar o período, a data utilizada e o regime de cada indicador.

## 6. Usuários e permissões

Cada usuário deverá ter uma identidade própria. O administrador poderá ajustar permissões individualmente. Aplicar as restrições à interface, às consultas, às ações do servidor, às exportações e ao banco de dados.

### Administrador ou proprietário

Acesso completo aos custos de aquisição, lucros, margens, financeiro, contas bancárias, caixas, vendas de todos os funcionários, relatórios, configurações e auditoria. Pode cadastrar colaboradores, definir permissões e autorizar descontos, cancelamentos e estornos.

### Gerente

Acesso intermediário definido pelo proprietário. Pode gerenciar vendas, estoque e ordens de serviço, acompanhar colaboradores, autorizar operações e consultar os relatórios permitidos.

### Colaborador ou vendedor

Pode consultar produtos disponíveis e preços de venda, cadastrar clientes, vender pelo PDV, registrar recebimentos autorizados, registrar trocas e entregas e consultar as próprias vendas.

Restringir o acesso a custos de aquisição, margens, lucro individual das vendas, faturamento geral, saldo bancário, despesas administrativas, relatórios gerenciais e vendas de outros colaboradores. A consulta às vendas de terceiros depende de autorização específica.

### Técnico

Pode consultar as ordens atribuídas, registrar diagnósticos, atualizar o andamento das manutenções, registrar peças utilizadas e adicionar fotos e observações técnicas.

### Matriz inicial de acesso

| Funcionalidade | Administrador | Gerente | Vendedor | Técnico |
|---|---|---|---|---|
| Realizar vendas | Sim | Sim | Sim | Não |
| Consultar estoque | Sim | Sim | Sim | Sim |
| Visualizar custos | Sim | Configurável | Não | Não |
| Visualizar lucros | Sim | Configurável | Não | Não |
| Fluxo de caixa completo | Sim | Configurável | Não | Não |
| Cadastrar clientes | Sim | Sim | Sim | Sim |
| Cancelar vendas | Sim | Configurável | Não | Não |
| Gerenciar manutenção | Sim | Sim | Não | Ordens atribuídas |
| Gerenciar usuários | Sim | Não | Não | Não |
| Relatórios gerais | Sim | Configurável | Não | Não |

Os dados restritos não devem chegar ao navegador de usuários sem permissão, mesmo em respostas de API, buscas, relatórios ou dados carregados em segundo plano.

## 7. Gestão financeira e fluxo de caixa

### Registro individualizado

Cada movimentação precisa ter uma origem rastreável. Evitar lançamentos genéricos que impeçam identificar a compra, a venda, a despesa ou o equipamento.

| Grupo | Campos conforme a operação |
|---|---|
| Identificação | Código automático, tipo, categoria, subcategoria e descrição |
| Valores | Valor previsto, valor realizado, saldo pendente e moeda |
| Datas | Competência, vencimento, pagamento ou recebimento efetivo |
| Liquidação | Forma de pagamento, conta financeira, parcelas e status |
| Pessoas | Cliente, fornecedor e responsável pelo lançamento |
| Vínculos | Operação de origem, equipamento, comprovante e observações |

### Contas a pagar e a receber

- Controlar pendências, vencimentos, pagamentos e recebimentos totais ou parciais.
- Registrar cada liquidação separadamente, com conta, valor, data e forma de pagamento.
- Permitir consulta ao histórico e aos valores em aberto, vencidos, pagos, recebidos, cancelados ou estornados.
- Separar competência e data efetiva. Um compromisso futuro aparece na previsão e só afeta o saldo realizado quando liquidado.
- Consultar saldos diários, semanais e mensais e relatórios de entradas, saídas e resultado financeiro.
- Filtrar por período, categoria, subcategoria, tipo de movimentação, forma de pagamento, conta, pessoa e situação.

### Formas de pagamento e contas

Suportar PIX, dinheiro, cartão de crédito, cartão de débito, transferência, boleto, pagamentos combinados e crédito de troca. A parcela de troca é um pagamento não monetário.

Controlar caixa físico, contas bancárias, recebíveis de operadoras de cartão e outras contas configuradas. Transferências internas movimentam os saldos das contas envolvidas sem gerar receita ou despesa adicional.

### Fechamento de caixa

Registrar saldo inicial, recebimentos, pagamentos, transferências, saldo esperado, saldo conferido, diferenças, justificativas e responsável. Preservar o histórico dos fechamentos.

## 8. Despesas fixas e variáveis

Permitir cadastrar despesas recorrentes e eventuais. Classificar por natureza e finalidade, incluindo despesas administrativas, operacionais, com colaboradores, manutenção, entregas e logística.

| Tipo | Exemplos |
|---|---|
| Fixas ou recorrentes | Aluguel, condomínio, internet, energia, salários, contabilidade, sistemas e assinaturas |
| Variáveis ou eventuais | Motoboy, peças, manutenção, embalagens, marketing, comissões, taxas de cartão, transporte e limpeza |

Configurar periodicidade, vencimento, valor previsto, valor efetivamente pago, alertas, anexos e histórico. Comparar previsto e realizado por período e categoria. Evitar gerar mais de uma cobrança da mesma recorrência na mesma competência.

## 9. Compras, estoque e equipamentos

Identificar cada notebook por código interno único, inclusive quando houver unidades do mesmo modelo. Registrar o número de série quando disponível. Suportar monitores, peças, acessórios e produtos controlados por quantidade.

### Ficha individual

- Código interno, número de série, tipo, marca, modelo, descrição e fotografias.
- Processador, memória, armazenamento, placa de vídeo, tela e demais especificações aplicáveis.
- Conservação, bateria, acessórios, garantia e observações internas.
- Data e origem da aquisição, fornecedor e documento da compra.
- Valor original, custos adicionais, custo total atualizado, preço de venda, preço mínimo autorizado e margem prevista.
- Status, localização quando aplicável e histórico de movimentações.

### Movimentações e estados

Registrar entradas por compra ou troca, reservas, baixas por venda, devoluções, utilização de peças, manutenção e perdas. Identificar a quantidade disponível e reservada por produto.

Estados previstos — disponível, reservado, em avaliação, em manutenção, aguardando peças, vendido, devolvido, em garantia, baixado por perda e uso interno.

Impedir vendas de unidades indisponíveis e saldo negativo indevido. Diferenciar equipamentos próprios e equipamentos de clientes sob custódia da assistência técnica.

## 10. Custos adicionais por equipamento

**Regra central do negócio.** Permitir incorporar despesas posteriores à compra ao custo de uma unidade sem alterar o valor original de aquisição.

| Composição do custo | Valor |
|---|---:|
| Compra do notebook | R$ 2.000,00 |
| Memória adicional | R$ 150,00 |
| Substituição de peça | R$ 100,00 |
| **Custo total atualizado** | **R$ 2.250,00** |

Na ficha do equipamento, disponibilizar a ação **Adicionar custo**. Registrar data, descrição, categoria, valor, fornecedor, responsável, forma de pagamento, comprovante e equipamento vinculado.

Ao confirmar o lançamento, o sistema deverá executar as seguintes operações de forma integrada.

1. Preservar o valor original de aquisição.
2. Criar um registro individual do custo com o usuário e o horário.
3. Atualizar o custo total e a margem prevista.
4. Criar ou vincular a movimentação financeira correspondente uma única vez.
5. Atualizar o histórico do equipamento e permitir consultar os lançamentos anteriores.
6. Considerar o custo atualizado na margem da venda e preservar o custo utilizado na data da venda.

### Prevenção de duplicidade

- **Peça comprada diretamente para a unidade.** Registrar o custo e a obrigação financeira vinculada. Se já estiver paga, registrar uma única liquidação.
- **Peça já comprada e disponível no estoque.** Baixar a peça, transferir seu custo ao equipamento e manter o vínculo com a aquisição. Não gerar outra saída de dinheiro.
- **Serviço terceirizado a prazo.** Incorporar o custo e criar uma conta a pagar. Na quitação, liquidar a conta existente.
- **Correção de custo.** Preservar o lançamento original e a justificativa da correção ou do estorno.

## 11. PDV — Ponto de venda

O PDV deverá atender vendas presenciais e online. Manter o módulo extensível para as solicitações adicionais do cliente.

### Fluxo de atendimento

1. Selecionar ou cadastrar o cliente.
2. Pesquisar por nome, código ou número de série.
3. Adicionar um ou mais produtos e selecionar as unidades físicas.
4. Aplicar descontos apenas na conta do proprietário.
5. Quando o cliente oferecer um equipamento como parte do pagamento, selecionar **Receber equipamento em troca**, registrar a avaliação e descontar o crédito do saldo a pagar (seção 12).
6. Registrar entrega, frete cobrado e custo do motoboy.
7. Selecionar as formas de pagamento, parcelas e taxas.
8. Conferir itens, valores, créditos e saldo restante.
9. Finalizar a venda e gerar o comprovante.

### Funcionalidades

- Identificação automática do vendedor e registro da data e do horário.
- Orçamentos, venda de vários produtos, pagamentos combinados e parcelamento.
- Cálculo de taxas e descontos exclusivos do proprietário.
- Impressão, recibo em PDF e compartilhamento por WhatsApp.
- Registro da garantia, cancelamento, devolução e estorno autorizados.

### Integração ao finalizar

Confirmar a disponibilidade e registrar a venda, a baixa de estoque, os pagamentos e recebíveis, o vendedor, o histórico do cliente, a margem e os efeitos nos indicadores. Atualizar a disponibilidade da loja virtual.

Executar as alterações internas em transação. Impedir que dois vendedores finalizem a venda da mesma unidade. Uma nova tentativa de envio da mesma venda não poderá duplicar recebimentos ou baixas. Registrar e acompanhar falhas de sincronização com serviços externos.

## 12. Recebimento de equipamentos em troca

**Requisito confirmado pelo lojista.** A loja às vezes recebe um equipamento, como um notebook usado, como parte do pagamento de uma venda. A opção de troca deve ser facultativa no PDV. Nas vendas sem troca, o vendedor poderá seguir diretamente para o pagamento.

Na venda com troca, mostrar separadamente o valor da venda, o crédito concedido pelo equipamento recebido e o saldo a pagar. Calcular esse saldo automaticamente e permitir que o cliente pague a diferença por uma ou mais formas de pagamento. Identificar a entrada no estoque como **Recebido em troca** e vinculá-la à venda, sem exigir um segundo cadastro manual.

| Composição da venda | Valor |
|---|---:|
| Notebook vendido | R$ 3.000,00 |
| Crédito pelo notebook recebido | R$ 1.000,00 |
| **Valor restante em PIX** | **R$ 2.000,00** |

Registrar a venda de R$ 3.000,00 e a entrada efetiva de R$ 2.000,00 no caixa. Registrar R$ 1.000,00 como pagamento não monetário e como custo inicial da unidade recebida. Evitar entradas ou saídas fictícias.

- Vincular o equipamento à venda original e aos dados do antigo proprietário.
- Registrar avaliação, fotos, especificações, número de série quando disponível e responsável pela avaliação.
- Permitir revisão técnica, custos posteriores e definição do preço de revenda.
- Controlar a liberação para comercialização após a avaliação.
- Preservar o vínculo entre o crédito concedido, a unidade recebida e uma eventual devolução.

## 13. Ordens de serviço

### Cadastro

- Número automático da OS, cliente, telefone, equipamento, marca, modelo e número de série.
- Defeito relatado, estado físico de entrada, acessórios entregues e fotos.
- Diagnóstico, técnico responsável, peças utilizadas e observações.
- Mão de obra, valor das peças, valor total, prazo previsto e garantia do serviço.

### Fluxo principal

```text
Recebido
  ↓
Em diagnóstico
  ↓
Aguardando aprovação
  ↓
Aguardando peças, se necessário
  ↓
Em manutenção
  ↓
Em testes
  ↓
Pronto para retirada
  ↓
Entregue
```

Permitir também orçamento recusado, cancelamento e retorno em garantia. Registrar a aprovação do orçamento, as mudanças de etapa, os responsáveis e os horários.

Disponibilizar impressão, PDF, compartilhamento pelo WhatsApp, histórico, controle de pagamentos, integração com estoque de peças e movimentações financeiras.

## 14. Manutenção interna

Separar a manutenção de equipamentos próprios das ordens de serviço de clientes.

1. Alterar o status da unidade da loja e bloquear sua venda enquanto estiver indisponível.
2. Registrar defeito, diagnóstico, peças substituídas, serviço terceirizado e responsável.
3. Incorporar os custos ao equipamento conforme a seção 10.
4. Manter histórico técnico, fotos e resultados dos testes.
5. Liberar a unidade para venda após a conclusão e aprovação dos testes.

## 15. Entregas e motoboys

Vincular a entrega à venda e registrar motoboy, telefone, cliente, endereço, data, horário, valor pago ao entregador, valor cobrado do cliente, responsável pelo pagamento, status e comprovante.

Estados previstos — aguardando coleta, em transporte, entregue, cancelada e devolvida.

Separar o frete cobrado do cliente e o custo do motoboy. Incorporar cada valor uma única vez ao resultado da venda e vincular a despesa ao financeiro.

### Exemplo de resultado da venda

| Componente | Valor |
|---|---:|
| Venda | R$ 3.000,00 |
| Custo atualizado do notebook | R$ 2.250,00 |
| Taxa do cartão | R$ 90,00 |
| Motoboy pago pela loja | R$ 25,00 |
| **Resultado da venda** | **R$ 635,00** |
| **Margem de contribuição** | **21,17%** |

## 16. Histórico, relatórios e indicadores

Permitir filtros por período e demais dimensões relevantes, consulta aos lançamentos de origem e exportação em Excel, CSV e PDF, respeitando as permissões.

- **Vendas** — histórico por período, vendedor, produto e marca, faturamento, ticket médio, descontos, cancelamentos e devoluções.
- **Resultados** — lucro bruto, margem de contribuição, resultado líquido gerencial e taxas de cartão.
- **Financeiro** — entradas, saídas, saldos, despesas por categoria, contas vencidas e comparação entre previsto e realizado.
- **Estoque** — custos por equipamento, estoque parado, capital investido e equipamentos recebidos em troca.
- **Operação** — manutenção, peças, entregas e custos de motoboy.

| Indicador | Cálculo |
|---|---|
| Ticket médio | Valor das vendas válidas ÷ quantidade de vendas válidas |
| Custo atualizado | Valor original de aquisição + custos adicionais válidos |
| Lucro bruto | Receita líquida de vendas − custo dos produtos vendidos |
| Margem bruta | Lucro bruto ÷ receita líquida × 100 |
| Resultado da venda | Receita líquida − custo atualizado − despesas variáveis vinculadas |
| Margem de contribuição | Resultado da venda ÷ receita líquida da venda × 100 |
| Saldo de caixa | Saldo inicial + recebimentos efetivos − pagamentos efetivos |

Separar fluxo de caixa, faturamento e lucro. Tratar devoluções e cancelamentos nos indicadores e evitar divisão por zero. Não deduzir duas vezes um mesmo custo já incorporado à unidade. Definir com o proprietário o cálculo final do resultado líquido gerencial.

## 17. Integração com o e-commerce existente

Preservar o funcionamento da loja pública, do catálogo, do painel, do carrinho e das integrações com Supabase, Facebook e WhatsApp.

### Publicação por produto

- Publicar no site ou manter somente no estoque interno.
- Incluir no feed da Meta e controlar a exibição nos canais vinculados conforme os recursos da integração.
- Configurar destaque, preço promocional e disponibilidade.
- Reutilizar cadastro, fotos, galeria, descrições, especificações, produtos relacionados, destaques e feed TSV.
- Preservar a descrição resumida no site e a descrição completa no feed da Meta.
- Ao vender uma unidade, recalcular a disponibilidade do anúncio. Havendo outras unidades disponíveis vinculadas ao anúncio, manter o saldo correspondente.
- Atualizar o site e o feed conforme a situação do estoque. Considerar o intervalo de sincronização e processamento da Meta.

### Migração proposta

O catálogo atual combina dados no código com alterações do painel no Supabase. Antes de migrar, inventariar produtos, imagens, URLs, identificadores do feed, itens ocultos, edições, destaques e exclusões. Conciliar duplicidades e preservar o histórico e os vínculos existentes.

Validar a migração em ambiente de teste, comparar os resultados com o catálogo anterior e preparar recuperação em caso de falha. Não republicar automaticamente produtos ocultos. Não inventar custos de compra para os produtos legados sem informação financeira.

Custos, fornecedores, margens, dados pessoais e anotações internas devem permanecer fora da loja pública, das respostas públicas e do TSV.

## 18. Aplicativo web instalável — PWA

| Acesso | Destino |
|---|---|
| Site público | [castronotebooks.com.br](https://castronotebooks.com.br/) |
| Área do Lojista | [castronotebooks.com.br/gerenciar](https://castronotebooks.com.br/gerenciar) |
| Aplicativo instalado | Castro Gestão, com abertura na área de gestão |

- Disponibilizar o botão **Instalar aplicativo** e instruções conforme o dispositivo.
- Configurar manifesto, ícones da Castro Informática, tela de abertura e janela independente quando suportada.
- Atender Android, iPhone, Windows e macOS conforme a compatibilidade de cada navegador.
- Usar o fluxo de instalação oferecido pelo navegador. No iPhone, orientar a adição à tela de início.
- Abrir diretamente na gestão e exigir autenticação quando a sessão não for válida.
- Distribuir atualizações pelo site. Oferecer notificações mediante autorização e suporte do dispositivo.
- Permitir abrir a estrutura básica sem internet e indicar claramente a desconexão.
- Exigir confirmação do servidor nas operações financeiras e alterações de estoque. Evitar duplicidade ao reconectar.
- Impedir que o cache exponha informações financeiras ou dados de outra sessão em dispositivos compartilhados.

## 19. Segurança e auditoria

- Autenticação individual, recuperação de senha, proteção de sessões e autenticação em dois fatores para contas administrativas.
- Permissões por função e por colaborador, com desativação de contas e revogação de acesso.
- Políticas de segurança do Supabase para tabelas e arquivos. Proteger credenciais privilegiadas no servidor.
- Proteger dados pessoais, comprovantes e documentos de clientes e fornecedores.
- Validar todas as operações no servidor e impedir lançamentos duplicados.
- Manter rotinas de backup e testar a recuperação.
- Registrar usuário, data, horário, operação, registro afetado, valores anteriores, valores posteriores e justificativa quando aplicável.
- Corrigir movimentações financeiras confirmadas por estornos ou ajustes vinculados, preservando o histórico.

## 20. Regras técnicas e de entrega

- Utilizar transações para operações internas integradas e mecanismos de idempotência para reenvios.
- Usar precisão decimal apropriada ou centavos inteiros para valores monetários. Apresentar preços em BRL.
- Exibir datas no padrão brasileiro e usar o fuso horário de Brasília (`America/Sao_Paulo`).
- Criar migrations versionadas, índices para consultas frequentes e paginação.
- Implementar estados de carregamento, erro, desconexão e ausência de dados.
- Garantir consistência entre vendas, estoque e financeiro. Impedir estoque negativo indevido.
- Desenvolver testes das regras de negócio e preservar o e-commerce existente.
- Não utilizar dados fictícios em produção nem entregar botões sem funcionamento ou operações simuladas como concluídas.
- Seguir as instruções do repositório e consultar a documentação da versão instalada do Next.js antes de escrever código.
- Trabalhar localmente. Não fazer commit, push ou deploy automaticamente. A publicação cabe ao responsável pelo projeto.

## 21. Etapas propostas de desenvolvimento

| Etapa | Entrega |
|---|---|
| 1 | Interface da Área do Lojista, navegação responsiva e estrutura da PWA |
| 2 | Banco de dados, autenticação, políticas de acesso e permissões |
| 3 | Clientes, fornecedores e colaboradores |
| 4 | Estoque, compras, reservas e custos adicionais |
| 5 | Financeiro, fechamento de caixa e despesas recorrentes |
| 6 | PDV, vendas, trocas, devoluções e pagamentos |
| 7 | Ordens de serviço, garantias e manutenção interna |
| 8 | Entregas e motoboys |
| 9 | Migração e integração automática com a loja virtual e o feed |
| 10 | Dashboard, relatórios, revisão da auditoria e testes integrados |

Implementar segurança, rastreabilidade e testes junto de cada módulo. A última etapa consolida a validação do sistema completo.

## 22. Decisões pendentes do cliente

- [ ] Receber as solicitações adicionais do PDV antes de fechar o escopo desse módulo.
- [ ] Confirmar os perfis de gerente e técnico e as permissões de cada colaborador.
- [ ] Definir limites de descontos, preço mínimo e regras de autorização, cancelamento e estorno.
- [ ] Definir taxas por operadora, parcelamento, prazos de recebimento e tratamento de antecipações.
- [ ] Definir responsáveis pela avaliação de trocas e procedimento de devolução de uma venda com troca.
- [ ] Confirmar regras de garantia, aprovação de orçamentos e prazos das reservas.
- [ ] Definir saldos iniciais, origem dos dados das planilhas e tratamento dos custos históricos ausentes.
- [ ] Confirmar a composição do resultado líquido gerencial e os critérios de vendas válidas.

## 23. Critérios de aceite prioritários

Estes cenários servem para validar a implementação futura.

| Cenário | Resultado esperado |
|---|---|
| Compra de R$ 2.000,00 e duas peças de R$ 150,00 e R$ 100,00 | Custo atualizado de R$ 2.250,00, com três registros rastreáveis e valor original preservado |
| Uso de peça já comprada para o estoque | Baixa da peça e incorporação do custo sem segunda saída de dinheiro |
| Pagamento parcial | Saldo pendente correto e impacto no caixa limitado ao valor liquidado |
| Venda de R$ 3.000,00 com troca de R$ 1.000,00 | R$ 2.000,00 de entrada em dinheiro e uma unidade recebida pelo custo de R$ 1.000,00 |
| Venda com custo de R$ 2.250,00, taxa de R$ 90,00 e entrega de R$ 25,00 | Para venda de R$ 3.000,00, resultado de R$ 635,00 e margem de 21,17% |
| Dois colaboradores vendem a mesma unidade | Apenas uma venda é confirmada e apenas uma baixa é registrada |
| Reenvio de uma venda após falha de conexão | Nenhum lançamento duplicado |
| Vendedor tenta consultar custos ou lucro por URL, API ou exportação | Acesso negado e dados restritos ausentes da resposta |
| Equipamento de cliente recebido para manutenção | OS rastreável sem entrada no estoque próprio de revenda |
| Venda da última unidade disponível | Site e feed refletem a indisponibilidade sem revelar dados internos |
| Migração do catálogo | Links, fotos, identificadores e estados de publicação preservados |
| Instalação e uso no celular | Acesso à gestão, formulários utilizáveis e operações protegidas em caso de desconexão |
