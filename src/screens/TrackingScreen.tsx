import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Keyboard,
  RefreshControl,
} from 'react-native';
import { TrackingInfo, TrackingEvent } from '../types';
import { trackPackage, getStatusLabel, getStatusColor } from '../services/tracking';
import { saveTracking, getSettings } from '../services/storage';
import { scheduleTrackingNotification, scheduleDeliveryReminder, registerForPushNotifications } from '../services/notifications';

export const TrackingScreen: React.FC = () => {
  const [trackingCode, setTrackingCode] = useState('');
  const [trackingInfo, setTrackingInfo] = useState<TrackingInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [saveHistoryEnabled, setSaveHistoryEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadInitialData = async () => {
      const settings = await getSettings();
      const token = await registerForPushNotifications();
      if (mounted) {
        setSaveHistoryEnabled(settings.saveHistory);
        setNotificationsEnabled(!!token);
      }
    };
    loadInitialData();
    return () => { mounted = false; };
  }, []);

  const handleTrack = useCallback(async () => {
    Keyboard.dismiss();

    if (!trackingCode.trim()) {
      Alert.alert('Atenção', 'Digite o código de rastreamento');
      return;
    }

    if (trackingCode.trim().length < 13) {
      Alert.alert('Atenção', 'Código de rastreamento inválido');
      return;
    }

    setLoading(true);

    try {
      const info = await trackPackage(trackingCode);
      setTrackingInfo(info);

      if (!info) {
        Alert.alert('Não encontrado', 'Nenhuma informação encontrada para este código. Verifique se digitou corretamente.');
      } else {
        // Save to history if enabled
        if (saveHistoryEnabled) {
          await saveTracking(info);
        }

        // Schedule delivery reminder notification
        if (notificationsEnabled && info.estimatedDelivery) {
          await scheduleDeliveryReminder(info);
        }
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível rastrear. Tente novamente.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [trackingCode, saveHistoryEnabled, notificationsEnabled]);

  const handleRefresh = useCallback(async () => {
    if (trackingCode.trim()) {
      setRefreshing(true);

      // Get current info to compare events
      const currentInfo = trackingInfo;

      try {
        const info = await trackPackage(trackingCode);
        setTrackingInfo(info);

        if (info) {
          // Check for new events to trigger notification
          if (currentInfo && notificationsEnabled) {
            const currentEventCount = currentInfo.events.length;
            const newEventCount = info.events.length;

            if (newEventCount > currentEventCount) {
              // New events detected
              const newEvents = info.events.slice(currentEventCount);
              for (const newEvent of newEvents) {
                await scheduleTrackingNotification(info, newEvent);
              }
            } else if (newEventCount === currentEventCount) {
              // Check if status changed
              const lastCurrentEvent = currentInfo.events[currentEventCount - 1];
              const lastNewEvent = info.events[newEventCount - 1];

              if (lastCurrentEvent && lastNewEvent && lastCurrentEvent.status !== lastNewEvent.status) {
                await scheduleTrackingNotification(info, lastNewEvent);
              }
            }
          }

          // Save updated tracking info
          if (saveHistoryEnabled) {
            await saveTracking(info);
          }
        }
      } catch {
        Alert.alert('Erro', 'Não foi possível atualizar. Tente novamente.');
      } finally {
        setRefreshing(false);
      }
    } else {
      setRefreshing(false);
    }
  }, [trackingCode, trackingInfo, saveHistoryEnabled, notificationsEnabled]);

  const formatDate = (dateStr: string): string => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  const getEventIcon = (status: TrackingEvent['status']) => {
    switch (status) {
      case 'pending':
        return '📦';
      case 'in_transit':
        return '🚚';
      case 'delivered':
        return '✅';
      case 'exception':
        return '⚠️';
      default:
        return '📍';
    }
  };

  return (
    <ScrollView
      style={styles.container}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={['#007AFF']}
        />
      }
    >
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Rastrear Encomenda</Text>
        <TextInput
          style={styles.input}
          value={trackingCode}
          onChangeText={setTrackingCode}
          placeholder="PB123456789BR"
          keyboardType="default"
          autoCapitalize="characters"
          maxLength={13}
          textAlign="center"
        />
        <TouchableOpacity
          style={[styles.trackButton, loading && styles.trackButtonDisabled]}
          onPress={handleTrack}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="large" />
          ) : (
            <Text style={styles.trackButtonText}>Rastrear</Text>
          )}
        </TouchableOpacity>
        <Text style={styles.hintText}>
          Digite o código dos Correios (13 caracteres)
        </Text>
      </View>

      {trackingInfo && (
        <View style={styles.section}>
          <View style={styles.headerCard}>
            <View style={styles.headerTop}>
              <Text style={styles.codeLabel}>Código</Text>
              <Text style={styles.codeValue}>{trackingInfo.code}</Text>
            </View>
            <View style={styles.headerBottom}>
              <View style={styles.statusContainer}>
                <Text style={styles.statusLabel}>Status</Text>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusColor(trackingInfo.status) }
                ]}>
                  <Text style={styles.statusText}>{getStatusLabel(trackingInfo.status)}</Text>
                </View>
              </View>
              <View style={styles.serviceContainer}>
                <Text style={styles.statusLabel}>Serviço</Text>
                <Text style={styles.serviceValue}>{trackingInfo.service}</Text>
              </View>
            </View>
            {trackingInfo.estimatedDelivery && (
              <View style={styles.deliveryContainer}>
                <Text style={styles.statusLabel}>Previsão de Entrega</Text>
                <Text style={styles.deliveryValue}>{formatDate(trackingInfo.estimatedDelivery)}</Text>
              </View>
            )}
            {trackingInfo.recipient && (
              <View style={styles.recipientContainer}>
                <Text style={styles.statusLabel}>Destinatário</Text>
                <Text style={styles.recipientValue}>{trackingInfo.recipient}</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {trackingInfo && trackingInfo.events.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Histórico de Rastreamento</Text>
          {trackingInfo.events.map((event, index) => (
            <View key={index} style={[
              styles.eventCard,
              index === 0 && styles.eventCardFirst,
              index === trackingInfo.events.length - 1 && styles.eventCardLast,
            ]}>
              <View style={styles.eventTimeline}>
                <View style={[
                  styles.eventDot,
                  { backgroundColor: getStatusColor(event.status) }
                ]} />
                <View style={styles.eventLine} />
              </View>
              <View style={styles.eventContent}>
                <View style={styles.eventHeader}>
                  <Text style={styles.eventIcon}>{getEventIcon(event.status)}</Text>
                  <Text style={styles.eventDate}>
                    {formatDate(event.date)} às {event.time}
                  </Text>
                </View>
                <Text style={styles.eventDescription}>{event.description}</Text>
                <Text style={styles.eventLocation}>📍 {event.location}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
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
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 16,
    fontSize: 18,
    backgroundColor: '#fafafa',
    textAlign: 'center',
    letterSpacing: 1,
  },
  trackButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  trackButtonDisabled: {
    backgroundColor: '#99C2FF',
  },
  trackButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  hintText: {
    marginTop: 8,
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  headerCard: {
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#f8f9fa',
    marginBottom: 8,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  codeLabel: {
    fontSize: 12,
    color: '#999',
  },
  codeValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    fontFamily: 'monospace',
  },
  headerBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  statusContainer: {
    flex: 1,
    minWidth: '40%',
  },
  statusLabel: {
    fontSize: 11,
    color: '#999',
    marginBottom: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  serviceContainer: {
    flex: 1,
    minWidth: '40%',
  },
  serviceValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  deliveryContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  deliveryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  recipientContainer: {
    marginTop: 8,
  },
  recipientValue: {
    fontSize: 14,
    color: '#333',
  },
  eventCard: {
    flexDirection: 'row',
    paddingVertical: 8,
  },
  eventCardFirst: {
    paddingTop: 0,
  },
  eventCardLast: {
    paddingBottom: 0,
  },
  eventTimeline: {
    width: 30,
    alignItems: 'center',
  },
  eventDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    zIndex: 1,
  },
  eventLine: {
    position: 'absolute',
    top: 24,
    bottom: 0,
    width: 2,
    backgroundColor: '#e0e0e0',
  },
  eventContent: {
    flex: 1,
    paddingLeft: 12,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  eventIcon: {
    fontSize: 16,
  },
  eventDate: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },
  eventDescription: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    marginBottom: 2,
  },
  eventLocation: {
    fontSize: 12,
    color: '#666',
  },
});

export default TrackingScreen;