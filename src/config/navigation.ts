
export const menusOperacionais = [
  {
    tipo: 'grupo',
    titulo: 'Controle de Ganhos',
    paginas: [
      'Controle de Ganhos Gerais',
      'Controle de Ganhos Mensais',
    ],
  },
  {
    tipo: 'pagina',
    titulo: 'Controle de Saldo Importações',
    pagina: 'Controle de Saldo Importações',
  },
  {
    tipo: 'grupo',
    titulo: 'Comprovação',
    paginas: [
      'Comprovação de Importações',
      'Comprovação de Exportações',
    ],
  },
] as const

export const menusIsencao = [
  {
    tipo: 'grupo',
    titulo: 'Ganhos',
    paginas: [
      'Ganhos Gerais',
      'Ganhos Mensais',
    ],
  },
  {
    tipo: 'pagina',
    titulo: 'Saldo Importações',
    pagina: 'Saldo Importações',
  },
 {
    tipo: 'pagina',
    titulo: 'Provisionamento de Importação',
    pagina: 'Provisionamento de Importação',
  },
] as const

export const paginasOperacionais: string[] = menusOperacionais.flatMap(
  (item) => item.tipo === 'grupo' ? [...item.paginas] : [item.pagina],
)

export const paginasIsencao: string[] = menusIsencao.flatMap(
  (item) => item.tipo === 'grupo' ? [...item.paginas] : [item.pagina],
)

export const outrasPaginas: string[] = [
  'Controle de Aditivos',
  'Controle de Índice Cambial',
  'Controle de Vencimentos',
]

export const todasPaginas: string[] = [
  'Home',
  ...paginasOperacionais,
  ...paginasIsencao,
  ...outrasPaginas,
]
