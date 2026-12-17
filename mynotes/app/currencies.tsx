import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../hooks/useColors';
import { useCurrency } from '../hooks/useCurrency';
import { formatCurrency, CurrencyInfo } from '../constants/currencies';
import { Spacing, BorderRadius, Typography } from '../constants/theme';
import {
  getAllCurrenciesWithRates,
  saveCustomCurrency,
  updateCurrencyRate,
  deleteCustomCurrency,
  syncRates,
  convert as convertRate,
} from '../services/rates';
import Button from '../components/Button';
import Input from '../components/Input';
import ModalForm from '../components/ModalForm';

type CurrencyRow = CurrencyInfo & { rate: number };

const QUICK_AMOUNTS = ['1', '10', '100', '1000', '100000', '1000000'];

export default function CurrenciesScreen() {
  const { colors, shadow } = useColors();
  const { nativeCode, displayCode, bumpCurrencyVersion } = useCurrency();
  const insets = useSafeAreaInsets();
  const c = colors;

  const [tab, setTab] = useState<'calc' | 'manage'>('calc');
  const [list, setList] = useState<CurrencyRow[]>([]);
  const [syncing, setSyncing] = useState(false);

  // Calculator state
  const [calcAmount, setCalcAmount] = useState('100');
  const [fromCode, setFromCode] = useState('USD');
  const [toCode, setToCode] = useState(nativeCode || 'IDR');

  // Add / Edit Currency Modal state
  const [modal, setModal] = useState(false);
  const [isEditingBuiltIn, setIsEditingBuiltIn] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [symbolInput, setSymbolInput] = useState('');
  const [rateInput, setRateInput] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setList(getAllCurrenciesWithRates());
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const parsedAmount = useMemo(() => {
    const n = parseFloat(calcAmount.replace(/,/g, '.'));
    return Number.isFinite(n) ? n : 0;
  }, [calcAmount]);

  const convertedValue = useMemo(() => {
    return convertRate(parsedAmount, fromCode, toCode);
  }, [parsedAmount, fromCode, toCode, list]);

  const unitRate = useMemo(() => convertRate(1, fromCode, toCode), [fromCode, toCode, list]);
  const inverseRate = useMemo(() => convertRate(1, toCode, fromCode), [fromCode, toCode, list]);

  const swapCurrencies = () => {
    setFromCode(toCode);
    setToCode(fromCode);
  };

  const handleSync = async () => {
    setSyncing(true);
    await syncRates();
    bumpCurrencyVersion();
    load();
    setSyncing(false);
  };

  const openAddModal = () => {
    setIsEditingBuiltIn(false);
    setEditingCode(null);
    setCodeInput('');
    setNameInput('');
    setSymbolInput('');
    setRateInput('');
    setError('');
    setModal(true);
  };

  const openEditModal = (item: CurrencyRow) => {
    setIsEditingBuiltIn(!item.isCustom);
    setEditingCode(item.code);
    setCodeInput(item.code);
    setNameInput(item.name);
    setSymbolInput(item.symbol);
    setRateInput(String(item.rate));
    setError('');
    setModal(true);
  };

  const handleSave = () => {
    setError('');
    const cleanCode = codeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const parsedRate = parseFloat(rateInput.replace(/,/g, '.'));

    if (!cleanCode || cleanCode.length < 2 || cleanCode.length > 8) {
      setError('Kode mata uang 2–8 huruf/angka (misal: USDT, GOLD)');
      return;
    }
    if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
      setError('Rate terhadap 1 USD harus angka > 0');
      return;
    }

    if (isEditingBuiltIn) {
      updateCurrencyRate(cleanCode, parsedRate);
    } else {
      if (!nameInput.trim()) { setError('Nama mata uang wajib diisi'); return; }
      if (!symbolInput.trim()) { setError('Simbol wajib diisi'); return; }
      saveCustomCurrency(cleanCode, nameInput.trim(), symbolInput.trim(), parsedRate);
    }

    bumpCurrencyVersion();
    load();
    setModal(false);
  };

  const handleDelete = (item: CurrencyRow) => {
    Alert.alert(
      'Hapus Mata Uang Kustom',
      `Hapus ${item.code} (${item.name})?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            deleteCustomCurrency(item.code);
            if (fromCode === item.code) setFromCode('USD');
            if (toCode === item.code) setToCode('IDR');
            bumpCurrencyVersion();
            load();
          },
        },
      ]
    );
  };

  const customItems = list.filter(x => x.isCustom);
  const builtInItems = list.filter(x => !x.isCustom);
  const previewRateNum = parseFloat(rateInput.replace(/,/g, '.'));
  const previewPerUsd = Number.isFinite(previewRateNum) && previewRateNum > 0 ? 1 / previewRateNum : null;

  return (
    <View style={[st.c, { backgroundColor: c.bg }]}>
      {/* Header */}
      <View style={[st.header, { paddingTop: insets.top + 12, backgroundColor: c.surface, borderBottomColor: c.surfaceBorder }]}>
        <TouchableOpacity onPress={() => router.back()} style={st.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={c.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[st.title, { color: c.text }]}>Mata Uang & Kalkulator</Text>
          <Text style={{ fontSize: 11, color: c.textMuted }}>
            Rate vs USD • Display aktif: {displayCode}
          </Text>
        </View>
        <TouchableOpacity onPress={openAddModal} style={[st.addBtn, { backgroundColor: c.primary }]}>
          <MaterialCommunityIcons name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={[st.tabRow, { backgroundColor: c.surface, borderBottomColor: c.surfaceBorder }]}>
        <TouchableOpacity
          style={[st.tabBtn, tab === 'calc' && { backgroundColor: c.primaryBg }]}
          onPress={() => setTab('calc')}
        >
          <MaterialCommunityIcons name="calculator" size={18} color={tab === 'calc' ? c.primary : c.textMuted} />
          <Text style={[st.tabText, { color: tab === 'calc' ? c.primary : c.textMuted }]}>Kalkulator Kurs</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[st.tabBtn, tab === 'manage' && { backgroundColor: c.primaryBg }]}
          onPress={() => setTab('manage')}
        >
          <MaterialCommunityIcons name="currency-usd" size={18} color={tab === 'manage' ? c.primary : c.textMuted} />
          <Text style={[st.tabText, { color: tab === 'manage' ? c.primary : c.textMuted }]}>
            Mata Uang ({list.length})
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'calc' ? (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* Amount Input Card */}
          <View style={[st.card, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}>
            <Input
              label="Nominal yang Dikonversi"
              icon="cash"
              keyboardType="numeric"
              value={calcAmount}
              onChangeText={setCalcAmount}
              placeholder="0"
              containerStyle={{ paddingHorizontal: 0, marginBottom: 10 }}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {QUICK_AMOUNTS.map(q => (
                <TouchableOpacity
                  key={q}
                  style={[st.quickChip, { backgroundColor: calcAmount === q ? c.primaryBg : c.gray100, borderColor: calcAmount === q ? c.primary : 'transparent' }]}
                  onPress={() => setCalcAmount(q)}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: calcAmount === q ? c.primary : c.textSecondary }}>
                    {Number(q).toLocaleString('id-ID')}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* From Currency */}
            <Text style={[st.pickerLabel, { color: c.textSecondary }]}>Dari Mata Uang</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {list.map(cur => {
                const active = fromCode === cur.code;
                return (
                  <TouchableOpacity
                    key={`from-${cur.code}`}
                    style={[st.curChip, { backgroundColor: active ? c.primary : c.gray50, borderColor: active ? c.primary : c.surfaceBorder }]}
                    onPress={() => setFromCode(cur.code)}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : c.text }}>
                      {cur.code}
                    </Text>
                    {cur.isCustom && (
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: active ? '#FDE68A' : c.warning }} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Swap Button */}
            <View style={{ alignItems: 'center', marginVertical: 10 }}>
              <TouchableOpacity
                style={[st.swapBtn, { backgroundColor: c.primaryBg, borderColor: c.primary + '40' }]}
                onPress={swapCurrencies}
              >
                <MaterialCommunityIcons name="swap-vertical" size={20} color={c.primary} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: c.primary }}>Tukar ({fromCode} ⇄ {toCode})</Text>
              </TouchableOpacity>
            </View>

            {/* To Currency */}
            <Text style={[st.pickerLabel, { color: c.textSecondary, marginTop: 0 }]}>Ke Mata Uang</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {list.map(cur => {
                const active = toCode === cur.code;
                return (
                  <TouchableOpacity
                    key={`to-${cur.code}`}
                    style={[st.curChip, { backgroundColor: active ? c.success : c.gray50, borderColor: active ? c.success : c.surfaceBorder }]}
                    onPress={() => setToCode(cur.code)}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : c.text }}>
                      {cur.code}
                    </Text>
                    {cur.isCustom && (
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: active ? '#FEF3C7' : c.warning }} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Conversion Result Hero */}
          <View style={[st.resultCard, { backgroundColor: c.primary }, shadow.lg]}>
            <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '600' }}>
              {formatCurrency(parsedAmount, fromCode)} ({fromCode}) =
            </Text>
            <Text style={st.resultVal} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(convertedValue, toCode)}
            </Text>
            <View style={st.rateInfoBox}>
              <Text style={st.rateInfoText}>
                1 {fromCode} = {unitRate >= 1 ? unitRate.toLocaleString('id-ID', { maximumFractionDigits: 4 }) : unitRate.toFixed(6)} {toCode}
              </Text>
              <Text style={st.rateInfoText}>
                1 {toCode} = {inverseRate >= 1 ? inverseRate.toLocaleString('id-ID', { maximumFractionDigits: 4 }) : inverseRate.toFixed(6)} {fromCode}
              </Text>
            </View>
          </View>

          {/* Quick Conversion Table to All Currencies */}
          <Text style={[st.sectionHeading, { color: c.textSecondary }]}>
            Konversi {formatCurrency(parsedAmount, fromCode)} ke Semua Mata Uang
          </Text>
          <View style={[st.listCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}>
            {list
              .filter(item => item.code !== fromCode)
              .map((item, idx, arr) => {
                const val = convertRate(parsedAmount, fromCode, item.code);
                return (
                  <TouchableOpacity
                    key={item.code}
                    style={[st.row, idx < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.surfaceBorder }]}
                    onPress={() => setToCode(item.code)}
                  >
                    <View style={[st.symBox, { backgroundColor: item.isCustom ? c.warningBg : c.primaryBg }]}>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: item.isCustom ? c.warning : c.primary }}>
                        {item.symbol}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: c.text }}>{item.code}</Text>
                        {item.isCustom && (
                          <View style={{ backgroundColor: c.warningBg, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4 }}>
                            <Text style={{ fontSize: 9, fontWeight: '800', color: c.warning }}>KUSTOM</Text>
                          </View>
                        )}
                      </View>
                      <Text style={{ fontSize: 11, color: c.textMuted }}>{item.name}</Text>
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: c.text }} numberOfLines={1}>
                      {formatCurrency(val, item.code)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
          </View>
        </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
          {/* Action Buttons */}
          <View style={{ flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.lg }}>
            <Button title="+ Mata Uang Kustom" style={{ flex: 1 }} size="sm" onPress={openAddModal} />
            <Button
              title={syncing ? 'Sync...' : 'Sync Kurs Online'}
              variant="outline"
              style={{ flex: 1 }}
              size="sm"
              loading={syncing}
              onPress={handleSync}
            />
          </View>

          {/* Custom Currencies Section */}
          <Text style={[st.sectionHeading, { color: c.textSecondary }]}>
            Mata Uang Kustom ({customItems.length})
          </Text>
          {customItems.length === 0 ? (
            <View style={[st.emptyCustom, { backgroundColor: c.surface, borderColor: c.surfaceBorder }]}>
              <MaterialCommunityIcons name="cash-plus" size={34} color={c.textMuted} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: c.text, marginTop: 6 }}>Belum Ada Mata Uang Kustom</Text>
              <Text style={{ fontSize: 11, color: c.textMuted, textAlign: 'center', marginTop: 2 }}>
                Buat mata uang sendiri (misal USDT, GOLD, POIN) dan atur nilai ratenya terhadap 1 USD.
              </Text>
            </View>
          ) : (
            <View style={[st.listCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder, marginBottom: Spacing.lg }, shadow.sm]}>
              {customItems.map((item, idx) => (
                <View
                  key={item.code}
                  style={[st.row, idx < customItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.surfaceBorder }]}
                >
                  <View style={[st.symBox, { backgroundColor: c.warningBg }]}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: c.warning }}>{item.symbol}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: c.text }}>{item.code} • {item.name}</Text>
                    <Text style={{ fontSize: 11, color: c.textMuted }}>
                      1 USD = {item.rate.toLocaleString('id-ID', { maximumFractionDigits: 6 })} {item.code}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => openEditModal(item)} style={st.iconAction}>
                    <MaterialCommunityIcons name="pencil-outline" size={18} color={c.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(item)} style={st.iconAction}>
                    <MaterialCommunityIcons name="trash-can-outline" size={18} color={c.error} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* Built-in Currencies (Editable Rate vs USD) */}
          <Text style={[st.sectionHeading, { color: c.textSecondary }]}>
            Mata Uang Bawaan (Tap untuk Ubah Rate vs 1 USD)
          </Text>
          <View style={[st.listCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}>
            {builtInItems.map((item, idx) => (
              <TouchableOpacity
                key={item.code}
                disabled={item.code === 'USD'}
                onPress={() => openEditModal(item)}
                style={[st.row, idx < builtInItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.surfaceBorder }]}
              >
                <View style={[st.symBox, { backgroundColor: c.primaryBg }]}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: c.primary }}>{item.symbol}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: c.text }}>{item.code} • {item.name}</Text>
                  <Text style={{ fontSize: 11, color: c.textMuted }}>
                    {item.code === 'USD'
                      ? 'Base Currency (1 USD = 1 USD)'
                      : `1 USD = ${item.rate.toLocaleString('id-ID', { maximumFractionDigits: 4 })} ${item.code}`}
                  </Text>
                </View>
                {item.code !== 'USD' && (
                  <MaterialCommunityIcons name="pencil-outline" size={18} color={c.textMuted} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}

      {/* Modal Add/Edit Custom Currency or Rate */}
      <ModalForm
        visible={modal}
        title={isEditingBuiltIn ? `Atur Rate ${editingCode}` : editingCode ? `Edit ${editingCode}` : 'Buat Mata Uang Kustom'}
        onClose={() => setModal(false)}
        footer={
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <Button title="Batal" variant="secondary" style={{ flex: 1 }} onPress={() => setModal(false)} />
            <Button title="Simpan" style={{ flex: 1 }} onPress={handleSave} />
          </View>
        }
      >
        {!isEditingBuiltIn && (
          <>
            <Input
              label="Kode Mata Uang (2–8 huruf)"
              value={codeInput}
              onChangeText={t => setCodeInput(t.toUpperCase())}
              placeholder="Contoh: USDT, GOLD, POIN"
              editable={!editingCode}
              autoCapitalize="characters"
            />
            <Input
              label="Nama Mata Uang"
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Contoh: Tether USD / Emas Gram"
            />
            <Input
              label="Simbol"
              value={symbolInput}
              onChangeText={setSymbolInput}
              placeholder="Contoh: ₮, g, Pts"
            />
          </>
        )}

        <Input
          label={`Nilai Rate per 1 USD (1 USD = ? ${codeInput || 'CODE'})`}
          icon="currency-usd"
          keyboardType="numeric"
          value={rateInput}
          onChangeText={setRateInput}
          placeholder="Contoh: 16500 atau 1.00"
          error={error}
        />

        {previewPerUsd !== null && (
          <View style={{ marginHorizontal: Spacing.lg, marginBottom: Spacing.md, padding: Spacing.md, borderRadius: BorderRadius.md, backgroundColor: c.primaryBg }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: c.primary }}>
              Preview Konversi:
            </Text>
            <Text style={{ fontSize: 12, color: c.text, marginTop: 2 }}>
              • 1 USD = {previewRateNum.toLocaleString('id-ID', { maximumFractionDigits: 6 })} {codeInput || 'CODE'}
            </Text>
            <Text style={{ fontSize: 12, color: c.text, marginTop: 2 }}>
              • 1 {codeInput || 'CODE'} = ${previewPerUsd.toLocaleString('en-US', { maximumFractionDigits: 6 })} USD
            </Text>
            <Text style={{ fontSize: 12, color: c.text, marginTop: 2 }}>
              • 1 {codeInput || 'CODE'} ≈ {formatCurrency(convertRate(previewPerUsd, 'USD', 'IDR'), 'IDR')}
            </Text>
          </View>
        )}
      </ModalForm>
    </View>
  );
}

const st = StyleSheet.create({
  c: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  addBtn: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
  tabRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
  },
  tabText: { fontSize: 13, fontWeight: '700' },
  scroll: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  card: { borderRadius: BorderRadius.xl, padding: Spacing.lg, borderWidth: 1, marginBottom: Spacing.lg },
  quickChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: BorderRadius.full, borderWidth: 1 },
  pickerLabel: { fontSize: 12, fontWeight: '700', marginTop: 14, marginBottom: 8 },
  curChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  swapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  resultCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  resultVal: { fontSize: 32, fontWeight: '900', color: '#fff', marginTop: 4, letterSpacing: -0.5 },
  rateInfoBox: {
    marginTop: Spacing.md,
    backgroundColor: 'rgba(0,0,0,0.16)',
    borderRadius: BorderRadius.md,
    padding: Spacing.sm + 2,
    gap: 2,
  },
  rateInfoText: { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },
  sectionHeading: { ...Typography.smallBold, marginBottom: Spacing.sm, paddingHorizontal: 2 },
  listCard: { borderRadius: BorderRadius.lg, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md + 2 },
  symBox: { width: 38, height: 38, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  iconAction: { padding: 6 },
  emptyCustom: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
});
