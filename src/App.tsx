import { useState } from 'react'
import './App.css'

interface CEPData {
  cep: string
  logradouro: string
  bairro: string
  localidade: string
  uf: string
  erro?: boolean
}

interface Carrier {
  id: string
  nome: string
  icone: string
  prazo: string
  preco: number
  selected: boolean
}

interface TrackingEvent {
  data: string
  hora: string
  status: string
  local: string
}

function App() {
  const [cepOrigem, setCepOrigem] = useState('')
  const [cepDestino, setCepDestino] = useState('')
  const [cepOrigemValido, setCepOrigemValido] = useState<CEPData | null>(null)
  const [cepDestinoValido, setCepDestinoValido] = useState<CEPData | null>(null)
  const [carriers, setCarriers] = useState<Carrier[]>([
    { id: 'correios', nome: 'Correios', icone: '📮', prazo: '3-5 dias úteis', preco: 0, selected: false },
    { id: 'jadlog', nome: 'Jadlog', icone: '📦', prazo: '2-4 dias úteis', preco: 0, selected: false },
    { id: 'sequoia', nome: 'Sequoia', icone: '🚚', prazo: '1-3 dias úteis', preco: 0, selected: false },
  ])
  const [calculando, setCalculando] = useState(false)
  const [erro, setErro] = useState('')
  const [mostrarRastreio, setMostrarRastreio] = useState(false)
  const [codigoRastreio, setCodigoRastreio] = useState('')
  const [eventosRastreio, setEventosRastreio] = useState<TrackingEvent[]>([])
  const [rastreando, setRastreando] = useState(false)
  const [erroRastreio, setErroRastreio] = useState('')

  const limparCEP = (cep: string) => cep.replace(/\D/g, '')

  const buscarCEP = async (cep: string, tipo: 'origem' | 'destino') => {
    const cepLimpo = limparCEP(cep)
    if (cepLimpo.length !== 8) return

    try {
      const resp = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`)
      const data: CEPData = await resp.json()
      if (data.erro) {
        setErro(`CEP ${tipo === 'origem' ? 'de origem' : 'de destino'} não encontrado`)
        if (tipo === 'origem') setCepOrigemValido(null)
        else setCepDestinoValido(null)
      } else {
        setErro('')
        if (tipo === 'origem') setCepOrigemValido(data)
        else setCepDestinoValido(data)
      }
    } catch {
      setErro('Erro ao buscar CEP. Tente novamente.')
    }
  }

  const handleCepChange = (e: React.ChangeEvent<HTMLInputElement>, tipo: 'origem' | 'destino') => {
    const valor = e.target.value
    if (tipo === 'origem') setCepOrigem(valor)
    else setCepDestino(valor)

    if (limparCEP(valor).length === 8) {
      buscarCEP(valor, tipo)
    } else {
      if (tipo === 'origem') setCepOrigemValido(null)
      else setCepDestinoValido(null)
    }
  }

  const formatarCEP = (cep: string) => {
    const limpo = limparCEP(cep)
    if (limpo.length > 5) return `${limpo.slice(0, 5)}-${limpo.slice(5)}`
    return limpo
  }

  const calcularFrete = async () => {
    if (!cepOrigemValido || !cepDestinoValido) {
      setErro('Preencha ambos os CEPs corretamente')
      return
    }
    if (cepOrigemValido.uf === cepDestinoValido.uf) {
      setErro('CEP de origem e destino não podem ser do mesmo estado (simulação)')
      return
    }

    setCalculando(true)
    setErro('')

    await new Promise(r => setTimeout(r, 1500))

    const basePreco = Math.floor(Math.random() * 30) + 15
    const novosCarriers = carriers.map(c => ({
      ...c,
      preco: basePreco + Math.floor(Math.random() * 20),
      selected: false
    }))

    setCarriers(novosCarriers)
    setCalculando(false)
  }

  const selecionarCarrier = (id: string) => {
    setCarriers(carriers.map(c => ({ ...c, selected: c.id === id })))
  }

  const podeCalcular = cepOrigemValido && cepDestinoValido && !calculando

  const buscarRastreio = async () => {
    const codigo = codigoRastreio.trim().toUpperCase()
    if (!codigo) {
      setErroRastreio('Digite um código de rastreio')
      return
    }
    if (codigo.length < 10) {
      setErroRastreio('Código de rastreio inválido (mínimo 10 caracteres)')
      return
    }

    setRastreando(true)
    setErroRastreio('')
    setEventosRastreio([])

    await new Promise(r => setTimeout(r, 1000))

    // Mock tracking events - em produção seria integração com APIs das transportadoras
    const eventosMock: TrackingEvent[] = [
      { data: '2026-12-13', hora: '08:30', status: 'Objeto postado', local: cepOrigemValido?.localidade || 'Origem' },
      { data: '2026-12-13', hora: '14:15', status: 'Chegou à unidade de triagem', local: 'Centro de Distribuição' },
      { data: '2026-12-13', hora: '18:45', status: 'Saiu para entrega', local: cepDestinoValido?.localidade || 'Destino' },
      { data: '2026-12-13', hora: '19:20', status: 'Entregue ao destinatário', local: cepDestinoValido?.bairro || 'Bairro de destino' },
    ]

    setEventosRastreio(eventosMock)
    setRastreando(false)
  }

  const alternarRastreio = () => {
    setMostrarRastreio(!mostrarRastreio)
    if (!mostrarRastreio) {
      setCodigoRastreio('')
      setEventosRastreio([])
      setErroRastreio('')
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-logo">
          <span className="logo-icon">🔧</span>
          <span className="logo-text">Renovar Tech</span>
        </div>
        <p className="header-subtitle">Calculadora de Frete</p>
      </header>

      <main className="main">
        <section className="cep-section">
          <div className="cep-row">
            <div className="cep-input-group">
              <label htmlFor="cep-origem">CEP de Origem</label>
              <div className="cep-input-wrapper">
                <input
                  id="cep-origem"
                  type="text"
                  placeholder="00000-000"
                  value={formatarCEP(cepOrigem)}
                  onChange={e => handleCepChange(e, 'origem')}
                  maxLength={9}
                  className={cepOrigemValido ? 'valido' : cepOrigem.length >= 9 ? 'invalido' : ''}
                />
                {cepOrigemValido && <span className="cep-status ok">✓</span>}
                {cepOrigem.length >= 9 && !cepOrigemValido && <span className="cep-status erro">✗</span>}
              </div>
              {cepOrigemValido && (
                <p className="cep-info">{cepOrigemValido.localidade}/{cepOrigemValido.uf} - {cepOrigemValido.bairro}</p>
              )}
            </div>

            <div className="cep-swap" title="Inverter CEPs">
              ↕
            </div>

            <div className="cep-input-group">
              <label htmlFor="cep-destino">CEP de Destino</label>
              <div className="cep-input-wrapper">
                <input
                  id="cep-destino"
                  type="text"
                  placeholder="00000-000"
                  value={formatarCEP(cepDestino)}
                  onChange={e => handleCepChange(e, 'destino')}
                  maxLength={9}
                  className={cepDestinoValido ? 'valido' : cepDestino.length >= 9 ? 'invalido' : ''}
                />
                {cepDestinoValido && <span className="cep-status ok">✓</span>}
                {cepDestino.length >= 9 && !cepDestinoValido && <span className="cep-status erro">✗</span>}
              </div>
              {cepDestinoValido && (
                <p className="cep-info">{cepDestinoValido.localidade}/{cepDestinoValido.uf} - {cepDestinoValido.bairro}</p>
              )}
            </div>
          </div>

          {erro && <p className="erro-global">{erro}</p>}

          <button
            className="btn-calcular"
            onClick={calcularFrete}
            disabled={!podeCalcular}
          >
            {calculando ? 'Calculando...' : 'Calcular Frete'}
          </button>
        </section>

        {carriers.some(c => c.preco > 0) && (
          <section className="resultados-section">
            <h2>Opções de Entrega</h2>
            <div className="carriers-grid">
              {carriers.filter(c => c.preco > 0).map(carrier => (
                <article
                  key={carrier.id}
                  className={`carrier-card ${carrier.selected ? 'selected' : ''}`}
                  onClick={() => selecionarCarrier(carrier.id)}
                >
                  <div className="carrier-header">
                    <span className="carrier-icone">{carrier.icone}</span>
                    <h3>{carrier.nome}</h3>
                  </div>
                  <div className="carrier-prazo">{carrier.prazo}</div>
                  <div className="carrier-preco">R$ {carrier.preco.toFixed(2).replace('.', ',')}</div>
                  {carrier.selected && <div className="carrier-check">✓ Selecionado</div>}
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="rastreio-toggle">
          <button className="btn-rastreio" onClick={alternarRastreio}>
            {mostrarRastreio ? '📦 Ocultar Rastreio' : '📦 Rastrear Encomenda'}
          </button>
        </section>

        {mostrarRastreio && (
          <section className="rastreio-section">
            <h2>Rastreamento de Encomenda</h2>
            <div className="rastreio-input-group">
              <label htmlFor="codigo-rastreio">Código de Rastreio</label>
              <div className="rastreio-input-wrapper">
                <input
                  id="codigo-rastreio"
                  type="text"
                  placeholder="Ex: BR123456789BR"
                  value={codigoRastreio}
                  onChange={e => setCodigoRastreio(e.target.value)}
                  maxLength={30}
                />
                <button
                  className="btn-rastrear"
                  onClick={buscarRastreio}
                  disabled={rastreando || !codigoRastreio.trim()}
                >
                  {rastreando ? 'Buscando...' : 'Rastrear'}
                </button>
              </div>
            </div>

            {erroRastreio && <p className="erro-rastreio">{erroRastreio}</p>}

            {eventosRastreio.length > 0 && (
              <div className="rastreio-timeline">
                {eventosRastreio.map((evento, index) => (
                  <article key={index} className={`rastreio-event ${index === eventosRastreio.length - 1 ? 'ultimo' : ''}`}>
                    <div className="rastreio-event-marker">
                      {index === eventosRastreio.length - 1 ? '✓' : '●'}
                    </div>
                    <div className="rastreio-event-content">
                      <div className="rastreio-event-status">{evento.status}</div>
                      <div className="rastreio-event-local">{evento.local}</div>
                      <div className="rastreio-event-datetime">{evento.data} às {evento.hora}</div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <footer className="footer">
          <p>Renovar Tech — Assistência técnica premium de áudio desde 2016</p>
          <p>Quase 10 mil clientes atendidos</p>
        </footer>
      </main>
    </div>
  )
}

export default App
