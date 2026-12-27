import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from 'react-native';
import { SavedQuote, TrackingInfo } from '../types';
import { getQuoteHistory, deleteQuote, clearQuoteHistory, getTrackingHistory, deleteTracking, clearTrackingHistory } from '../services/storage';
import { formatCurrency } from '../utils/cep';
import { getStatusLabel, getStatusColor } from '../services/tracking';

export const HistoryScreen: React.FC = () => {
  const [quotes, setQuotes] = useState<SavedQuote[]>([]);
  const [trackingHistory, setTrackingHistory] = useState<TrackingInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'quotes' | 'tracking'>('quotes');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [quotesData, trackingData] = await Promise.all([
        getQuoteHistory(),
        getTrackingHistory(),
      ]);
      setQuotes(quotesData);
      setTrackingHistory(trackingData);
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
  }, [loadData]);

  useEffect(() => {
    let mounted = true;
    const loadInitialData = async () => {
      try {
        const [quotesData, trackingData] = await Promise.all([
          getQuoteHistory(),
          getTrackingHistory(),
        ]);
        if (mounted) {
          setQuotes(quotesData);
          setTrackingHistory(trackingData);
        }
      } catch (error) {
        console.error('Erro ao carregar histórico:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    loadInitialData();
    return () => { mounted = false; };
  }, []);

  const handleDeleteQuote = (id: string) => {
    Alert.alert(
      'Excluir cotação',
      'Tem certeza que deseja excluir esta cotação do histórico?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await deleteQuote(id);
            loadData();
          },
        },
      ]
    );
  };

  const handleDeleteTracking = (code: string) => {
    Alert.alert(
      'Excluir rastreamento',
      'Tem certeza que deseja excluir este rastreamento do histórico?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await deleteTracking(code);
            loadData();
          },
        },
      ]
    );
  };

  const handleClearQuotes = () => {
    if (quotes.length === 0) return;
    Alert.alert(
      'Limpar histórico de cotações',
      'Isso removerá todas as cotações salvas. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar tudo',
          style: 'destructive',
          onPress: async () => {
            await clearQuoteHistory();
            loadData();
          },
        },
      ]
    );
  };

  const handleClearTracking = () => {
    if (trackingHistory.length === 0) return;
    Alert.alert(
      'Limpar histórico de rastreamento',
      'Isso removerá todos os rastreamentos salvos. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar tudo',
          style: 'destructive',
          onPress: async () => {
            await clearTrackingHistory();
            loadData();
          },
        },
      ]
    );
  };

  const renderQuoteItem = ({ item }: { item: SavedQuote }) => (
    <TouchableOpacity
      style={styles.historyCard}
      onLongPress={() => handleDeleteQuote(item.id)}
    >
      <View style={styles.historyHeader}>
        <Text style={styles.historyService}>
          {item.request.originCEP} → {item.request.destinationCEP}
        </Text>
        <Text style={styles.historyDate}>
          {new Date(item.createdAt).toLocaleDateString('pt-BR')}
        </Text>
      </View>
      <View style={styles.historyDetails}>
        {item.result.quotes.map((quote, index) => (
          <View key={index} style={styles.quoteRow}>
            <Text style={styles.quoteService}>{quote.service}</Text>
            <Text style={[
              styles.quotePrice,
              quote.error && styles.quoteError
            ]}>
              {quote.error ? quote.error : formatCurrency(quote.price)}
            </Text>
          </View>
        ))}
      </View>
      {item.label && <Text style={styles.historyLabel}>{item.label}</Text>}
    </TouchableOpacity>
  );

  const renderTrackingItem = ({ item }: { item: TrackingInfo }) => (
    <TouchableOpacity
      style={styles.historyCard}
      onLongPress={() => handleDeleteTracking(item.code)}
    >
      <View style={styles.historyHeader}>
        <Text style={styles.historyService}>{item.code}</Text>
        <Text style={styles.historyDate}>
          {item.events.length > 0
            ? new Date(item.events[item.events.length - 1].date).toLocaleDateString('pt-BR')
            : ''}
      </Text>
      </View>
      <View style={styles.trackingInfoRow}>
        <Text style={styles.trackingService}>{item.service}</Text>
        <View style={styles.statusBadgeContainer}>
          <View style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) }
          ]}>
            <Text style={styles.statusBadgeText}>{getStatusLabel(item.status)}</Text>
          </View>
        </View>
      </View>
      {item.recipient && (
        <Text style={styles.trackingRecipient}>Destinatário: {item.recipient}</Text>
      )}
      {item.estimatedDelivery && (
        <Text style={styles.trackingDelivery}>
          Previsão: {new Date(item.estimatedDelivery).toLocaleDateString('pt-BR')}
        </Text>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={['#007AFF']}
        />
      }
    >
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'quotes' && styles.tabButtonActive,
          ]}
          onPress={() => setActiveTab('quotes')}
        >
          <Text style={[
            styles.tabButtonText,
            activeTab === 'quotes' && styles.tabButtonTextActive,
          ]}>
            Cotações ({quotes.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'tracking' && styles.tabButtonActive,
          ]}
          onPress={() => setActiveTab('tracking')}
        >
          <Text style={[
            styles.tabButtonText,
            activeTab === 'tracking' && styles.tabButtonTextActive,
          ]}>
            Rastreamentos ({trackingHistory.length})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'quotes' ? (
        <>
          {quotes.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Nenhuma cotação salva</Text>
              <Text style={styles.emptySubtext}>
                Faça uma cotação na tela principal para ver o histórico aqui
              </Text>
            </View>
          ) : (
            <>
              <FlatList
                data={quotes}
                renderItem={renderQuoteItem}
                keyExtractor={item => item.id}
                ListEmptyComponent={
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>Nenhuma cotação salva</Text>
                  </View>
                }
                style={styles.list}
              />
              <TouchableOpacity
                style={styles.clearButton}
                onPress={handleClearQuotes}
                disabled={quotes.length === 0}
              >
                <Text style={styles.clearButtonText}>Limpar histórico de cotações</Text>
              </TouchableOpacity>
            </>
          )}
        </>
      ) : (
        <>
          {trackingHistory.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Nenhum rastreamento salvo</Text>
              <Text style={styles.emptySubtext}>
                Rastreie uma encomenda na tela de rastreamento para ver o histórico aqui
              </Text>
            </View>
          ) : (
            <>
              <FlatList
                data={trackingHistory}
                renderItem={renderTrackingItem}
                keyExtractor={item => item.code}
                ListEmptyComponent={
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>Nenhum rastreamento salvo</Text>
                  </View>
                }
                style={styles.list}
              />
              <TouchableOpacity
                style={styles.clearButton}
                onPress={handleClearTracking}
                disabled={trackingHistory.length === 0}
              >
                <Text style={styles.clearButtonText}>Limpar histórico de rastreamentos</Text>
              </TouchableOpacity>
            </>
          )}
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#007AFF',
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  tabButtonTextActive: {
    color: '#fff',
  },
  list: {
    padding: 16,
    paddingBottom: 100,
  },
  historyCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  historyService: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  historyDate: {
    fontSize: 12,
    color: '#999',
  },
  historyDetails: {
    gap: 4,
  },
  quoteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  quoteService: {
    fontSize: 14,
    color: '#666',
  },
  quotePrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  quoteError: {
    color: '#FF3B30',
  },
  historyLabel: {
    marginTop: 8,
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  trackingInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  trackingService: {
    fontSize: 14,
    fontWeight: '500',
    color: '#007AFF',
  },
  statusBadgeContainer: {
    flexDirection: 'row',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  statusBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  trackingRecipient: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  trackingDelivery: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    minHeight: 300,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  },
  clearButton: {
    marginHorizontal: 16,
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF3B30',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  clearButtonText: {
    color: '#FF3B30',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default HistoryScreen;