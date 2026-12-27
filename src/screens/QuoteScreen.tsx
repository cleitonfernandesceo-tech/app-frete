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
} from 'react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { QuoteRequest, QuoteResult, Address, SavedQuote, FreightCalculation } from '../types';
import { calculateShipping, getAvailableServices } from '../services/correios';
import { fetchAddressByCEP, isValidCEP } from '../utils/cep';
import { saveQuote, getSettings } from '../services/storage';
import { CORREIOS_SERVICES } from '../constants';

type RootStackParamList = {
  Quote: undefined;
  Tracking: undefined;
  History: undefined;
  Settings: undefined;
};

type ServiceKey = keyof typeof CORREIOS_SERVICES;

export const QuoteScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [originCEP, setOriginCEP] = useState('');
  const [destCEP, setDestCEP] = useState('');
  const [weight, setWeight] = useState('1');
  const [height, setHeight] = useState('10');
  const [width, setWidth] = useState('15');
  const [length, setLength] = useState('20');
  const [selectedServices, setSelectedServices] = useState<ServiceKey[]>(['pac', 'sedex']);
  const [results, setResults] = useState<QuoteResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [originAddress, setOriginAddress] = useState<Address | null>(null);
  const [destAddress, setDestAddress] = useState<Address | null>(null);
  const [saveLabel, setSaveLabel] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [saveHistoryEnabled, setSaveHistoryEnabled] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadInitialSettings = async () => {
      const settings = await getSettings();
      if (mounted) {
        setSaveHistoryEnabled(settings.saveHistory);
      }
    };
    loadInitialSettings();
    return () => { mounted = false; };
  }, []);

  const handleCEPBlur = useCallback(async (cep: string, setAddress: (a: Address | null) => void) => {
    if (isValidCEP(cep)) {
      const address = await fetchAddressByCEP(cep);
      setAddress(address);
    } else {
      setAddress(null);
    }
  }, []);

  const handleCalculate = async () => {
    Keyboard.dismiss();

    if (!originCEP || !destCEP) {
      Alert.alert('Atenção', 'Preencha o CEP de origem e destino');
      return;
    }

    if (!isValidCEP(originCEP) || !isValidCEP(destCEP)) {
      Alert.alert('Atenção', 'CEP inválido. Use o formato 00000-000');
      return;
    }

    const w = parseFloat(weight);
    if (isNaN(w) || w <= 0) {
      Alert.alert('Atenção', 'Peso deve ser maior que zero');
      return;
    }

    setLoading(true);
    setResults([]);

    try {
      const request: QuoteRequest = {
        originCEP,
        destinationCEP: destCEP,
        weight: w,
        height: parseFloat(height) || 10,
        width: parseFloat(width) || 15,
        length: parseFloat(length) || 20,
        services: selectedServices,
      };

      const quotes = await calculateShipping(request);
      setResults(quotes);

      // Auto-save if enabled and no errors
      const hasValidResults = quotes.some(q => !q.error);
      if (saveHistoryEnabled && hasValidResults) {
        const calculation: FreightCalculation = {
          quotes,
          cheapest: quotes.filter(q => !q.error).sort((a, b) => a.price - b.price)[0] || null,
          fastest: quotes.filter(q => !q.error).sort((a, b) => a.deliveryDays - b.deliveryDays)[0] || null,
          calculatedAt: new Date(),
        };

        const savedQuote: SavedQuote = {
          id: Date.now().toString(),
          request,
          result: calculation,
          createdAt: new Date(),
          label: saveLabel || undefined,
        };

        await saveQuote(savedQuote);
        setShowSaveDialog(false);
        setSaveLabel('');
      } else if (saveHistoryEnabled && !hasValidResults) {
        // Still save even with errors for reference
        const calculation: FreightCalculation = {
          quotes,
          cheapest: null,
          fastest: null,
          calculatedAt: new Date(),
        };

        const savedQuote: SavedQuote = {
          id: Date.now().toString(),
          request,
          result: calculation,
          createdAt: new Date(),
          label: saveLabel || undefined,
        };

        await saveQuote(savedQuote);
        setShowSaveDialog(false);
        setSaveLabel('');
      } else if (!saveHistoryEnabled && hasValidResults) {
        // Ask user if they want to save this one time
        setShowSaveDialog(true);
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível calcular o frete. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const toggleService = (service: ServiceKey) => {
    setSelectedServices(prev =>
      prev.includes(service)
        ? prev.filter(s => s !== service)
        : [...prev, service]
    );
  };

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const services = getAvailableServices();

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.navigate('Tracking')}
        >
          <Text style={styles.headerButtonText}>Rastrear</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>CEP de Origem</Text>
        <TextInput
          style={styles.input}
          value={originCEP}
          onChangeText={setOriginCEP}
          onBlur={() => handleCEPBlur(originCEP, setOriginAddress)}
          placeholder="00000-000"
          keyboardType="numeric"
          maxLength={9}
        />
        {originAddress && (
          <Text style={styles.addressText}>
            {originAddress.street}, {originAddress.neighborhood} - {originAddress.city}/{originAddress.state}
          </Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>CEP de Destino</Text>
        <TextInput
          style={styles.input}
          value={destCEP}
          onChangeText={setDestCEP}
          onBlur={() => handleCEPBlur(destCEP, setDestAddress)}
          placeholder="00000-000"
          keyboardType="numeric"
          maxLength={9}
        />
        {destAddress && (
          <Text style={styles.addressText}>
            {destAddress.street}, {destAddress.neighborhood} - {destAddress.city}/{destAddress.state}
          </Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Dimensões e Peso</Text>
        <View style={styles.dimensionsRow}>
          <View style={styles.dimensionInput}>
            <Text style={styles.dimensionLabel}>Peso (kg)</Text>
            <TextInput
              style={styles.input}
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              placeholder="1"
            />
          </View>
          <View style={styles.dimensionInput}>
            <Text style={styles.dimensionLabel}>Altura (cm)</Text>
            <TextInput
              style={styles.input}
              value={height}
              onChangeText={setHeight}
              keyboardType="numeric"
              placeholder="10"
            />
          </View>
          <View style={styles.dimensionInput}>
            <Text style={styles.dimensionLabel}>Largura (cm)</Text>
            <TextInput
              style={styles.input}
              value={width}
              onChangeText={setWidth}
              keyboardType="numeric"
              placeholder="15"
            />
          </View>
          <View style={styles.dimensionInput}>
            <Text style={styles.dimensionLabel}>Comprimento (cm)</Text>
            <TextInput
              style={styles.input}
              value={length}
              onChangeText={setLength}
              keyboardType="numeric"
              placeholder="20"
            />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Serviços</Text>
        <View style={styles.servicesContainer}>
          {services.map(service => (
            <TouchableOpacity
              key={service.value}
              style={[
                styles.serviceButton,
                selectedServices.includes(service.value) && styles.serviceButtonSelected,
              ]}
              onPress={() => toggleService(service.value)}
            >
              <Text style={[
                styles.serviceButtonText,
                selectedServices.includes(service.value) && styles.serviceButtonTextSelected,
              ]}>
                {service.label}
              </Text>
              <Text style={[
                styles.serviceDescription,
                selectedServices.includes(service.value) && styles.serviceDescriptionSelected,
              ]}>
                {service.description}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={[styles.calculateButton, loading && styles.calculateButtonDisabled]}
        onPress={handleCalculate}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" size="large" />
        ) : (
          <Text style={styles.calculateButtonText}>Calcular Frete</Text>
        )}
      </TouchableOpacity>

      {results.length > 0 && (
        <View style={styles.resultsSection}>
          <Text style={styles.resultsTitle}>Resultados</Text>
          {results.map((result, index) => (
            <View key={index} style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <Text style={styles.resultService}>{result.service}</Text>
                {result.error ? (
                  <Text style={styles.resultError}>{result.error}</Text>
                ) : (
                  <Text style={styles.resultPrice}>{formatCurrency(result.price)}</Text>
                )}
              </View>
              {!result.error && (
                <View style={styles.resultDetails}>
                  <Text style={styles.resultDetail}>
                    📦 Prazo: {result.deliveryDays} dia(s) útil(eis)
                  </Text>
                  <Text style={styles.resultDetail}>
                    🔢 Código: {result.serviceCode}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Save Dialog */}
      {showSaveDialog && (
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Salvar esta cotação?</Text>
            <Text style={styles.modalText}>
              O salvamento automático está desativado. Deseja salvar esta cotação no histórico?
            </Text>
            <TextInput
              style={styles.modalInput}
              value={saveLabel}
              onChangeText={setSaveLabel}
              placeholder="Rótulo opcional (ex: Envio para cliente)"
              maxLength={50}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalButtonCancel} onPress={() => setShowSaveDialog(false)}>
                <Text style={styles.modalButtonText}>Não, obrigado</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalButtonSave} onPress={async () => {
                const request: QuoteRequest = {
                  originCEP,
                  destinationCEP: destCEP,
                  weight: parseFloat(weight),
                  height: parseFloat(height) || 10,
                  width: parseFloat(width) || 15,
                  length: parseFloat(length) || 20,
                  services: selectedServices,
                };

                const calculation: FreightCalculation = {
                  quotes: results,
                  cheapest: results.filter(q => !q.error).sort((a, b) => a.price - b.price)[0] || null,
                  fastest: results.filter(q => !q.error).sort((a, b) => a.deliveryDays - b.deliveryDays)[0] || null,
                  calculatedAt: new Date(),
                };

                const savedQuote: SavedQuote = {
                  id: Date.now().toString(),
                  request,
                  result: calculation,
                  createdAt: new Date(),
                  label: saveLabel || undefined,
                };

                await saveQuote(savedQuote);
                setShowSaveDialog(false);
                setSaveLabel('');
              }}>
                <Text style={styles.modalButtonTextSave}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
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
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  addressText: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  dimensionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dimensionInput: {
    flex: 1,
    minWidth: '45%',
  },
  dimensionLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  servicesContainer: {
    gap: 8,
  },
  serviceButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fafafa',
  },
  serviceButtonSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#E8F0FE',
  },
  serviceButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  serviceButtonTextSelected: {
    color: '#007AFF',
  },
  serviceDescription: {
    fontSize: 12,
    color: '#999',
  },
  serviceDescriptionSelected: {
    color: '#007AFF',
  },
  calculateButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  calculateButtonDisabled: {
    backgroundColor: '#99C2FF',
  },
  calculateButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  resultsSection: {
    marginTop: 16,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  resultCard: {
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
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  resultService: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  resultPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#007AFF',
  },
  resultError: {
    fontSize: 14,
    color: '#FF3B30',
  },
  resultDetails: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 8,
  },
  resultDetail: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  headerButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  headerButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  // Modal styles
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 320,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButtonCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  modalButtonSave: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  modalButtonTextSave: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default QuoteScreen;