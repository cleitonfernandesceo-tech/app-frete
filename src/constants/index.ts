export const BRAZILIAN_STATES = [
  { code: 'AC', name: 'Acre' },
  { code: 'AL', name: 'Alagoas' },
  { code: 'AP', name: 'Amapá' },
  { code: 'AM', name: 'Amazonas' },
  { code: 'BA', name: 'Bahia' },
  { code: 'CE', name: 'Ceará' },
  { code: 'DF', name: 'Distrito Federal' },
  { code: 'ES', name: 'Espírito Santo' },
  { code: 'GO', name: 'Goiás' },
  { code: 'MA', name: 'Maranhão' },
  { code: 'MT', name: 'Mato Grosso' },
  { code: 'MS', name: 'Mato Grosso do Sul' },
  { code: 'MG', name: 'Minas Gerais' },
  { code: 'PA', name: 'Pará' },
  { code: 'PB', name: 'Paraíba' },
  { code: 'PR', name: 'Paraná' },
  { code: 'PE', name: 'Pernambuco' },
  { code: 'PI', name: 'Piauí' },
  { code: 'RJ', name: 'Rio de Janeiro' },
  { code: 'RN', name: 'Rio Grande do Norte' },
  { code: 'RS', name: 'Rio Grande do Sul' },
  { code: 'RO', name: 'Rondônia' },
  { code: 'RR', name: 'Roraima' },
  { code: 'SC', name: 'Santa Catarina' },
  { code: 'SP', name: 'São Paulo' },
  { code: 'SE', name: 'Sergipe' },
  { code: 'TO', name: 'Tocantins' },
] as const;

export const CORREIOS_SERVICES = {
  pac: { code: '04510', name: 'PAC', description: 'Entrega econômica' },
  sedex: { code: '04014', name: 'SEDEX', description: 'Entrega expressa' },
  sedex10: { code: '04016', name: 'SEDEX 10', description: 'Entrega até as 10h' },
  sedex12: { code: '04017', name: 'SEDEX 12', description: 'Entrega até as 12h' },
  sedex_hoje: { code: '04018', name: 'SEDEX Hoje', description: 'Entrega no mesmo dia' },
} as const;

export const SERVICE_OPTIONS = Object.entries(CORREIOS_SERVICES).map(([key, value]) => ({
  value: key as keyof typeof CORREIOS_SERVICES,
  label: value.name,
  description: value.description,
}));

export const DEFAULT_DIMENSIONS = {
  height: 10,
  width: 15,
  length: 20,
  weight: 1,
};

export const STORAGE_KEYS = {
  SETTINGS: '@frete_app_settings',
  HISTORY: '@frete_app_history',
  RECENT_ADDRESSES: '@frete_app_recent_addresses',
} as const;

export const CEP_REGEX = /^\d{5}-?\d{3}$/;

export const APP_NAME = 'Calculadora de Frete';
export const APP_VERSION = '1.0.0';
