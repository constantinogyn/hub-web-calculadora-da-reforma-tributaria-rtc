# Licença dos dados de referência da Receita Federal

Este simulador **não é oficial** e não tem vínculo com a Receita Federal do Brasil.

Ele usa como **dado de referência** conteúdo dos repositórios públicos abaixo,
publicados pela Receita Federal sob a Licença MIT:

| Repositório | Tag | Commit | Uso neste app |
| --- | --- | --- | --- |
| [ReceitaFederal/calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) | 1.7.3 | `354241487cc78173aa4836084b4a29c4da29d353` | Tabela de cClassTrib, CST, reduções e alíquotas de referência, extraída das migrações SQL para `src/engines/data/cclasstrib-oficial.json`; exemplo de XML em `src/engines/__fixtures__/` |
| [ReceitaFederal/calculadora-rtc-simples-nacional](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional) | 1.0.2 | `f90b6525e6d5823e784baecfc6fef0ad2f04b74f` | Só consulta (fórmula e arredondamento). Nenhum arquivo copiado. |
| [ReceitaFederal/calculadora-rtc-gerador-danfse](https://github.com/ReceitaFederal/calculadora-rtc-gerador-danfse) | 1.0.0 | `8d79e6b2f7fad6375340afcb51c85ed370c64a14` | Só consulta. Nenhum arquivo copiado. |

As versões estão centralizadas em `src/engines/referencias.ts`.

O aviso de licença abaixo é o dos três repositórios (texto idêntico nos três) e
se aplica aos dados e ao exemplo de XML derivados deles:

---

MIT License

Copyright (c) 2026 Receita Federal do Brasil

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
