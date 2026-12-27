import { describe, it, expect } from 'vitest';
import { getStatusLabel, getStatusColor } from './tracking';

describe('tracking helpers', () => {
  it('getStatusLabel traduz cada status', () => {
    expect(getStatusLabel('pending')).toBe('Aguardando');
    expect(getStatusLabel('in_transit')).toBe('Em trânsito');
    expect(getStatusLabel('delivered')).toBe('Entregue');
    expect(getStatusLabel('exception')).toBe('Ocorrência');
  });

  it('getStatusLabel devolve o proprio valor para status desconhecido', () => {
    expect(getStatusLabel('desconhecido')).toBe('desconhecido');
  });

  it('getStatusColor retorna a cor de cada status', () => {
    expect(getStatusColor('pending')).toBe('#FF9800');
    expect(getStatusColor('in_transit')).toBe('#2196F3');
    expect(getStatusColor('delivered')).toBe('#4CAF50');
    expect(getStatusColor('exception')).toBe('#F44336');
    expect(getStatusColor('qualquer')).toBe('#9E9E9E');
  });
});
