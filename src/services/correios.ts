import { QuoteRequest, QuoteResult, ServiceOption } from '../types';
import { CORREIOS_SERVICES, DEFAULT_DIMENSIONS } from '../constants';

const CORREIOS_API_URL = 'https://ws.correios.com.br/calculador/CalcPrecoPrazo.aspx';

function buildCorreiosUrl(params: Record<string, string>): string {
  const searchParams = new URLSearchParams(params);
  return `${CORREIOS_API_URL}?${searchParams.toString()}`;
}

function parseCorreiosResponse(xml: string): QuoteResult[] {
  const results: QuoteResult[] = [];

  const cServicoRegex = /<cServico>([\s\S]*?)<\/cServico>/g;
  let match;

  while ((match = cServicoRegex.exec(xml)) !== null) {
    const servicoXml = match[1];

    const getTag = (tag: string): string => {
      const regex = new RegExp(`<${tag}>([\\s\\S]*?)<\/${tag}>`);
      const m = servicoXml.match(regex);
      return m ? m[1].trim() : '';
    };

    const codigo = getTag('Codigo');
    const valor = getTag('Valor');
    const prazoEntrega = getTag('PrazoEntrega');
    const erro = getTag('Erro');
    const msgErro = getTag('MsgErro');

    const serviceOption = Object.values(CORREIOS_SERVICES).find(s => s.code === codigo);

    if (erro === '0' && valor && prazoEntrega) {
      results.push({
        service: serviceOption?.name || codigo,
        serviceCode: codigo,
        price: parseFloat(valor.replace(',', '.')),
        deliveryDays: parseInt(prazoEntrega, 10) || 0,
        error: undefined,
      });
    } else if (erro !== '0') {
      results.push({
        service: serviceOption?.name || codigo,
        serviceCode: codigo,
        price: 0,
        deliveryDays: 0,
        error: msgErro || 'Erro ao calcular frete',
      });
    }
  }

  return results;
}

export async function calculateShipping(request: QuoteRequest): Promise<QuoteResult[]> {
  const {
    originCEP,
    destinationCEP,
    weight,
    height,
    width,
    length,
    services = ['pac', 'sedex'],
  } = request;

  const cleanOrigin = originCEP.replace(/\D/g, '');
  const cleanDest = destinationCEP.replace(/\D/g, '');

  const params: Record<string, string> = {
    nCdEmpresa: '',
    sDsSenha: '',
    nCdServico: services.map((s: string) => CORREIOS_SERVICES[s as keyof typeof CORREIOS_SERVICES]?.code).filter(Boolean).join(','),
    sCepOrigem: cleanOrigin,
    sCepDestino: cleanDest,
    nVlPeso: weight.toString(),
    nCdFormato: '1',
    nVlComprimento: length.toString(),
    nVlAltura: height.toString(),
    nVlLargura: width.toString(),
    nVlDiametro: '0',
    sCdMaoPropria: 'N',
    nVlValorDeclarado: '0',
    sCdAvisoRecebimento: 'N',
    StrRetorno: 'xml',
    nIndicaCalculo: '3',
  };

  try {
    const url = buildCorreiosUrl(params);
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Erro HTTP: ${response.status}`);
    }
    
    const xml = await response.text();
    return parseCorreiosResponse(xml);
  } catch (error) {
    console.error('Erro ao calcular frete:', error);
    return services.map((service: string) => ({
      service: CORREIOS_SERVICES[service as keyof typeof CORREIOS_SERVICES]?.name || service,
      serviceCode: CORREIOS_SERVICES[service as keyof typeof CORREIOS_SERVICES]?.code || service,
      price: 0,
      deliveryDays: 0,
      error: 'Falha na conexão com os Correios. Verifique sua internet.',
    }));
  }
}

export function getAvailableServices(): ServiceOption[] {
  return Object.entries(CORREIOS_SERVICES).map(([key, value]) => ({
    value: key as keyof typeof CORREIOS_SERVICES,
    label: value.name,
    description: value.description,
  }));
}

export function getDefaultDimensions() {
  return { ...DEFAULT_DIMENSIONS };
}
