> **Nota (revisão de 2026-12):** este é o documento de planejamento original,
> gerado no Google AI Studio. Ele foi mantido só como histórico e **não descreve o
> app atual**. Várias afirmações dele não se confirmaram: a "Portaria Cotec nº
> 342/2026" não foi encontrada em fonte oficial; o app não executa os motores
> oficiais; e os commits e hashes citados eram fictícios. Veja o README e a tela
> "Fontes e versões" para a situação real. O arquivo saiu de `public/` para não
> ser servido junto com o site.

# Blueprint de Desenvolvimento: Hub Web — Calculadora da Reforma Tributária (RTC)

> **Documento de Especificação Técnica, Arquitetura e Design (PRD + Guia de Implementação)**  
> **Base Oficial:** Organização `ReceitaFederal` no GitHub — formalizada pela **Portaria Cotec nº 342, de 12 de novembro de 2026** (parceria RFB + Serpro, Licença MIT).

---

## 1. Visão Geral do Produto

O objetivo deste projeto é construir uma **aplicação web moderna, responsiva e auditável** que centraliza, em um **dashboard unificado e elegante**, os três motores oficiais de código aberto publicados pela Receita Federal do Brasil para a Reforma Tributária do Consumo (RTC):

1. **Regime Regular** (`ReceitaFederal/calculadora-rtc-regime-regular`): Cálculo de **CBS**, **IBS** e **Imposto Seletivo (IS)**, com memória de cálculo, fundamentação legal e validação de documentos fiscais.
2. **Simples Nacional** (`ReceitaFederal/calculadora-rtc-simples-nacional`): Regras específicas de apuração de **CBS** e **IBS** para empresas optantes pelo Simples Nacional.
3. **Gerador de DANFSe** (`ReceitaFederal/calculadora-rtc-gerador-danfse`): Conversão de arquivos XML de Nota Fiscal de Serviço Eletrônica (NFS-e) no Documento Auxiliar em PDF (DANFSe).

### Princípios Fundamentais
- **Fidelidade Fiscal:** A lógica tributária **não** deve ser reescrita no frontend; o aplicativo consome os motores oficiais em contêineres isolados.
- **Transparência & Compliance:** Exibição clara da memória de cálculo, da base legal e dos hashes de integridade registrados na Portaria Cotec nº 342/2026.
- **Clareza Visual:** Transformar regras fiscais complexas em uma interface limpa, de fácil leitura e orientada à produtividade (contadores, analistas fiscais, desenvolvedores e empresários).

---

## 2. Arquitetura da Solução

Como os repositórios oficiais combinam ecossistemas distintos (motores em **Java/Maven** com banco SQLite migrado via **Flyway** para os cálculos, e serviço em **Go** para geração do PDF da DANFSe), a arquitetura recomendada utiliza um padrão **BFF (Backend-for-Frontend)** orquestrado com **Docker Compose**.

```text
+-------------------------------------------------------------------+
|                   FRONTEND WEB (Next.js / React)                  |
|   Dashboard Unificado | Regime Regular | Simples | DANFSe | Audit |
+---------------------------------+---------------------------------+
                                  | REST / JSON / PDF Stream
                                  v
+-------------------------------------------------------------------+
|               API GATEWAY / BFF (Node.js ou FastAPI)              |
|  - Validação de schemas (Zod/Pydantic)                            |
|  - Roteamento unificado, CORS, Rate Limiting e Logs               |
|  - Verificação de status e hashes dos repositórios oficiais       |
+-----------+---------------------+---------------------+-----------+
            |                     |                     |
            v                     v                     v
+-------------------+   +-------------------+   +-------------------+
| Serviço 1 (Java)  |   | Serviço 2 (Java)  |   | Serviço 3 (Go)    |
| Regime Regular    |   | Simples Nacional  |   | Gerador DANFSe    |
| (CBS, IBS, IS)    |   | (CBS, IBS SN)     |   | (XML -> PDF)      |
+---------+---------+   +---------+---------+   +-------------------+
          |                       |
          +-----------+-----------+
                      v
          +-----------------------+
          |  calculadora-pro.db   |
          | (SQLite via Flyway -  |
          |  modo somente leitura)|
          +-----------------------+
```

### Estratégia de Integridade e Atualização
- Fixar (*pin*) os commits oficiais de cada repositório da `ReceitaFederal` em um arquivo `rfb-manifest.json`.
- Incluir um script de CI/verificação que compara o hash SHA do código baixado com os hashes oficiais da **Portaria Cotec nº 342/2026** e das *releases* subsequentes.
- Manter os avisos de copyright e o arquivo `LICENSE-RECEITA.md` (Licença MIT) visíveis no repositório e no rodapé da aplicação.

---

## 3. Design System & Identidade Visual (UI/UX)

A interface deve seguir uma estética **"GovTech / FinTech de Precisão"**: sóbria, confiável, altamente legível e livre de poluição visual.

### Paleta de Cores Sugerida (Light & Dark Mode)
| Função | Light Mode | Dark Mode | Uso |
| :--- | :--- | :--- | :--- |
| **Fundo Principal** | `#F8FAFC` (Slate 50) | `#0B1120` (Navy 950) | Canvas do dashboard |
| **Superfície / Cards** | `#FFFFFF` | `#111827` (Gray 900) | Painéis, formulários e tabelas |
| **Bordas Sutis** | `#E2E8F0` (Slate 200) | `#1F2937` (Gray 800) | Divisores de cards e inputs |
| **Primária (Institucional)** | `#1E3A8A` (Blue 900) | `#3B82F6` (Blue 500) | Ações principais, foco, sidebar ativa |
| **Acento — Regime Regular** | `#2563EB` (Blue 600) | `#60A5FA` (Blue 400) | Badges e gráficos de CBS/IBS/IS |
| **Acento — Simples Nacional** | `#059669` (Emerald 600) | `#34D399` (Emerald 400) | Identificação visual do módulo Simples |
| **Acento — Gerador DANFSe** | `#7C3AED` (Violet 600) | `#A78BFA` (Violet 400) | Identificação visual do módulo PDF/XML |
| **Alertas / Compliance** | `#D97706` (Amber 600) | `#FBBF24` (Amber 400) | Avisos de transição tributária e validação |

### Tipografia e Regras de Dados
- **Interface:** `Inter` ou `Plus Jakarta Sans` para títulos e textos.
- **Valores Monetários, Alíquotas e Códigos Fiscais (NCM/CST/XML):** `JetBrains Mono` com `font-variant-numeric: tabular-nums` para alinhamento perfeito em colunas e tabelas.
- **Espaçamento:** Grid de 12 colunas com `gap-6` (24px) e cantos suavizados (`rounded-xl`).

---

## 4. Estrutura do Dashboard e Módulos

### Navegação Principal (Sidebar Fixa + Topbar)
- **Sidebar (Esquerda, colapsável):**
  - Logo + Badge `RTC 2026 · MIT`
  - `Visão Geral` (Dashboard Hub)
  - `Regime Regular` (CBS, IBS e IS)
  - `Simples Nacional` (CBS e IBS)
  - `Gerador de DANFSe` (XML → PDF)
  - *Divisor*
  - `Validador XML` (Acesso rápido)
  - `Auditoria & Versões` (Hashes Portaria Cotec nº 342)
- **Topbar:**
  - Breadcrumb contextual
  - Seletor de Ano de Competência (ex.: `2026` a `2033` — período de transição da Reforma)
  - Indicador de saúde dos 3 motores (bolinha verde pulsante / *Healthcheck*)
  - Alternador de tema (Claro / Escuro)

---

### Módulo 0: Visão Geral (Home Dashboard)
- **Header de Boas-Vindas:** Resumo rápido com atalhos diretos para iniciar um cálculo ou gerar uma DANFSe.
- **Cards das 3 Ferramentas Oficiais (Hero Grid — 3 colunas):**
  - Cada card exibe: Ícone distinto, nome do módulo, breve descrição, repositório oficial vinculado (`ReceitaFederal/...`), status do serviço (`Online` + versão/commit curto) e botão de ação primário (`Abrir Calculadora` / `Gerar PDF`).
- **Painel de Simulações Recentes (LocalStorage ou Banco):** Tabela compacta com as últimas apurações feitas na sessão (tipo, valor da operação, total de tributos, data/hora e botão para reabrir).
- **Widget Educativo de Transição:** Barra de progresso interativa explicando o cronograma da Reforma Tributária (alíquotas-teste de 2026 até a vigência plena em 2033).

---

### Módulo 1: Calculadora — Regime Regular
*Integrada ao repositório `ReceitaFederal/calculadora-rtc-regime-regular`*

Layout dividido em **2 colunas assimétricas** (Desktop: 7 colunas para entrada de dados / 5 colunas fixas `sticky` para o resultado em tempo real):

1. **Painel de Entrada (Esquerda):**
   - **Dados da Operação:** Data do fato gerador, UF e Município de origem/destino, tipo de operação (venda, serviço, importação).
   - **Itens / Produtos / Serviços:** Tabela dinâmica para adicionar 1 ou mais itens com NCM/NBS, valor unitário, quantidade, descontos, CST e `cClassTrib` (com busca *autocomplete* baseada nas tabelas do banco `calculadora-pro.db`).
   - **Aba Secundária — Validador de Documento Fiscal:** Área para colar ou subir um XML (NF-e / NFC-e / NFS-e) e validar as tags da Reforma Tributária contra o motor oficial.

2. **Painel de Resultado (Direita — Sticky):**
   - **Cards de Totais:** Base de Cálculo, **CBS** (Federal), **IBS** (Estadual + Municipal), **Imposto Seletivo (IS)** e **Carga Tributária Efetiva (%)**.
   - **Gráfico Donut / Barra Empilhada:** Composição visual do preço final vs. tributos.
   - **Acordeão — Memória de Cálculo & Fundamentação Legal:** Exibe passo a passo as fórmulas aplicadas, reduções de alíquota e dispositivos legais retornados pelo motor da RFB.
   - **Ações:** Exportar resumo (JSON / PDF / CSV) e Copiar memória de cálculo.

---

### Módulo 2: Calculadora — Simples Nacional
*Integrada ao repositório `ReceitaFederal/calculadora-rtc-simples-nacional`*

Layout focado em **simplicidade e clareza para PMEs e contadores**:

1. **Formulário Guiado (Stepper ou Seções Claras):**
   - Enquadramento e atividade (resolução de Anexo / atividade econômica via serviços oficiais do motor).
   - Receita Bruta acumulada (RBT12) e valor da operação/item.
   - Opção de recolhimento (por dentro do DAS vs. recolhimento regular por fora para transferência de crédito).
2. **Painel de Resultado & Comparativo:**
   - Exibição destacada das parcelas de **CBS** e **IBS** calculadas.
   - **Cartão de Destaque de Crédito:** Indica de forma didática o valor do crédito tributário passível de aproveitamento pelo adquirente.
   - Detalhamento das alíquotas efetivas aplicadas e política de arredondamento oficial.

---

### Módulo 3: Gerador de DANFSe
*Integrada ao repositório `ReceitaFederal/calculadora-rtc-gerador-danfse`*

Layout focado em **produtividade documental (Split View 50/50)**:

1. **Área de Entrada (Esquerda):**
   - **Drag & Drop Zone** para arquivos `.xml` de NFS-e (suporte a envio único ou lote).
   - **Editor XML com Syntax Highlighting:** Permite colar ou inspecionar o XML diretamente no navegador, com botão "Carregar XML de Exemplo".
   - Feedback instantâneo de validação estrutural antes da renderização.
2. **Visualizador em Tempo Real (Direita):**
   - Pré-visualização embutida do PDF gerado (`<iframe>` ou `react-pdf`).
   - Barra de ações flutuante: **Baixar PDF**, **Imprimir**, **Limpar** e metadados extraídos do XML (Prestador, Tomador, Número da NFS-e, Valor do Serviço).

---

### Módulo 4: Auditoria, Integridade & Governança
- Tabela com os 3 repositórios oficiais (`ReceitaFederal/...`), URL do GitHub, hash SHA do commit em execução e selo **Verificado (Portaria Cotec nº 342/2026)**.
- Status de sincronização do banco `calculadora-pro.db` (versão da migração Flyway).
- Seção de transparência sobre a **Licença MIT** e créditos à Receita Federal do Brasil e ao Serpro.

---

## 5. Stack Tecnológica Recomendada

| Camada | Tecnologia | Justificativa |
| :--- | :--- | :--- |
| **Frontend** | **Next.js (App Router) + TypeScript** | Performance, rotas organizadas, tipagem estrita para dados fiscais. |
| **Estilização** | **Tailwind CSS + shadcn/ui** | Componentes acessíveis, design refinado e alta velocidade de construção. |
| **Ícones & Gráficos** | **Lucide React + Recharts** | Ícones consistentes e gráficos limpos para composição tributária. |
| **Formulários & Validação** | **React Hook Form + Zod** | Validação robusta de campos fiscais (CNPJ, NCM, valores decimais). |
| **Estado / Cache API** | **TanStack Query (React Query)** | Cache de tabelas auxiliares (NCM/cClassTrib) e estados de loading fluidos. |
| **BFF / Gateway** | **Node.js (Fastify) ou Next.js Route Handlers** | Orquestra chamadas aos motores Java/Go sem expor portas internas. |
| **Infraestrutura** | **Docker + Docker Compose** | Sobe os 3 motores oficiais + BFF + Frontend com um único comando. |

---

## 6. Estrutura de Pastas Sugerida (Monorepo)

```text
hub-calculadora-rtc/
├── docker-compose.yml              # Orquestra frontend, bff e os 3 motores RFB
├── rfb-manifest.json               # Commits pinados e hashes oficiais (Portaria 342)
├── LICENSE                         # Licença MIT do projeto
├── LICENSE-RECEITA.md              # Aviso de copyright e MIT da Receita Federal
├── scripts/
│   └── verify-integrity.sh         # Valida hashes SHA contra a Portaria Cotec 342
├── engines/                        # Submódulos ou clones pinados dos repos oficiais
│   ├── regime-regular/             # ReceitaFederal/calculadora-rtc-regime-regular
│   ├── simples-nacional/           # ReceitaFederal/calculadora-rtc-simples-nacional
│   └── gerador-danfse/             # ReceitaFederal/calculadora-rtc-gerador-danfse
├── apps/
│   ├── bff/                        # API Gateway unificada (Fastify / TypeScript)
│   │   ├── src/routes/
│   │   │   ├── regime-regular.ts
│   │   │   ├── simples-nacional.ts
│   │   │   ├── danfse.ts
│   │   │   └── health.ts
│   └── web/                        # Aplicação Web Dashboard (Next.js + Tailwind)
│       ├── src/app/
│       │   ├── page.tsx            # Visão Geral (Hub)
│       │   ├── regime-regular/page.tsx
│       │   ├── simples-nacional/page.tsx
│       │   ├── danfse/page.tsx
│       │   └── auditoria/page.tsx
│       ├── src/components/
│       │   ├── layout/             # Sidebar, Topbar, ThemeToggle
│       │   ├── calculators/        # Formulários e painéis de resultado
│       │   ├── danfse/             # Dropzone XML e PDF Viewer
│       │   └── ui/                 # Componentes shadcn/ui
│       └── src/lib/                # Schemas Zod, formatadores BRL, cliente API
└── README.md
```

---

## 7. Contratos de API (BFF Unificado)

Todos os endpoints do frontend devem conversar apenas com o BFF (`/api/v1/...`), garantindo padronização de erros e facilidade de manutenção quando a Receita Federal publicar novas versões.

### Endpoints Principais
| Método | Rota BFF | Motor Destino | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Todos | Retorna status (`up`/`down`), versão e commit SHA de cada motor. |
| `POST` | `/api/v1/regime-regular/calcular` | `calculadora-rtc-regime-regular` | Calcula CBS, IBS e IS + retorna memória de cálculo e base legal. |
| `POST` | `/api/v1/regime-regular/validar-xml` | `calculadora-rtc-regime-regular` | Valida documento fiscal XML segundo regras da RTC. |
| `POST` | `/api/v1/simples-nacional/calcular` | `calculadora-rtc-simples-nacional` | Calcula CBS e IBS sob as regras do Simples Nacional. |
| `POST` | `/api/v1/danfse/gerar` | `calculadora-rtc-gerador-danfse` | Recebe XML (`application/xml` ou `multipart/form-data`) e retorna stream `application/pdf`. |

### Exemplo de Resposta Padronizada (Cálculo)
```json
{
  "meta": {
    "engine": "calculadora-rtc-regime-regular",
    "commitSha": "f1eebd7",
    "timestamp": "2026-11-23T18:30:00Z"
  },
  "resumo": {
    "valorOperacao": 10000.00,
    "cbs": { "aliquota": 0.009, "valor": 90.00 },
    "ibsEstadual": { "aliquota": 0.0005, "valor": 5.00 },
    "ibsMunicipal": { "aliquota": 0.0005, "valor": 5.00 },
    "impostoSeletivo": { "aliquota": 0.0, "valor": 0.00 },
    "totalTributos": 100.00,
    "cargaEfetivaPercentual": 1.00
  },
  "memoriaCalculo": [
    {
      "tributo": "CBS",
      "formula": "Base * Aliquota_Efetiva",
      "fundamentacaoLegal": "LC 214/2025 - Período de Transição"
    }
  ]
}
```

---

## 8. Roteiro de Implementação (Checklist por Fases)

- [ ] **Fase 1 — Setup & Infraestrutura:** Configurar o monorepo, criar `rfb-manifest.json`, subir os 3 repositórios oficiais via Docker Compose (incluindo a geração do `calculadora-pro.db` pelo Flyway) e validar o endpoint `/api/v1/health`.
- [ ] **Fase 2 — Shell do Dashboard & Design System:** Implementar Sidebar, Topbar, alternância Light/Dark, tipografia tabular e a tela inicial (`Visão Geral`) com os 3 cards de status.
- [ ] **Fase 3 — Módulo Regime Regular:** Construir o formulário de operação/itens, painel de resultados *sticky*, gráfico de composição tributária, acordeão de memória de cálculo e aba de validação de XML.
- [ ] **Fase 4 — Módulo Simples Nacional:** Construir o formulário guiado para optantes do Simples, painel de apuração CBS/IBS e visualização de transferência de crédito.
- [ ] **Fase 5 — Módulo Gerador de DANFSe:** Implementar upload drag-and-drop de XML, editor com destaque de sintaxe, integração de stream PDF e visualizador embutido com botão de download.
- [ ] **Fase 6 — Auditoria & Polimento:** Criar a página de Auditoria (hashes da Portaria Cotec nº 342/2026), testes E2E, responsividade mobile e otimização de acessibilidade.

---

## 9. Prompt Pronto para Agente de Código (Cursor / Windsurf / IA)

Caso deseje iniciar o desenvolvimento automaticamente com um assistente de código, cole a instrução abaixo referenciando este arquivo:

> *"Leia o arquivo `dashboard-rtc-rfb-blueprint.md` e inicie a implementação pela Fase 1 e Fase 2. Crie a estrutura de pastas com Next.js (App Router, TypeScript, Tailwind CSS e shadcn/ui) para o frontend, um BFF leve com dados mockados realistas inicialmente (prontos para conectar aos contêineres Docker dos repositórios oficiais da ReceitaFederal) e construa o Dashboard principal com navegação lateral separando claramente: Visão Geral, Regime Regular (CBS/IBS/IS), Simples Nacional (CBS/IBS), Gerador de DANFSe (XML para PDF) e Auditoria de Integridade (Portaria Cotec nº 342/2026). Garanta um visual moderno, limpo, com modo escuro e números tabulares."*