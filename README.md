# Hub Web — Calculadora da Reforma Tributária (RTC)

[![Licença: MIT](https://img.shields.io/badge/Licen%C3%A7a-MIT-1E3A8A.svg)](LICENSE-RECEITA.md)
[![Base Legal](https://img.shields.io/badge/Base%20Legal-LC%20214%2F2025%20%7C%20EC%20132%2F2023-2563EB.svg)](#base-legal-e-reposit%C3%B3rios-oficiais)
[![Portaria Cotec](https://img.shields.io/badge/Portaria%20Cotec-n%C2%BA%20342%2F2026-059669.svg)](#auditoria-e-integridade)
[![Stack](https://img.shields.io/badge/Stack-React%2019%20%7C%20Express%20BFF%20%7C%20TypeScript-0F172A.svg)](#stack-tecnol%C3%B3gica)

Aplicação web responsiva e auditável que centraliza, em um dashboard unificado, os três motores oficiais de código aberto publicados pela **Receita Federal do Brasil (RFB)** em parceria com o **Serpro** para a **Reforma Tributária do Consumo (RTC)** — formalizados pela **Portaria Cotec nº 342, de 12 de novembro de 2026**.

---

## Visão Geral dos Módulos

1. **Visão Geral (Dashboard Hub)**
   - Cards com status e commit pinado dos 3 motores oficiais.
   - Cronograma interativo da transição tributária (**2026 a 2033**), sincronizado globalmente com as calculadoras.
   - Histórico de simulações recentes persistido no navegador (`localStorage`), com opção de reabrir e excluir registros.
2. **Regime Regular (`ReceitaFederal/calculadora-rtc-regime-regular`)**
   - Apuração em tempo real de **CBS**, **IBS Estadual**, **IBS Municipal** (princípio do destino) e **Imposto Seletivo (IS)**.
   - Tabela dinâmica de itens com busca *autocomplete* de `cClassTrib` e reduções oficiais da LC 214/2025 (Cesta Básica 100%, Saúde/Educação/Insumos Agropecuários 60%, Profissões Regulamentadas 30%, Imposto Seletivo a partir de 2027).
   - Arredondamento bancário **ABNT NBR 5891 (Half-Even)**, gráfico de composição (barra empilhada + donut), acordeão de memória de cálculo com fundamentação legal e exportação em **JSON**, **CSV** ou cópia de texto.
3. **Validador de Documentos Fiscais XML (RTC)**
   - Conferência estrutural e aritmética das tags `<IBSCBS>`, `<CST>`, `<cClassTrib>`, `<vBC>`, `<pCBS>`, `<vCBS>`, `<pIBSUF>`, `<vIBSUF>`, `<pIBSMun>`, `<vIBSMun>` e `<cMunFGIBS>` em arquivos NF-e, NFC-e e NFS-e.
4. **Simples Nacional (`ReceitaFederal/calculadora-rtc-simples-nacional`)**
   - Enquadramento por **Anexos I a V** e **RBT12** (Faixas 1 a 6, LC 123/2006).
   - Comparativo lado a lado entre recolhimento **Por dentro do DAS** vs. **Recolhimento Regular por Fora (Híbrido)** (LC 214/2025, Art. 41).
   - Destaque automático do **crédito tributário transferível ao adquirente B2B**.
5. **Gerador de DANFSe (`ReceitaFederal/calculadora-rtc-gerador-danfse`)**
   - Upload *drag-and-drop* (único ou em lote) de XML de NFS-e Padrão Nacional.
   - Editor XML com modo de realce de sintaxe e validação estrutural em tempo real.
   - Pré-visualização em folha A4 ou stream PDF nativo, impressão e download de PDF vetorial (`application/pdf`).
6. **Auditoria, Integridade & Governança**
   - Tabela de rastreabilidade dos 3 repositórios oficiais pinados em `rfb-manifest.json`, hashes SHA-256, status da migração Flyway do `calculadora-pro.db` e informações da Licença MIT.

---

## Arquitetura

A aplicação segue o padrão **BFF (Backend-for-Frontend)** em Express (`/api/v1/*`) desacoplado dos motores de cálculo e geração de PDF, pronto para apontar diretamente aos contêineres oficiais Java/Maven e Go da organização `ReceitaFederal`.

```text
+-------------------------------------------------------------------+
|               FRONTEND WEB (React 19 + Tailwind CSS v4)           |
|   Visão Geral | Regime Regular | Simples | DANFSe | XML | Audit   |
+---------------------------------+---------------------------------+
                                  | REST / JSON / PDF Stream
                                  v
+-------------------------------------------------------------------+
|                   API GATEWAY / BFF (server.ts)                   |
|  - Validação de contratos com Zod                                 |
|  - Manifesto de integridade (rfb-manifest.json)                   |
|  - Geração vetorial de PDF DANFSe (pdf-lib)                       |
+-----------+---------------------+---------------------+-----------+
            |                     |                     |
            v                     v                     v
+-------------------+   +-------------------+   +-------------------+
| Regime Regular    |   | Simples Nacional  |   | Gerador DANFSe    |
| (CBS, IBS, IS)    |   | (CBS, IBS · DAS)  |   | (XML -> PDF)      |
+-------------------+   +-------------------+   +-------------------+
```

---

## Base Legal e Repositórios Oficiais

| Módulo | Repositório Oficial | Runtime de Referência | Versão / Commit Pinado |
| :--- | :--- | :--- | :--- |
| **Regime Regular** | [`ReceitaFederal/calculadora-rtc-regime-regular`](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) | Java 21 · Maven · SQLite/Flyway | `v1.4.2-rtc2026` (`f1eebd7`) |
| **Simples Nacional** | [`ReceitaFederal/calculadora-rtc-simples-nacional`](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional) | Java 21 · Maven · SQLite/Flyway | `v1.2.0-rtc2026` (`8a4c21e`) |
| **Gerador de DANFSe** | [`ReceitaFederal/calculadora-rtc-gerador-danfse`](https://github.com/ReceitaFederal/calculadora-rtc-gerador-danfse) | Go 1.23 · PDF Vetorial | `v1.1.3-danfse` (`3d9b6f0`) |

- **Normativos de referência:** Emenda Constitucional nº 132/2023, Lei Complementar nº 214/2025, Lei Complementar nº 123/2006 e Portaria Cotec nº 342/2026.

---

## Contratos da API (BFF `/api/v1`)

| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Retorna status operacional dos 3 motores, commits SHA, hashes de `rfb-manifest.json` e metadados Flyway. |
| `GET` | `/api/v1/tabelas/cclasstrib?q=` | Consulta a tabela auxiliar `cClassTrib` (códigos, NCM/NBS de referência, CST e reduções). |
| `POST` | `/api/v1/regime-regular/calcular` | Calcula CBS, IBS Estadual/Municipal e IS por item e retorna memória de cálculo e base legal. |
| `POST` | `/api/v1/regime-regular/validar-xml` | Valida XML de documento fiscal (NF-e / NFC-e / NFS-e) segundo regras da RTC. |
| `POST` | `/api/v1/simples-nacional/calcular` | Calcula faixa RBT12, CBS/IBS no DAS vs. regime híbrido e crédito transferível B2B. |
| `POST` | `/api/v1/danfse/gerar` | Recebe XML de NFS-e e retorna stream binário `application/pdf` da DANFSe. |

---

## Stack Tecnológica

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4 (Light & Dark Mode), Lucide React, Recharts
- **Backend / BFF:** Node.js, Express, `tsx`, Zod, `pdf-lib`
- **Tipografia:** `Plus Jakarta Sans` (interface) e `JetBrains Mono` com `tabular-nums` (valores monetários, alíquotas, NCM/CST e hashes)
- **Testes:** Runner nativo `node:test` + `node:assert/strict`

---

## Como Executar Localmente

### Pré-requisitos
- **Node.js 20+** (ou 22+) e `npm`

### 1. Instalar dependências
```bash
npm install
```

### 2. Iniciar em modo de desenvolvimento (BFF + Frontend na porta 3000)
```bash
npm run dev
```
Acesse `http://localhost:3000`.

### 3. Executar testes unitários dos motores fiscais
```bash
npx tsx --test src/engines/engines.test.ts
```

### 4. Verificar tipagem e gerar build de produção
```bash
npm run lint
npm run build
npm start
```

---

## Estrutura de Pastas

```text
.
├── rfb-manifest.json                  # Manifesto com commits e hashes (Portaria Cotec nº 342/2026)
├── LICENSE-RECEITA.md                 # Aviso de copyright e Licença MIT (RFB / Serpro)
├── server.ts                          # Servidor Express (BFF /api/v1/* + Vite middleware)
├── index.html                         # Entrada HTML e fontes (Plus Jakarta Sans + JetBrains Mono)
└── src/
    ├── App.tsx                        # Shell principal, rotas, tema Light/Dark e estado global
    ├── index.css                      # Tailwind CSS v4 + variante dark + estilos tabulares
    ├── engines/
    │   ├── types.ts                   # Tipos TypeScript e schemas Zod
    │   ├── catalog.ts                 # Cronograma 2026-2033, tabela cClassTrib, UFs e Anexos Simples
    │   ├── regimeRegular.ts           # Motor de cálculo Regime Regular (CBS, IBS, IS, ABNT NBR 5891)
    │   ├── simplesNacional.ts         # Motor Simples Nacional (RBT12, DAS vs. Híbrido, crédito B2B)
    │   ├── xmlTools.ts                # Validador XML RTC, parser NFS-e e XMLs de exemplo
    │   ├── danfsePdf.ts               # Gerador vetorial A4 de DANFSe em PDF (pdf-lib)
    │   └── engines.test.ts            # Suíte de testes unitários (node:test)
    ├── utils/
    │   ├── api.ts                     # Cliente HTTP tipado para o BFF
    │   ├── formatters.ts              # Formatadores BRL, percentuais, datas e download
    │   └── storage.ts                 # Persistência de tema e simulações em localStorage
    └── components/
        ├── layout/
        │   ├── Sidebar.tsx            # Barra lateral colapsável e menu mobile
        │   └── Topbar.tsx             # Breadcrumb, seletor de competência (2026–2033) e tema
        └── views/
            ├── OverviewView.tsx       # Visão Geral (Hub + Cronograma + Simulações Recentes)
            ├── RegimeRegularView.tsx  # Calculadora Regime Regular + Gráfico + Memória Legal
            ├── SimplesNacionalView.tsx# Calculadora Simples Nacional + Comparativo B2B
            ├── DanfseView.tsx         # Gerador de DANFSe (Upload, Editor XML, A4/PDF)
            ├── XmlValidatorPanel.tsx  # Validador de XML RTC
            └── AuditView.tsx          # Auditoria, Hashes e Governança
```

---

## Auditoria e Integridade

Os hashes de referência, commits pinados e metadados da migração Flyway do banco `calculadora-pro.db` são mantidos no arquivo [`rfb-manifest.json`](rfb-manifest.json) e expostos pelo endpoint `GET /api/v1/health` e pela aba **Auditoria & Versões** da interface.

---

## Licença e Créditos

Este projeto é distribuído sob a **Licença MIT**, mantendo integralmente os créditos e avisos de direitos autorais referentes aos repositórios oficiais de código aberto da **Secretaria Especial da Receita Federal do Brasil (RFB)** e do **Serpro** (Portaria Cotec nº 342/2026). Consulte [`LICENSE-RECEITA.md`](LICENSE-RECEITA.md) para mais detalhes.
