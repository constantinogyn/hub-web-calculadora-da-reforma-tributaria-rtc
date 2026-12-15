# Arquivos de teste

- `nfse_valido_com_IBSCBS.xml`: cópia sem alterações de
  `src/test/resources/xml/nfse/valido/nota/nfse_valido_com_IBSCBS.xml` do
  repositório ReceitaFederal/calculadora-rtc-regime-regular (tag 1.7.3,
  commit 354241487cc78173aa4836084b4a29c4da29d353), licença MIT,
  Copyright (c) 2026 Receita Federal do Brasil. Os dados (empresas, CNPJs)
  são fictícios no próprio arquivo oficial.
- `nfe_valido.xml` e `nfce_valido.xml`: cópias sem alterações de
  `src/test/resources/xml/nfe/valido/nota/nfe_valido.xml` e
  `src/test/resources/xml/nfce/valido/nota/nfce_valido.xml` do mesmo
  repositório, tag e licença. Atenção: no repositório oficial esses arquivos
  servem para testar a ESTRUTURA (esquema XSD). Na NF-e os valores fecham com
  as fórmulas do leiaute; na NFC-e os números são ilustrativos e não fecham
  (por isso a conferência do app aponta divergências nela, o que é esperado).
- `lc123-anexos-planalto.json`: limites das faixas, alíquotas nominais,
  parcelas a deduzir e percentuais de repartição dos Anexos I a V da
  LC 123/2006 (redação da LC 155/2016), extraídos automaticamente do texto
  compilado publicado no Planalto
  (www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm, arquivo HTML salvo em
  2026-12-14). Ignora os trechos riscados (redações revogadas). Serve para
  conferir, nos testes, a tabela digitada em `src/engines/lc123.ts`.
