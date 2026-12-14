#!/usr/bin/env python3
"""
Gera src/engines/data/cclasstrib-oficial.json a partir das migrações SQL
oficiais (pasta flyway/sql) do repositório público
ReceitaFederal/calculadora-rtc-regime-regular.

Uso (só para quem mantém o app; não é necessário para instalar ou rodar):

    git clone --depth 1 --branch 1.7.3 https://github.com/ReceitaFederal/calculadora-rtc-regime-regular.git
    python scripts/gerar-catalogo-oficial.py calculadora-rtc-regime-regular

O script monta um banco SQLite temporário aplicando, em ordem, beforeMigrate,
B0001, V0002..Vnnnn e afterMigrate (como o Flyway), com checagem de chave
estrangeira desligada durante a carga, e confere a integridade no fim.
Requer apenas Python 3 (módulo sqlite3 da biblioteca padrão).
"""
import glob
import json
import os
import re
import sqlite3
import subprocess
import sys
import tempfile

SAIDA = os.path.join(os.path.dirname(__file__), '..', 'src', 'engines', 'data', 'cclasstrib-oficial.json')
TRIBUTOS = {2: 'CBS', 3: 'IBSUF', 4: 'IBSMun'}


def montar_banco(repo: str) -> sqlite3.Connection:
    base = os.path.join(repo, 'flyway', 'sql')
    arquivos = [os.path.join(base, 'criacao', 'beforeMigrate.sql'),
                os.path.join(base, 'criacao', 'B0001__sistema_tributario_completo.sql')]
    arquivos += sorted(glob.glob(os.path.join(base, 'manutencao', 'V*.sql')),
                       key=lambda p: int(re.search(r'V(\d+)__', p).group(1)))
    arquivos += [os.path.join(base, 'criacao', 'afterMigrate.sql')]
    caminho = os.path.join(tempfile.mkdtemp(), 'calculadora.db')
    con = sqlite3.connect(caminho)
    con.isolation_level = None
    for arquivo in arquivos:
        sql = open(arquivo, encoding='utf-8').read()
        sql = re.sub(r'(?i)PRAGMA\s+foreign_keys\s*=\s*ON', 'PRAGMA foreign_keys = OFF', sql)
        con.executescript(sql)
    violacoes = con.execute('PRAGMA foreign_key_check').fetchall()
    if violacoes:
        raise SystemExit(f'Banco gerado com {len(violacoes)} violações de chave estrangeira')
    return con


def git(repo: str, *args: str) -> str:
    return subprocess.check_output(['git', '-C', repo, *args], text=True).strip()


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    repo = sys.argv[1]
    con = montar_banco(repo)
    con.row_factory = sqlite3.Row

    ultima = con.execute('SELECT VRBD_VERSAO_BASE_DADO, VRBD_DATA, VRBD_DESCRICAO FROM VERSAO_BASE_DADO '
                         'ORDER BY VRBD_ID DESC LIMIT 1').fetchone()

    referencia = [
        {'tributo': TRIBUTOS[r['ALRE_TBTO_ID']], 'percentual': r['ALRE_VALOR'],
         'inicio': r['ALRE_INICIO_VIGENCIA'], 'fim': r['ALRE_FIM_VIGENCIA']}
        for r in con.execute('SELECT * FROM ALIQUOTA_REFERENCIA WHERE ALRE_TBTO_ID IN (2,3,4) ORDER BY ALRE_ID')
    ]

    tratamentos = {r['TRTR_ID']: r for r in con.execute('SELECT * FROM TRATAMENTO_TRIBUTARIO')}

    itens = []
    for c in con.execute('''
        SELECT ct.*, s.SITR_CD, s.SITR_DESCRICAO, s.SITR_IND_GIBSCBS
        FROM CLASSIFICACAO_TRIBUTARIA ct
        JOIN SITUACAO_TRIBUTARIA s ON s.SITR_ID = ct.CLTR_SITR_ID
        WHERE s.SITR_ID IN (SELECT SITR_ID FROM SITUACAO_TRIBUTARIA WHERE SITR_INICIO_VIGENCIA = '2026-01-01')
        ORDER BY ct.CLTR_CD, ct.CLTR_INICIO_VIGENCIA'''):
        cid = c['CLTR_ID']
        trats = []
        for tc in con.execute('SELECT * FROM TRATAMENTO_CLASSIFICACAO WHERE TRCL_CLTR_ID = ? ORDER BY TRCL_INICIO_VIGENCIA', (cid,)):
            t = tratamentos[tc['TRCL_TRTR_ID']]
            expr_aliq = (t['TRTR_EXPRESSAO_ALIQUOTA'] or '').strip()
            expr_base = (t['TRTR_EXPRESSAO_BASE_CALCULO'] or '').strip()
            if expr_base == 'baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado':
                base = 'integral'
            elif expr_base == 'baseCalculoInformada*0.5':
                base = 'metade'
            elif expr_base.endswith('*(1-100/100)'):
                base = 'zero'
            else:
                base = 'outra'
            motivo = None
            if t['TRTR_IN_POSSUI_AJUSTE']:
                motivo = 'O motor oficial marca este tratamento como não implementado (ajuste).'
            elif t['TRTR_IN_POSSUI_MONOFASIA'] or base == 'outra':
                motivo = 'Tributação monofásica ou base por quantidade: fora do escopo deste simulador.'
            elif expr_aliq not in ('aliquota', '0'):
                motivo = 'Expressão de alíquota não suportada por este simulador.'
            trats.append({
                'id': t['TRTR_ID'],
                'descricao': t['TRTR_DESCRICAO'],
                'inicio': tc['TRCL_INICIO_VIGENCIA'],
                'fim': tc['TRCL_FIM_VIGENCIA'],
                'aliquotaZero': expr_aliq == '0',
                'base': base,
                'diferimentoPercentual': float(t['TRTR_EXPRESSAO_PERCENTUAL_DIFERIMENTO']) * 100
                if (t['TRTR_EXPRESSAO_PERCENTUAL_DIFERIMENTO'] or '').strip() else None,
                'possuiReducao': bool(t['TRTR_IN_POSSUI_PERCENTUAL_REDUCAO']),
                'naoSuportado': motivo,
            })
        reducoes = [
            {'tributo': TRIBUTOS[r['PERE_TBTO_ID']], 'percentual': r['PERE_VALOR'],
             'inicio': r['PERE_INICIO_VIGENCIA'], 'fim': r['PERE_FIM_VIGENCIA']}
            for r in con.execute('SELECT * FROM PERCENTUAL_REDUCAO WHERE PERE_CLTR_ID = ? AND PERE_TBTO_ID IN (2,3,4) '
                                 'ORDER BY PERE_TBTO_ID, PERE_INICIO_VIGENCIA', (cid,))
        ]
        fixas = [
            {'tributo': TRIBUTOS[r['AADV_TBTO_ID']], 'percentual': r['AADV_VALOR'],
             'inicio': r['AADV_INICIO_VIGENCIA'], 'fim': r['AADV_FIM_VIGENCIA']}
            for r in con.execute('SELECT * FROM ALIQUOTA_AD_VALOREM WHERE AADV_CLTR_ID = ? AND AADV_TBTO_ID IN (2,3,4) '
                                 'AND AADV_VALOR IS NOT NULL ORDER BY AADV_TBTO_ID', (cid,))
        ]
        fundamentos = [
            r['FDLG_TEXTO_CURTO'] for r in con.execute(
                'SELECT f.FDLG_TEXTO_CURTO FROM FUNDAMENTACAO_CLASSIFICACAO fc '
                'JOIN FUNDAMENTACAO_LEGAL f ON f.FDLG_ID = fc.FDCL_FDLG_ID WHERE fc.FDCL_CLTR_ID = ? '
                'ORDER BY f.FDLG_ID', (cid,))
        ]
        itens.append({
            'codigo': c['CLTR_CD'],
            'descricao': c['CLTR_DESCRICAO'].strip(),
            'cst': c['SITR_CD'],
            'cstDescricao': c['SITR_DESCRICAO'],
            'grupoIbsCbs': bool(c['SITR_IND_GIBSCBS']),
            'tipoAliquota': c['CLTR_TIPO_ALIQUOTA'],
            'anexo': c['CLTR_ANEXO'],
            'inicio': c['CLTR_INICIO_VIGENCIA'],
            'fim': c['CLTR_FIM_VIGENCIA'],
            'fundamentacao': sorted(set(fundamentos), key=fundamentos.index),
            'tratamentos': trats,
            'reducoes': reducoes,
            'aliquotasFixas': fixas,
        })

    saida = {
        'fonte': {
            'repositorio': 'ReceitaFederal/calculadora-rtc-regime-regular',
            'tag': git(repo, 'describe', '--tags', '--exact-match'),
            'commit': git(repo, 'rev-parse', 'HEAD'),
            'ultimaMigracao': ultima['VRBD_VERSAO_BASE_DADO'],
            'dataUltimaMigracao': ultima['VRBD_DATA'][:10],
            'descricaoUltimaMigracao': ultima['VRBD_DESCRICAO'],
            'licenca': 'MIT — Copyright (c) 2026 Receita Federal do Brasil',
        },
        'aliquotasReferencia': referencia,
        'classificacoes': itens,
    }
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    with open(SAIDA, 'w', encoding='utf-8') as f:
        json.dump(saida, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'{len(itens)} classificações gravadas em {os.path.normpath(SAIDA)}')


if __name__ == '__main__':
    main()
