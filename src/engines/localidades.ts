/**
 * UFs e municípios oferecidos nas telas. Os códigos IBGE foram conferidos
 * na tabela MUNICIPIO da base oficial (ReceitaFederal/calculadora-rtc-regime-regular, tag 1.7.3).
 */

export interface UfOption {
  sigla: string;
  nome: string;
  capital: string;
  codigoIbgeCapital: string;
  municipios: Array<{ nome: string; ibge: string }>;
}

export const UF_LIST: UfOption[] = [
  {
    sigla: 'SP',
    nome: 'São Paulo',
    capital: 'São Paulo',
    codigoIbgeCapital: '3550308',
    municipios: [
      { nome: 'São Paulo', ibge: '3550308' },
      { nome: 'Campinas', ibge: '3509502' },
      { nome: 'Santos', ibge: '3548500' },
    ],
  },
  {
    sigla: 'RJ',
    nome: 'Rio de Janeiro',
    capital: 'Rio de Janeiro',
    codigoIbgeCapital: '3304557',
    municipios: [
      { nome: 'Rio de Janeiro', ibge: '3304557' },
      { nome: 'Niterói', ibge: '3303302' },
    ],
  },
  {
    sigla: 'MG',
    nome: 'Minas Gerais',
    capital: 'Belo Horizonte',
    codigoIbgeCapital: '3106200',
    municipios: [
      { nome: 'Belo Horizonte', ibge: '3106200' },
      { nome: 'Uberlândia', ibge: '3170206' },
    ],
  },
  {
    sigla: 'DF',
    nome: 'Distrito Federal',
    capital: 'Brasília',
    codigoIbgeCapital: '5300108',
    municipios: [{ nome: 'Brasília', ibge: '5300108' }],
  },
  {
    sigla: 'PR',
    nome: 'Paraná',
    capital: 'Curitiba',
    codigoIbgeCapital: '4106902',
    municipios: [
      { nome: 'Curitiba', ibge: '4106902' },
      { nome: 'Londrina', ibge: '4113700' },
    ],
  },
  {
    sigla: 'RS',
    nome: 'Rio Grande do Sul',
    capital: 'Porto Alegre',
    codigoIbgeCapital: '4314902',
    municipios: [
      { nome: 'Porto Alegre', ibge: '4314902' },
      { nome: 'Caxias do Sul', ibge: '4305108' },
    ],
  },
  {
    sigla: 'SC',
    nome: 'Santa Catarina',
    capital: 'Florianópolis',
    codigoIbgeCapital: '4205407',
    municipios: [
      { nome: 'Florianópolis', ibge: '4205407' },
      { nome: 'Joinville', ibge: '4209102' },
    ],
  },
  {
    sigla: 'BA',
    nome: 'Bahia',
    capital: 'Salvador',
    codigoIbgeCapital: '2927408',
    municipios: [{ nome: 'Salvador', ibge: '2927408' }],
  },
  {
    sigla: 'PE',
    nome: 'Pernambuco',
    capital: 'Recife',
    codigoIbgeCapital: '2611606',
    municipios: [{ nome: 'Recife', ibge: '2611606' }],
  },
  {
    sigla: 'CE',
    nome: 'Ceará',
    capital: 'Fortaleza',
    codigoIbgeCapital: '2304400',
    municipios: [{ nome: 'Fortaleza', ibge: '2304400' }],
  },
  {
    sigla: 'GO',
    nome: 'Goiás',
    capital: 'Goiânia',
    codigoIbgeCapital: '5208707',
    municipios: [{ nome: 'Goiânia', ibge: '5208707' }],
  },
  {
    sigla: 'AM',
    nome: 'Amazonas',
    capital: 'Manaus',
    codigoIbgeCapital: '1302603',
    municipios: [{ nome: 'Manaus', ibge: '1302603' }],
  },
];
