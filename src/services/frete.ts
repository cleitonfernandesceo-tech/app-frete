// Serviço de cotação de frete da Renovar Tech.
// Regra de ouro: nunca inventa preço de frete. Preço só vem de fonte real.
// Se não houver fonte real disponível, retorna erro honesto (sem valores fictícios).

const VIACEP = (cep: string) => `https://viacep.com.br/ws/${cep}/json/`

// Calculadora pública dos Correios: PAC (04510) e Sedex (04014). Sem chave, sem token.
const CORREIOS = (cepOrigem: string, cepDestino: string, pesoKg: number) =>
  `https://ws.correios.com.br/calculador/CalcPrecoPrazo.aspx` +
  `?nCdServico=04510,04014&sCepOrigem=${cepOrigem}&sCepDestino=${cepDestino}` +
  `&nVlPeso=${pesoKg}&nCdFormato=1&nVlComprimento=20&nVlAltura=15&nVlLargura=15&nVlDiametro=15` +
  `&sCdMaoPropria=n&sValorDeclarado=0&sCdAvisoRecebimento=n`

const TEMPO_LIMITE_CORREIOS_MS = 8000

export interface CepInfo {
  cep: string
  logradouro: string
  complemento: string
  bairro: string
  localidade: string
  uf: string
  erro?: boolean
}

export interface FreteOpcao {
  id: string
  nome: string
  prazo: string
  preco: number
  fonte: string
}

export interface CotacaoFrete {
  ok: boolean
  cepOrigem: string
  cepDestino: string
  opcoes: FreteOpcao[]
  fonte: string
  erro?: string
}

function limparCep(cep: string): string {
  return cep.replace(/\D/g, '')
}

async function buscarJson<T>(url: string): Promise<T> {
  const resp = await fetch(url)
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
  return (await resp.json()) as T
}

export async function consultarCep(cep: string): Promise<CepInfo> {
  const limpo = limparCep(cep)
  if (limpo.length !== 8) throw new Error('CEP inválido')
  const data = await buscarJson<CepInfo>(VIACEP(limpo))
  if (data.erro) throw new Error('CEP não encontrado')
  return data
}

function servicoCorreios(codigo: string): { id: string; nome: string } | null {
  if (codigo === '04510') return { id: 'pac', nome: 'PAC' }
  if (codigo === '04014') return { id: 'sedex', nome: 'Sedex' }
  return null
}

function parseCorreios(xml: string): FreteOpcao[] {
  const opcoes: FreteOpcao[] = []
  const blocos = xml.split('<cServico>')
  for (const bloco of blocos) {
    const codigo = bloco.match(/<Codigo>(.*?)<\/Codigo>/)?.[1]?.trim()
    const servico = codigo ? servicoCorreios(codigo) : null
    if (!servico) continue
    const valor = bloco.match(/<Valor>(.*?)<\/Valor>/)?.[1]?.trim()
    const prazo = bloco.match(/<PrazoEntrega>(.*?)<\/PrazoEntrega>/)?.[1]?.trim()
    const preco = valor ? Number(valor.replace(',', '.')) : NaN
    if (Number.isFinite(preco)) {
      opcoes.push({
        id: servico.id,
        nome: servico.nome,
        prazo: prazo ? `${prazo} dia${prazo !== '1' ? 's' : ''} útil${prazo !== '1' ? 's' : ''}` : 'prazo não informado',
        preco,
        fonte: 'correios'
      })
    }
  }
  return opcoes
}

async function cotarCorreios(cepOrigem: string, cepDestino: string, pesoKg: number): Promise<FreteOpcao[] | null> {
  const controle = new AbortController()
  const temporizador = setTimeout(() => controle.abort(), TEMPO_LIMITE_CORREIOS_MS)
  try {
    const texto = await fetch(CORREIOS(cepOrigem, cepDestino, pesoKg), {
      signal: controle.signal
    }).then(r => r.text())
    return parseCorreios(texto)
  } catch {
    return null
  } finally {
    clearTimeout(temporizador)
  }
}

export async function cotarFrete(cepOrigem: string, cepDestino: string, pesoKg = 2): Promise<CotacaoFrete> {
  const origem = limparCep(cepOrigem)
  const destino = limparCep(cepDestino)

  if (origem.length !== 8 || destino.length !== 8) {
    return { ok: false, cepOrigem: origem, cepDestino: destino, opcoes: [], fonte: 'nenhuma', erro: 'cep_invalido' }
  }

  // Fonte real de preço: Correios
  const opcoes = await cotarCorreios(origem, destino, pesoKg)
  if (opcoes && opcoes.length > 0) {
    return { ok: true, cepOrigem: origem, cepDestino: destino, opcoes, fonte: 'correios' }
  }

  // Sem fonte real disponível: não inventa preço
  return {
    ok: false,
    cepOrigem: origem,
    cepDestino: destino,
    opcoes: [],
    fonte: 'nenhuma',
    erro: 'sem_fonte_de_preco_real'
  }
}
