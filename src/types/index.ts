export interface Address {
  cep: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  country: string;
}

export interface PackageDimensions {
  height: number; // cm
  width: number;  // cm
  length: number; // cm
  weight: number; // kg
}

export interface QuoteRequest {
  originCEP: string;
  destinationCEP: string;
  weight: number;
  height: number;
  width: number;
  length: number;
  services?: ('pac' | 'sedex' | 'sedex10' | 'sedex12' | 'sedex_hoje')[];
}

export interface QuoteResult {
  service: string;
  serviceCode: string;
  price: number;
  deliveryDays: number;
  error?: string;
}

export interface ServiceOption {
  value: keyof typeof import('../constants').CORREIOS_SERVICES;
  label: string;
  description: string;
}

export interface FreightCalculation {
  quotes: QuoteResult[];
  cheapest: QuoteResult | null;
  fastest: QuoteResult | null;
  calculatedAt: Date;
}

export interface SavedQuote {
  id: string;
  request: QuoteRequest;
  result: FreightCalculation;
  createdAt: Date;
  label?: string;
}

export interface AppSettings {
  defaultService: 'pac' | 'sedex' | 'sedex10' | 'sedex12' | 'sedex_hoje';
  saveHistory: boolean;
  theme: 'light' | 'dark' | 'system';
}

export interface TrackingEvent {
  date: string;
  time: string;
  location: string;
  description: string;
  status: 'pending' | 'in_transit' | 'delivered' | 'exception';
}

export interface TrackingInfo {
  code: string;
  service: string;
  status: 'pending' | 'in_transit' | 'delivered' | 'exception';
  events: TrackingEvent[];
  estimatedDelivery?: string;
  recipient?: string;
}

export type ScreenName =
  | 'Home'
  | 'Quote'
  | 'History'
  | 'Settings'
  | 'QuoteResult'
  | 'AddressSearch'
  | 'Tracking';
