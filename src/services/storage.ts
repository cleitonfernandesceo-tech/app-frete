import { SavedQuote, TrackingInfo, AppSettings, Address } from '../types';
import { STORAGE_KEYS } from '../constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TRACKING_HISTORY_KEY = '@frete_app_tracking_history';

// ===== Settings =====
export async function getSettings(): Promise<AppSettings> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (data) return JSON.parse(data);
  } catch {}
  return {
    defaultService: 'sedex',
    saveHistory: true,
    theme: 'system',
  };
}

export async function saveSettings(settings: Partial<AppSettings>): Promise<void> {
  const current = await getSettings();
  await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({ ...current, ...settings }));
}

// ===== Quote History =====
export async function getQuoteHistory(): Promise<SavedQuote[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.HISTORY);
    if (data) return JSON.parse(data);
  } catch {}
  return [];
}

export async function saveQuote(quote: SavedQuote): Promise<void> {
  const history = await getQuoteHistory();
  const updated = [quote, ...history].slice(0, 50); // Keep last 50
  await AsyncStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
}

export async function deleteQuote(id: string): Promise<void> {
  const history = await getQuoteHistory();
  await AsyncStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history.filter(q => q.id !== id)));
}

export async function clearQuoteHistory(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEYS.HISTORY);
}

// ===== Tracking History =====
export async function getTrackingHistory(): Promise<TrackingInfo[]> {
  try {
    const data = await AsyncStorage.getItem(TRACKING_HISTORY_KEY);
    if (data) return JSON.parse(data);
  } catch {}
  return [];
}

export async function saveTracking(info: TrackingInfo): Promise<void> {
  const history = await getTrackingHistory();
  const existingIndex = history.findIndex(t => t.code === info.code);
  if (existingIndex >= 0) {
    history[existingIndex] = info;
  } else {
    history.unshift(info);
  }
  await AsyncStorage.setItem(TRACKING_HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
}

export async function deleteTracking(code: string): Promise<void> {
  const history = await getTrackingHistory();
  await AsyncStorage.setItem(TRACKING_HISTORY_KEY, JSON.stringify(history.filter(t => t.code !== code)));
}

export async function clearTrackingHistory(): Promise<void> {
  await AsyncStorage.removeItem(TRACKING_HISTORY_KEY);
}

// ===== Recent Addresses =====
export async function getRecentAddresses(): Promise<Address[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.RECENT_ADDRESSES);
    if (data) return JSON.parse(data);
  } catch {}
  return [];
}

export async function saveRecentAddress(address: Address): Promise<void> {
  const recent = await getRecentAddresses();
  const filtered = recent.filter(a => a.cep !== address.cep);
  const updated = [address, ...filtered].slice(0, 10);
  await AsyncStorage.setItem(STORAGE_KEYS.RECENT_ADDRESSES, JSON.stringify(updated));
}
