import { Address } from '../types';
import { CEP_REGEX, BRAZILIAN_STATES } from '../constants';

export function formatCEP(cep: string): string {
  const cleaned = cep.replace(/\D/g, '');
  if (cleaned.length === 8) {
    return `${cleaned.slice(0, 5)}-${cleaned.slice(5)}`;
  }
  return cep;
}

export function cleanCEP(cep: string): string {
  return cep.replace(/\D/g, '');
}

export function isValidCEP(cep: string): boolean {
  const cleaned = cleanCEP(cep);
  return CEP_REGEX.test(cleaned);
}

export function getStateName(code: string): string {
  const state = BRAZILIAN_STATES.find(s => s.code === code.toUpperCase());
  return state?.name || code;
}

export function getStateCode(name: string): string {
  const state = BRAZILIAN_STATES.find(s => 
    s.name.toLowerCase() === name.toLowerCase()
  );
  return state?.code || '';
}

export async function fetchAddressByCEP(cep: string): Promise<Address | null> {
  const cleaned = cleanCEP(cep);
  if (!isValidCEP(cleaned)) return null;

  try {
    const response = await fetch(`https://viacep.com.br/ws/${cleaned}/json/`);
    if (!response.ok) return null;
    
    const data = await response.json();
    if (data.erro) return null;

    return {
      cep: formatCEP(data.cep),
      street: data.logradouro || '',
      number: '',
      complement: data.complemento || '',
      neighborhood: data.bairro || '',
      city: data.localidade || '',
      state: data.uf || '',
      country: 'Brasil',
    };
  } catch {
    return null;
  }
}

export function addressToString(address: Address): string {
  const parts = [
    address.street,
    address.number,
    address.neighborhood,
    `${address.city}/${address.state}`,
    address.cep,
  ].filter(Boolean);
  return parts.join(', ');
}

export function isAddressComplete(address: Address): boolean {
  return !!(
    address.cep &&
    address.street &&
    address.number &&
    address.neighborhood &&
    address.city &&
    address.state
  );
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}
