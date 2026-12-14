# Simulador RTC (não oficial)

Simulador independente da Reforma Tributária do Consumo (CBS, IBS e Imposto Seletivo).

> **Este app não é oficial e não tem vínculo com a Receita Federal.** Os resultados são
> simulações e não substituem os motores oficiais nem a legislação.

O app usa como **dado de referência** a tabela oficial de classificações tributárias
(cClassTrib, CST, reduções e alíquotas de 2026) publicada pela Receita Federal no
repositório [`ReceitaFederal/calculadora-rtc-regime-regular`](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular)
(tag 1.7.3). As regras de cálculo foram **reescritas em TypeScript**; o app não executa
os motores oficiais (Java e Go).

## O que o app faz

| Tela | O que faz |
| --- | --- |
| **Visão Geral** | Linha do tempo 2026–2033, alíquotas de cada ano (com a origem) e simulações salvas no navegador. |
| **Regime Regular** | Calcula CBS, IBS estadual, IBS municipal e IS por item, com memória de cálculo. Exporta JSON e CSV. |
| **Simples Nacional** | Estima CBS e IBS dentro do DAS e compara com o recolhimento "por fora". |
| **Resumo da NFS-e** | Lê o XML de uma NFS-e e gera um PDF auxiliar **simplificado** (não é a DANFSe oficial). |
| **Validador XML** | Confere o grupo `<IBSCBS>`, CST × cClassTrib e a conta base × alíquota. Não valida o esquema (XSD). |
| **Fontes e Versões** | Mostra os repositórios usados como referência (tag e commit), os dados embutidos e os autotestes. |

## O que é oficial e o que é estimativa

| Item | Situação |
| --- | --- |
| Tabela de cClassTrib, CST e reduções | **Oficial** — extraída das migrações SQL (até V0074) pelo script `scripts/gerar-catalogo-oficial.py`. |
| Alíquotas de 2026 (CBS 0,9%, IBS estadual 0,1%, IBS municipal 0%) | **Oficial** — tabela de alíquotas de referência da base oficial. |
| Alíquotas de 2027 a 2033 | **Estimativa do app.** A base oficial removeu esses valores (migrações V0053 e V0056). Na tela você pode usar a estimativa ou informar as suas. Todo resultado mostra a origem. |
| Imposto Seletivo | **Sem alíquota oficial.** O app só calcula IS com a alíquota que você informar, a partir de 2027. |
| Simples Nacional | **Estimativa do app.** As tabelas da LC 123/2006 (faixas, alíquotas, deduções e repartição entre os tributos, inclusive o teto de 5% do ISS dos Anexos III e IV) foram **conferidas com o texto compilado da lei no Planalto**, e um teste automático refaz essa conferência. A divisão do DAS entre CBS e IBS a partir de 2027 continua sendo uma metodologia própria do app, sem fonte oficial. Se você informar as alíquotas pCBSSN e pIBSSN do PGDAS-D, o app usa a fórmula oficial. |
| PDF da NFS-e | **Não oficial.** Resumo simplificado, sem o leiaute da DANFSe. |
| Arredondamento | Segue a ADR003 do motor oficial: conta decimal exata, arredondamento HALF_EVEN, valores com 2 casas e alíquotas com até 4 casas. |

Classificações "sem alíquota" ou com alíquota zero na tabela oficial (por exemplo, suspensão,
CST 550): sem alíquotas informadas o valor é zero; a partir de 2027, se você informar
alíquotas, elas prevalecem, como no motor oficial. Reduções oficiais (por exemplo, 100%)
continuam valendo depois disso. O resultado mostra um aviso nesses casos.

No Simples Nacional, a metodologia de estimativa (CBS/IBS dentro do DAS, inclusive zero em
2026) foi aprovada pelo responsável pelo projeto, mas continua sendo estimativa sem fonte oficial.

## Como rodar no Windows

### 1. Instale o Node.js

Baixe a versão **LTS** (22.12 ou mais nova) em <https://nodejs.org> e instale com as opções padrão.
Para conferir, abra o **Prompt de Comando** (ou PowerShell) e digite:

```bash
node --version
```

### 2. Baixe o projeto

Baixe o ZIP do repositório no GitHub (botão **Code → Download ZIP**) e extraia numa pasta,
por exemplo `C:\projetos\simulador-rtc`. No Prompt de Comando, entre na pasta:

```bash
cd C:\projetos\simulador-rtc
```

### 3. Instale as dependências

```bash
npm install
```

Não use `--force` nem `--legacy-peer-deps`: a instalação deve funcionar sem eles.

### 4. Abra o app

```bash
npm run dev
```

Abra <http://localhost:3000> no navegador. Para parar, aperte `Ctrl + C` no Prompt.

### Outros comandos

| Comando | Para que serve |
| --- | --- |
| `npm test` | Roda os testes (exemplos oficiais e casos de erro). |
| `npm run lint` | Confere os tipos do TypeScript. |
| `npm run build` | Gera a versão de produção na pasta `dist`. |
| `npm start` | Abre a versão de produção (rode `npm run build` antes). |
| `npm run check` | Roda lint, testes e build em sequência. |
| `npm run clean` | Apaga a pasta `dist`. |

### Porta e endereço

Por padrão o servidor só aceita conexões do próprio computador (`127.0.0.1`), na porta 3000.
Para mudar, defina as variáveis antes de rodar. No **PowerShell**:

```bash
$env:PORT="8080"; npm run dev
```

No **Prompt de Comando**:

```bash
set PORT=8080&& npm run dev
```

Para aceitar conexões de outras máquinas (por exemplo, no Google AI Studio ou Cloud Run),
use `HOST=0.0.0.0` da mesma forma.

## Estrutura

```
server.ts                 # inicia o servidor (Vite em desenvolvimento, dist em produção)
server/app.ts             # rotas da API /api/v1/*
server/autoteste.ts       # autotestes mostrados em "Fontes e Versões"
src/engines/              # cálculo, sem interface
  data/cclasstrib-oficial.json   # dados extraídos da base oficial
  referencias.ts          # versões e commits dos repositórios de referência (lugar único)
  transicao.ts            # cronograma e alíquotas por ano (oficial x estimativa)
  classificacao.ts        # validação de cClassTrib e CST
  regimeRegular.ts        # cálculo de CBS, IBS e IS
  simplesNacional.ts, lc123.ts   # estimativa do Simples Nacional
  decimal.ts              # conta decimal exata e arredondamento HALF_EVEN
  xmlTools.ts, danfsePdf.ts      # leitura de XML e PDF auxiliar
src/components/           # telas, divididas por módulo
scripts/gerar-catalogo-oficial.py  # regenera o JSON a partir das migrações oficiais
```

## Atualizar os dados oficiais

Os dados **não se atualizam sozinhos**. Ao abrir, o app consulta o GitHub da Receita
Federal e, se houver versão mais nova de algum repositório de referência, mostra um
aviso no topo da tela e na tela "Fontes e Versões". O aviso não muda nenhum dado.
Sem internet, aparece "Não verificado". Para desligar a consulta, defina
`RTC_VERIFICAR_ATUALIZACOES=0` (do mesmo jeito que `PORT`, explicado acima).

Para atualizar de fato (tarefa de quem mantém o app):

1. Clone o repositório oficial na tag desejada.
2. Rode `python scripts/gerar-catalogo-oficial.py <pasta-do-clone>` (veja as instruções no próprio script).
3. Atualize a tag e o commit em `src/engines/referencias.ts`.
4. Rode `npm run check`.

## Licença

Os dados e o XML de exemplo derivados dos repositórios da Receita Federal seguem a
Licença MIT deles; veja [LICENSE-RECEITA.md](LICENSE-RECEITA.md). O código deste app
ainda não tem um arquivo de licença próprio.
