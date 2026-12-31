/** De onde sai cada regra da conta em needs.ts. A tela do resumo mostra esta lista. */
export const NEEDS_SOURCES = [
  { what: 'Gasto em repouso', name: 'fórmula de Mifflin-St Jeor', url: 'https://pubmed.ncbi.nlm.nih.gov/2305711/' },
  { what: 'Rotina do dia', name: 'FAO, OMS e UNU', url: 'https://www.fao.org/4/y5686e/y5686e07.htm' },
  { what: 'Gasto do treino', name: 'Compendium of Physical Activities 2024', url: 'https://pacompendium.com/' },
  { what: 'Proteína', name: 'Sociedade Internacional de Nutrição Esportiva', url: 'https://pubmed.ncbi.nlm.nih.gov/28642676/' },
  { what: 'Gorduras, carboidratos e fibras', name: 'National Academies', url: 'https://nap.nationalacademies.org/catalog/10490' },
  { what: 'Água', name: 'protocolo de nutrição do Hospital das Clínicas da UFG', url: 'https://www.gov.br/hubrasil/pt-br/hospitais-universitarios/regiao-centro-oeste/hc-ufg/comunicacao/noticias/unidade-de-nutricao-clinica-do-hc-lanca-protocolo-de-atendimento-nutricional/NutricaoProtocolo_Adulto.pdf' },
  { what: 'Sono', name: 'National Sleep Foundation', url: 'https://pubmed.ncbi.nlm.nih.gov/29073412/' },
] as const;
