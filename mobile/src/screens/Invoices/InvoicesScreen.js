import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../api/client';
import { colors, spacing, shadow } from '../../theme';

const STATUS_COLORS = {
  Draft: colors.gray400,
  Sent: colors.accent,
  'Partially Paid': colors.warning,
  Paid: colors.success,
  Overdue: colors.danger,
};

function InvoiceCard({ invoice }) {
  const navigation = useNavigation();
  const isOverdue = invoice.status === 'Overdue';
  const balance = Number(invoice.total) - Number(invoice.amount_paid);

  return (
    <TouchableOpacity
      style={[styles.card, shadow.sm, isOverdue && styles.overdueCard]}
      onPress={() => navigation.navigate('InvoiceDetail', { id: invoice.id })}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <View style={styles.refChip}>
          <Text style={styles.refText}>{invoice.ref_number}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[invoice.status] + '20' }]}>
          <Text style={[styles.statusText, { color: STATUS_COLORS[invoice.status] }]}>{invoice.status}</Text>
        </View>
      </View>

      <Text style={styles.clientName}>{invoice.client_name}</Text>
      {invoice.project_ref && (
        <View style={[styles.refChip, { marginBottom: 6 }]}>
          <Text style={styles.refText}>{invoice.project_ref}</Text>
        </View>
      )}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        <View>
          <Text style={{ fontSize: 10, color: colors.gray500 }}>TOTAL</Text>
          <Text style={styles.amount}>${Number(invoice.total).toLocaleString()}</Text>
        </View>
        {balance > 0 && (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 10, color: colors.gray500 }}>BALANCE DUE</Text>
            <Text style={[styles.amount, { color: isOverdue ? colors.danger : colors.warning }]}>${balance.toFixed(2)}</Text>
          </View>
        )}
        {invoice.due_date && (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 10, color: colors.gray500 }}>DUE DATE</Text>
            <Text style={{ fontSize: 12, color: isOverdue ? colors.danger : colors.gray600, fontWeight: '500' }}>
              {new Date(invoice.due_date).toLocaleDateString()}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function InvoicesScreen() {
  const [invoices, setInvoices] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  const load = async () => {
    try {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      const res = await api.get(`/invoices${params}`);
      setInvoices(res.data);
    } catch {}
  };

  useEffect(() => { load(); }, [statusFilter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const outstanding = invoices
    .filter(i => ['Sent', 'Partially Paid', 'Overdue'].includes(i.status))
    .reduce((s, i) => s + (Number(i.total) - Number(i.amount_paid)), 0);

  const overdue = invoices.filter(i => i.status === 'Overdue').length;
  const statuses = ['', 'Draft', 'Sent', 'Partially Paid', 'Paid', 'Overdue'];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Invoices</Text>
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
          <View>
            <Text style={styles.headerStatLabel}>OUTSTANDING</Text>
            <Text style={styles.headerStatValue}>${outstanding.toLocaleString()}</Text>
          </View>
          {overdue > 0 && (
            <View>
              <Text style={styles.headerStatLabel}>OVERDUE</Text>
              <Text style={[styles.headerStatValue, { color: '#ff8080' }]}>{overdue}</Text>
            </View>
          )}
        </View>
      </View>

      <FlatList
        data={invoices}
        keyExtractor={i => i.id}
        renderItem={({ item }) => <InvoiceCard invoice={item} />}
        contentContainerStyle={{ padding: spacing.md, gap: 12 }}
        ListHeaderComponent={
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            {statuses.map(s => (
              <TouchableOpacity
                key={s}
                onPress={() => setStatusFilter(s)}
                style={[styles.filterBtn, statusFilter === s && styles.filterBtnActive]}
              >
                <Text style={[styles.filterText, statusFilter === s && styles.filterTextActive]}>{s || 'All'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 32, marginBottom: 8 }}>🧾</Text>
            <Text style={{ color: colors.gray400 }}>No invoices found</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.gray50 },
  header: { backgroundColor: colors.primary, padding: spacing.md, paddingTop: spacing.lg },
  headerTitle: { fontSize: 18, fontWeight: '700', color: 'white' },
  headerStatLabel: { fontSize: 9, color: 'rgba(255,255,255,0.6)', fontWeight: '600', letterSpacing: 0.5 },
  headerStatValue: { fontSize: 16, fontWeight: '700', color: 'white' },
  filterBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, borderWidth: 1, borderColor: colors.gray200, backgroundColor: colors.white },
  filterBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: 11, color: colors.gray500, fontWeight: '500' },
  filterTextActive: { color: 'white' },
  card: { backgroundColor: colors.white, borderRadius: 10, padding: spacing.md },
  overdueCard: { borderLeftWidth: 3, borderLeftColor: colors.danger },
  refChip: { backgroundColor: colors.accentLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, alignSelf: 'flex-start', marginBottom: 2 },
  refText: { fontFamily: 'Courier New', fontSize: 10, fontWeight: '700', color: colors.primary },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  statusText: { fontSize: 10, fontWeight: '700' },
  clientName: { fontSize: 14, fontWeight: '600', color: colors.gray800, marginBottom: 2 },
  amount: { fontSize: 16, fontWeight: '700', color: colors.primary },
  empty: { alignItems: 'center', paddingTop: 60 },
});
