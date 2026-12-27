import { TrackingInfo } from '../types';

const MOCK_TRACKING_DATA: Record<string, TrackingInfo> = {
  'PB123456789BR': {
    code: 'PB123456789BR',
    service: 'SEDEX',
    status: 'in_transit',
    estimatedDelivery: '2026-12-10',
    recipient: 'João Silva',
    events: [
      {
        date: '2026-12-07',
        time: '14:30',
        location: 'Belo Horizonte/MG',
        description: 'Objeto postado',
        status: 'pending',
      },
      {
        date: '2026-12-07',
        time: '18:45',
        location: 'Belo Horizonte/MG',
        description: 'Objeto recebido na unidade de tratamento',
        status: 'in_transit',
      },
      {
        date: '2026-12-08',
        time: '06:20',
        location: 'São Paulo/SP',
        description: 'Objeto em trânsito para a unidade de destino',
        status: 'in_transit',
      },
      {
        date: '2026-12-08',
        time: '14:10',
        location: 'São Paulo/SP',
        description: 'Objeto recebido na unidade de distribuição',
        status: 'in_transit',
      },
    ],
  },
  'PX987654321BR': {
    code: 'PX987654321BR',
    service: 'PAC',
    status: 'delivered',
    estimatedDelivery: '2026-12-05',
    recipient: 'Maria Santos',
    events: [
      {
        date: '2026-11-28',
        time: '10:15',
        location: 'Rio de Janeiro/RJ',
        description: 'Objeto postado',
        status: 'pending',
      },
      {
        date: '2026-11-29',
        time: '08:30',
        location: 'Rio de Janeiro/RJ',
        description: 'Objeto em trânsito',
        status: 'in_transit',
      },
      {
        date: '2026-12-02',
        time: '14:20',
        location: 'Belo Horizonte/MG',
        description: 'Objeto saiu para entrega',
        status: 'in_transit',
      },
      {
        date: '2026-12-02',
        time: '16:45',
        location: 'Belo Horizonte/MG',
        description: 'Objeto entregue ao destinatário',
        status: 'delivered',
      },
    ],
  },
  'SO111222333BR': {
    code: 'SO111222333BR',
    service: 'SEDEX 10',
    status: 'exception',
    estimatedDelivery: '2026-12-08',
    recipient: 'Carlos Oliveira',
    events: [
      {
        date: '2026-12-05',
        time: '09:00',
        location: 'Curitiba/PR',
        description: 'Objeto postado',
        status: 'pending',
      },
      {
        date: '2026-12-06',
        time: '11:30',
        location: 'Curitiba/PR',
        description: 'Objeto em trânsito',
        status: 'in_transit',
      },
      {
        date: '2026-12-07',
        time: '08:00',
        location: 'São Paulo/SP',
        description: 'Tentativa de entrega não realizada - destinatário ausente',
        status: 'exception',
      },
      {
        date: '2026-12-07',
        time: '14:00',
        location: 'São Paulo/SP',
        description: 'Objeto aguardando retirada na agência',
        status: 'exception',
      },
    ],
  },
};

export async function trackPackage(code: string): Promise<TrackingInfo | null> {
  const cleanCode = code.trim().toUpperCase();

  await new Promise(resolve => setTimeout(resolve, 500));

  return MOCK_TRACKING_DATA[cleanCode] || null;
}

export function generateMockTrackingCode(service: 'pac' | 'sedex' | 'sedex10' | 'sedex12' | 'sedex_hoje'): string {
  const prefixes: Record<string, string> = {
    pac: 'PX',
    sedex: 'PB',
    sedex10: 'SO',
    sedex12: 'SQ',
    sedex_hoje: 'SD',
  };

  const prefix = prefixes[service] || 'PB';
  const numbers = Math.random().toString().slice(2, 11);
  const suffix = 'BR';

  return `${prefix}${numbers}${suffix}`;
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Aguardando';
    case 'in_transit':
      return 'Em trânsito';
    case 'delivered':
      return 'Entregue';
    case 'exception':
      return 'Ocorrência';
    default:
      return status;
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'pending':
      return '#FF9800';
    case 'in_transit':
      return '#2196F3';
    case 'delivered':
      return '#4CAF50';
    case 'exception':
      return '#F44336';
    default:
      return '#9E9E9E';
  }
}