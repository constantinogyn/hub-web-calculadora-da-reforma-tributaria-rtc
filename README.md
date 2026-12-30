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
| **Conferir notas (XML)** | Confere CBS e IBS de várias NF-e, NFC-e e NFS-e de uma vez, **item por item**, com resumo por mês e planilha (CSV). Roda no navegador: os arquivos não vão para o servidor. Veja abaixo. |
| **Fontes e Versões** | Mostra os repositórios usados como referência (tag e commit), os dados embutidos e os autotestes. |

### Conferir notas (XML)

Arraste os XMLs das notas (baixados do Emissor Nacional da NFS-e, do site da Fazenda do
seu estado ou do sistema do seu contador). Informe seu CNPJ ou CPF, se quiser separar
notas **emitidas** e **recebidas** (com só os 8 primeiros dígitos do CNPJ, vale para todas as
filiais).

O app confere, em cada item:

- se o cClassTrib existe na tabela oficial e se o CST combina com ele;
- se a redução de alíquota da nota é a que a tabela oficial prevê para o cClassTrib;
- a alíquota efetiva (alíquota × (1 − redução), e × (1 − redutor) na NFS-e de compra governamental);
- o valor: base × alíquota efetiva ÷ 100, arredondado em HALF_EVEN, menos o diferimento —
  a mesma conta do motor oficial e do leiaute da NFS-e;
- se a soma dos itens bate com o total da nota;
- a alíquota do ano: em 2026, contra a **oficial**; em 2027, contra a fixada pelo Senado (até
  28/02/2027 a nota também pode trazer a de 2026); de 2028 em diante, contra a **estimativa** do
  app. De 2027 em diante só informa, porque a base da Receita ainda não traz as alíquotas.

Não confere: a base de cálculo, o valor do diferimento, a devolução de tributos, monofasia,
créditos presumidos, o esquema (XSD), a assinatura e a situação da nota na SEFAZ ou no
Ambiente Nacional. Diferença de 1 centavo aparece como "Diferença de 1 centavo", e não como
erro, porque pode ser outro critério de arredondamento.

Os arquivos são lidos **no navegador** e não são enviados ao servidor nem guardados.

## O que é oficial e o que é estimativa

| Item | Situação |
| --- | --- |
| Tabela de cClassTrib, CST e reduções | **Oficial** — extraída das migrações SQL (até V0074) pelo script `scripts/gerar-catalogo-oficial.py`. |
| Alíquotas de 2026 (CBS 0,9%, IBS estadual 0,1%, IBS municipal 0%) | **Oficial** — tabela de alíquotas de referência da base oficial. |
| Alíquotas de 2027 | CBS de 10,4% (referência de 10,5% fixada pelo Senado, Resolução 61/2026, menos 0,1 ponto) e IBS de 0,1%. Ainda não constam da base oficial da Receita. Cobrança só a partir de 01/03/2027 (acordo homologado no STF em 21/12/2026, ADIs 8.053 e 8.071; falta o plenário julgar). |
| Alíquotas de 2028 a 2033 | **Estimativa do app.** A base oficial removeu esses valores (migrações V0053 e V0056). Na tela você pode usar a estimativa ou informar as suas. Todo resultado mostra a origem. |
| Imposto Seletivo | **Sem alíquota oficial.** O app só calcula IS com a alíquota que você informar, a partir de 01/03/2027. |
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

## Publicar na internet (Render)

Assim qualquer pessoa abre o app por um link, sem instalar nada. O projeto já vem
com o arquivo `render.yaml`, que diz ao Render como montar e iniciar o app.

1. Crie uma conta em [render.com](https://render.com) usando **Sign in with GitHub**.
2. No painel, clique em **New +** → **Blueprint**.
3. Escolha este repositório (se ele não aparecer, clique em **Configure GitHub** e
   libere o acesso a ele).
4. O Render lê o `render.yaml` e mostra o serviço `simulador-rtc` no plano **Free**.
   Ele pergunta o valor de `RTC_GITHUB_TOKEN`: pode deixar em branco (veja abaixo).
5. Clique em **Apply** (ou **Deploy Blueprint**). A primeira montagem leva alguns minutos.
6. Quando aparecer **Live**, o link fica no topo da página do serviço, algo como
   `https://simulador-rtc.onrender.com` (o nome final pode mudar se já existir).

Depois disso, **cada merge na `main` publica a nova versão sozinho**.

Bom saber:

- **Plano grátis "dorme"**: depois de uns 15 minutos sem acesso, o primeiro acesso
  seguinte demora cerca de 1 minuto para abrir. Depois fica normal.
- **Nada é guardado no servidor**: os cálculos acontecem na hora e não ficam salvos.
- **Aviso de versão nova (opcional)**: o Render divide o endereço de internet com
  outros sites, e o GitHub limita consultas sem login. Se o aviso aparecer como
  "Não verificado", crie um token em GitHub → Settings → Developer settings →
  Personal access tokens → **Fine-grained tokens**, com acesso só a
  **Public repositories** e nenhuma permissão extra, e cole em
  `RTC_GITHUB_TOKEN` na aba **Environment** do serviço no Render. Nunca coloque o
  token em arquivo do projeto.

Se preferir criar sem o Blueprint (**New +** → **Web Service**), use:

| Campo | Valor |
|---|---|
| Runtime | Node |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Variável de ambiente | `HOST` = `0.0.0.0` |
| Health Check Path | `/api/v1/ping` |

Se a publicação falhar, abra a aba **Logs** (ou **Events** → clique no deploy que
falhou) e procure as últimas linhas em vermelho. Erros comuns:

| Mensagem | O que fazer |
|---|---|
| `vite: not found` | O Build Command precisa ter `--include=dev`, como na tabela acima. |
| `No open ports detected` / `Port scan timeout` | Confira se o Start Command é `npm start` (não `node server.ts`). |
| `Pasta dist/ não encontrada` | O Build Command precisa terminar com `&& npm run build`. |
| `Cannot find module` ou `Unsupported engine` | Defina a variável `NODE_VERSION` = `22.12.0` na aba **Environment**. |

## Estrutura

```
render.yaml               # configuração para publicar no Render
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
  conferenciaNotas.ts     # conferência de CBS/IBS em XMLs de NF-e, NFC-e e NFS-e
  xmlLeitura.ts, xmlTools.ts, danfsePdf.ts   # leitura de XML e PDF auxiliar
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
Licença MIT deles; veja [LICENSE-RECEITA.md](LICENSE-RECEITA.md).

O código deste app é aberto, sob a Licença MIT; veja [LICENSE](LICENSE). Qualquer
pessoa pode usar, copiar, modificar e até vender, desde que mantenha o aviso de
licença. O software é fornecido "como está", sem garantia: os resultados são
simulações e não substituem a apuração oficial nem um profissional.
