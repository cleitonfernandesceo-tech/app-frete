import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { AppSettings } from '../types';
import { getSettings, saveSettings, clearQuoteHistory, clearTrackingHistory, getQuoteHistory, getTrackingHistory } from '../services/storage';
import { registerForPushNotifications } from '../services/notifications';
import { CORREIOS_SERVICES } from '../constants';

export const SettingsScreen: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>({
    defaultService: 'sedex',
    saveHistory: true,
    theme: 'system',
  });
  const [loading, setLoading] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [quotesCount, setQuotesCount] = useState(0);
  const [trackingCount, setTrackingCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    const loadInitialData = async () => {
      try {
        const [savedSettings, quotes, tracking] = await Promise.all([
          getSettings(),
          getQuoteHistory(),
          getTrackingHistory(),
        ]);
        if (mounted) {
          setSettings(savedSettings);
          setQuotesCount(quotes.length);
          setTrackingCount(tracking.length);
        }
      } catch (error) {
        console.error('Erro ao carregar configurações:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    loadInitialData();
    return () => { mounted = false; };
  }, []);

  const handleSaveSettings = async (newSettings: Partial<AppSettings>) => {
    try {
      await saveSettings(newSettings);
      setSettings(prev => ({ ...prev, ...newSettings }));
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      Alert.alert('Erro', 'Não foi possível salvar as configurações');
    }
  };

  const handleToggleSaveHistory = () => {
    const newValue = !settings.saveHistory;
    handleSaveSettings({ saveHistory: newValue });
    if (!newValue) {
      Alert.alert(
        'Histórico desativado',
        'As cotações e rastreamentos não serão mais salvos automaticamente. O histórico existente será mantido.'
      );
    }
  };

  const handleTogglePush = async () => {
    const token = await registerForPushNotifications();
    if (token) {
      setPushEnabled(true);
      Alert.alert('Sucesso', 'Notificações push ativadas! Você receberá atualizações de rastreamento.');
    } else {
      setPushEnabled(false);
      Alert.alert(
        'Permissão necessária',
        'Para receber notificações, permita notificações nas configurações do dispositivo.'
      );
    }
  };

  const handleClearQuotes = () => {
    if (quotesCount === 0) return;
    Alert.alert(
      'Limpar histórico de cotações',
      `Isso removerá ${quotesCount} cotação(ões) salva(s). Esta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar',
          style: 'destructive',
          onPress: async () => {
            await clearQuoteHistory();
            setQuotesCount(0);
          },
        },
      ]
    );
  };

  const handleClearTracking = () => {
    if (trackingCount === 0) return;
    Alert.alert(
      'Limpar histórico de rastreamentos',
      `Isso removerá ${trackingCount} rastreamento(s) salvo(s). Esta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar',
          style: 'destructive',
          onPress: async () => {
            await clearTrackingHistory();
            setTrackingCount(0);
          },
        },
      ]
    );
  };

  const handleClearAll = () => {
    if (quotesCount === 0 && trackingCount === 0) return;
    Alert.alert(
      'Limpar todo o histórico',
      `Isso removerá ${quotesCount} cotação(ões) e ${trackingCount} rastreamento(s). Esta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar tudo',
          style: 'destructive',
          onPress: async () => {
            await Promise.all([clearQuoteHistory(), clearTrackingHistory()]);
            setQuotesCount(0);
            setTrackingCount(0);
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferências</Text>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Salvar histórico automaticamente</Text>
            <Text style={styles.settingDescription}>
              Guarda cotações e rastreamentos para consulta posterior
            </Text>
          </View>
          <Switch
            value={settings.saveHistory}
            onValueChange={handleToggleSaveHistory}
            trackColor={{ false: '#ddd', true: '#007AFF' }}
            thumbColor={settings.saveHistory ? '#fff' : '#ccc'}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Notificações push</Text>
            <Text style={styles.settingDescription}>
              Receba alertas de atualização de rastreamento e entrega
            </Text>
          </View>
          <Switch
            value={pushEnabled}
            onValueChange={handleTogglePush}
            trackColor={{ false: '#ddd', true: '#007AFF' }}
            thumbColor={pushEnabled ? '#fff' : '#ccc'}
            disabled={pushEnabled}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Serviço padrão</Text>
            <Text style={styles.settingDescription}>
              Serviço pré-selecionado ao abrir a calculadora
            </Text>
          </View>
          <TouchableOpacity style={styles.selectButton}>
            <Text style={styles.selectButtonText}>
              {CORREIOS_SERVICES[settings.defaultService as keyof typeof CORREIOS_SERVICES]?.name || settings.defaultService}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Dados e Privacidade</Text>

        <TouchableOpacity style={styles.actionButton} onPress={handleClearQuotes} disabled={quotesCount === 0}>
          <Text style={[
            styles.actionButtonText,
            quotesCount === 0 && styles.actionButtonTextDisabled
          ]}>
            Limpar histórico de cotações ({quotesCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleClearTracking} disabled={trackingCount === 0}>
          <Text style={[
            styles.actionButtonText,
            trackingCount === 0 && styles.actionButtonTextDisabled
          ]}>
            Limpar histórico de rastreamentos ({trackingCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionButton, styles.actionButtonDanger]} onPress={handleClearAll} disabled={quotesCount === 0 && trackingCount === 0}>
          <Text style={[
            styles.actionButtonText,
            styles.actionButtonTextDanger,
            (quotesCount === 0 && trackingCount === 0) && styles.actionButtonTextDisabled
          ]}>
            Limpar todo o histórico
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sobre</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Versão do app</Text>
          <Text style={styles.infoValue}>1.0.0</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>API dos Correios</Text>
          <Text style={styles.infoValue}>CalcPrecoPrazo</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>CEP</Text>
          <Text style={styles.infoValue}>ViaCEP</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Rastreamento</Text>
          <Text style={styles.infoValue}>Mock (dados de exemplo)</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Renovar Tech — Calculadora de Frete
        </Text>
        <Text style={styles.footerText}>
          Assistência especializada em áudio premium
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 12,
    color: '#999',
  },
  selectButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  selectButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#007AFF',
  },
  actionButton: {
    padding: 16,
    backgroundColor: '#fafafa',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#eee',
  },
  actionButtonDanger: {
    borderColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
  },
  actionButtonText: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  actionButtonTextDanger: {
    color: '#FF3B30',
  },
  actionButtonTextDisabled: {
    color: '#ccc',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  infoLabel: {
    fontSize: 15,
    color: '#666',
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 24,
    marginTop: 8,
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
});

export default SettingsScreen;