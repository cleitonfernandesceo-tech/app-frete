import { describe, it, expect } from 'vitest';
import {
  formatCEP,
  cleanCEP,
  isValidCEP,
  getStateName,
  getStateCode,
  formatCurrency,
  addressToString,
  isAddressComplete,
} from './cep';

describe('cep utils', () => {
  it('formatCEP formata um CEP de 8 digitos', () => {
    expect(formatCEP('12345678')).toBe('12345-678');
    expect(formatCEP('30140-000')).toBe('30140-000');
  });

  it('cleanCEP remove a mascara', () => {
    expect(cleanCEP('30140-000')).toBe('30140000');
    expect(cleanCEP('12345-678')).toBe('12345678');
  });

  it('isValidCEP valida o formato do CEP', () => {
    expect(isValidCEP('30140-000')).toBe(true);
    expect(isValidCEP('30140000')).toBe(true);
    expect(isValidCEP('123')).toBe(false);
    expect(isValidCEP('')).toBe(false);
  });

  it('getStateName retorna o nome do estado', () => {
    expect(getStateName('MG')).toBe('Minas Gerais');
    expect(getStateName('SP')).toBe('São Paulo');
    expect(getStateName('ZZ')).toBe('ZZ');
  });

  it('getStateCode retorna o codigo do estado', () => {
    expect(getStateCode('Minas Gerais')).toBe('MG');
    expect(getStateCode('São Paulo')).toBe('SP');
    expect(getStateCode('inexistente')).toBe('');
  });

  it('formatCurrency formata em real brasileiro', () => {
    expect(formatCurrency(22.5)).toMatch(/R\$\s+22,50/);
    expect(formatCurrency(1000)).toMatch(/R\$\s+1.000,00/);
  });

  it('addressToString junta as partes do endereco', () => {
    const endereco = {
      cep: '30140-000',
      street: 'Rua X',
      number: '10',
      complement: '',
      neighborhood: 'Centro',
      city: 'Belo Horizonte',
      state: 'MG',
      country: 'Brasil',
    };
    expect(addressToString(endereco)).toContain('Belo Horizonte/MG');
    expect(addressToString(endereco)).toContain('30140-000');
  });

  it('isAddressComplete verifica os campos obrigatorios', () => {
    const completo = {
      cep: '30140-000', street: 'Rua X', number: '10', complement: '',
      neighborhood: 'Centro', city: 'Belo Horizonte', state: 'MG', country: 'Brasil',
    };
    expect(isAddressComplete(completo)).toBe(true);
    expect(isAddressComplete({ ...completo, cep: '' })).toBe(false);
    expect(isAddressComplete({ ...completo, number: '' })).toBe(false);
  });
});
