export interface CotacaoFrete {
  id: string
  nome: string
  icone: string
  prazo: string
  preco: number
}

export async function calcularFreteApp(cepOrigem: string, cepDestino: string): Promise<CotacaoFrete[]> {
  const origemLimpo = cepOrigem.replace(/\D/g, '')
  const destinoLimpo = cepDestino.replace(/\D/g, '')

  // Simulação inteligente baseada na distância dos prefixos dos CEPs (região)
  const regiaoOrigem = parseInt(origemLimpo.slice(0, 1), 10) || 0
  const regiaoDestino = parseInt(destinoLimpo.slice(0, 1), 10) || 0
  const diferencaRegioes = Math.abs(regiaoOrigem - regiaoDestino)

  // Fator base de cálculo para Belo Horizonte / MG (3) e outras regiões
  const baseCorreios = 22.50 + (diferencaRegioes * 4.20)
  const baseJadlog = 19.90 + (diferencaRegioes * 3.80)
  const baseSequoia = 24.00 + (diferencaRegioes * 4.50)

  // Pequeno atraso simulado de rede (1.2s)
  await new Promise(resolve => setTimeout(resolve, 1200))

  return [
    {
      id: 'correios',
      nome: 'Correios (SEDEX)',
      icone: '📦',
      prazo: diferencaRegioes === 0 ? '1-2 dias úteis' : '3-5 dias úteis',
      preco: Number(baseCorreios.toFixed(2))
    },
    {
      id: 'jadlog',
      nome: 'Jadlog (Package)',
      icone: '🚚',
      prazo: diferencaRegioes === 0 ? '2-3 dias úteis' : '4-7 dias úteis',
      preco: Number(baseJadlog.toFixed(2))
    },
    {
      id: 'sequoia',
      nome: 'Sequoia Express',
      icone: '⚡',
      prazo: diferencaRegioes === 0 ? '1 dia útil' : '2-4 dias úteis',
      preco: Number(baseSequoia.toFixed(2))
    }
  ]
}
