

# Fluxo de Caixa – Importações

## Visão Geral
Aplicação web para gestão completa do fluxo de caixa de importações, com cálculo automático de datas, geração de eventos financeiros, controle de câmbio e previsão de recebíveis. Acesso livre (sem login), visual moderno com cards, indicadores visuais e tabelas estilizadas.

---

## Backend (Supabase)

### Banco de Dados
Criação de todas as tabelas conforme o blueprint:

- **Cadastros**: `fornecedores`, `categorias`, `formas_pagamento`, `regras_pagamento`, `regras_pagamento_parcelas`
- **Câmbio**: `cambio` (com PTAX realizada/estimada e lógica de propagação)
- **Desembaraço**: `grupo_desembaraco` (alíquotas II, IPI, PIS, COFINS, ICMS, AFRMM, SISCOMEX, armazenagem, capatazia, despachante, outros)
- **Núcleo**: `importacoes` (com todos os campos de datas, valores, formas de pagamento, frete CIF/FOB)
- **Eventos**: `eventos_financeiros` (com `evento_key` estável e referência a `importacao_id`)
- **Vendas**: `vendas_previsao` e `recebiveis`

Sem RLS (acesso livre para todos os usuários).

---

## Telas e Funcionalidades

### 1. 📦 Importações (Tela Principal)
- Lista de importações em cards/tabela moderna com status visual (cores por etapa)
- Formulário completo para criar/editar importação: fornecedor, pedido, moeda, valores, tipo de frete (CIF/FOB), prazos
- **Motor de cálculo automático de datas**: Pedido → Embarque → ETA → BL → Desembaraço → Início Vendas
- Visualização de timeline com as datas calculadas
- Configuração de pagamento: adiantamento (sim/não, %, forma), saldo (forma), frete internacional/nacional (fornecedores e formas separados)
- Suporte completo CIF/FOB com opção "CIF com pagamento separado?"

### 2. 🏛️ Desembaraço
- Cadastro de grupos de desembaraço com todas as alíquotas e valores fixos
- Base de cálculo configurável (PRODUTO ou PRODUTO+FRETE)
- Simulação de custos por importação: selecionar importação + grupo → ver impostos e taxas calculados

### 3. 💱 Câmbio (PTAX)
- Grid por data e moeda (USD/EUR) com colunas: PTAX Realizada, PTAX Estimada
- Ao informar PTAX estimada em data futura, propagar automaticamente para datas seguintes até encontrar nova estimada/realizada
- Indicador visual de qual PTAX está "ativa" (realizada > estimada > última disponível)
- Campo de fonte/observação

### 4. ⚙️ Cadastros e Regras
- Abas ou seções para: Fornecedores, Categorias, Formas de Pagamento, Regras de Pagamento
- Regras de pagamento com parcelas: momento base (PEDIDO/EMBARQUE/ETA/BL/DESEMBARAÇO), percentual ou valor fixo, dias após
- CRUD completo com validações

### 5. 📋 Prévia de Pagamentos
- Filtro por pedido com multi-seleção
- Lista de eventos gerados automaticamente a partir das importações selecionadas
- Edição inline de "Pago" (checkbox) e "Data de Liquidação"
- Botão "Confirmar → Eventos" para gravar os eventos financeiros definitivos

### 6. 📊 Eventos Financeiros
- Tabela completa com todos os eventos confirmados
- Filtros por importação, categoria, fornecedor, período
- Indicadores visuais de status (pago/pendente)
- **Export CSV** com campos: Categoria, Competência, DataLiquidação, Vencimento, Descrição, negotiatorId, NúmeroPedido, ValorLançamento, ValorParcela, ImportaçãoID

### 7. 💰 Recebíveis
- Configuração de previsão de vendas por importação: markup %, distribuição por mês (m0 a m5)
- Regra de recebimento fixa: % à vista, %30d, %60d, %90d, %120d
- Geração automática de recebíveis com competência e vencimento
- Visão consolidada do fluxo de recebíveis

---

## Motor de Regras (Lógica de Negócio)

- **Datas automáticas**: Embarque = Pedido + dias_preparação; ETA = Embarque + ETT; BL = pré (Embarque-1) ou pós (ETA); Desembaraço = ETA + dias_desembaraço; Início vendas = Desembaraço + transporte_nacional
- **Geração de eventos**: Adiantamento, Saldo/FINIMP parcelado, Frete Internacional (FOB ou CIF com pagamento separado), Frete Nacional, Desembaraço/impostos — cada um com `evento_key` estável
- **Conversão cambial**: Uso de coalesce(ptax_realizada, ptax_estimada, última_disponível_anterior) para cálculo em BRL
- **CIF/FOB completo**: FOB gera evento de frete internacional separado; CIF opcionalmente também

---

## Design e Navegação

- Sidebar de navegação com ícones e labels para as 7 telas
- Visual moderno: cards com gradientes sutis, badges coloridos de status, gráficos de resumo no topo das telas principais
- Paleta de cores profissional com acentos em azul/verde
- Responsivo para desktop (foco principal) e tablet

