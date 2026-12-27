import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { calculateShipping, getAvailableServices, getDefaultDimensions } from './correios';

const xmlSucesso = `<?xml version="1.0"?>
<Servicos>
  <cServico>
    <Codigo>04014</Codigo>
    <Valor>22,50</Valor>
    <PrazoEntrega>3</PrazoEntrega>
    <Erro>0</Erro>
    <MsgErro></MsgErro>
  </cServico>
  <cServico>
    <Codigo>04510</Codigo>
    <Valor>19,90</Valor>
    <PrazoEntrega>5</PrazoEntrega>
    <Erro>0</Erro>
    <MsgErro></MsgErro>
  </cServico>
</Servicos>`;

const xmlErro = `<Servicos>
  <cServico>
    <Codigo>99999</Codigo>
    <Valor></Valor>
    <PrazoEntrega></PrazoEntrega>
    <Erro>1</Erro>
    <MsgErro>Servico nao permitido</MsgErro>
  </cServico>
</Servicos>`;

const originalFetch = global.fetch;

beforeEach(() => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    text: async () => xmlSucesso,
  } as unknown as Response);
});

afterEach(() => {
  global.fetch = originalFetch;
});

describe('correios', () => {
  it('getAvailableServices retorna a lista de servicos', () => {
    const servicos = getAvailableServices();
    expect(servicos.length).toBeGreaterThan(0);
    const sedex = servicos.find((s) => s.value === 'sedex');
    expect(sedex?.label).toBe('SEDEX');
  });

  it('getDefaultDimensions retorna as dimensoes padrao', () => {
    expect(getDefaultDimensions()).toEqual({
      height: 10,
      width: 15,
      length: 20,
      weight: 1,
    });
  });

  it('calculateShipping parseia a resposta XML dos Correios', async () => {
    const resultado = await calculateShipping({
      originCEP: '30140-000',
      destinationCEP: '01001-000',
      weight: 1,
      height: 10,
      width: 15,
      length: 20,
      services: ['sedex', 'pac'],
    });

    expect(resultado.length).toBe(2);

    const sedex = resultado.find((r) => r.serviceCode === '04014');
    expect(sedex?.price).toBe(22.5);
    expect(sedex?.deliveryDays).toBe(3);
    expect(sedex?.error).toBeUndefined();

    const pac = resultado.find((r) => r.serviceCode === '04510');
    expect(pac?.price).toBe(19.9);
    expect(pac?.deliveryDays).toBe(5);
  });

  it('calculateShipping retorna erro quando o servico nao e permitido', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => xmlErro,
    } as unknown as Response);

    const resultado = await calculateShipping({
      originCEP: '30140-000',
      destinationCEP: '01001-000',
      weight: 1,
      height: 10,
      width: 15,
      length: 20,
      services: ['sedex'],
    });

    expect(resultado[0].error).toBeDefined();
    expect(resultado[0].error).toContain('Servico nao permitido');
  });

  it('calculateShipping trata falha de rede com erro de conexao', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('falha de rede'));

    const resultado = await calculateShipping({
      originCEP: '30140-000',
      destinationCEP: '01001-000',
      weight: 1,
      height: 10,
      width: 15,
      length: 20,
      services: ['sedex'],
    });

    expect(resultado[0].error).toContain('Falha na conexão');
  });
});
