import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, Alert } from 'react-native';
import api from '../../api/client';
import { colors, spacing, shadow, radius } from '../../theme';

const STAGES = ['New Lead', 'Proposal Sent', 'Negotiating', 'Won', 'Lost'];

const STAGE_COLORS = {
  'New Lead': colors.accent,
  'Proposal Sent': colors.warning,
  'Negotiating': '#6c63ff',
  'Won': colors.success,
  'Lost': colors.danger,
};

function LeadCard({ lead }) {
  const isStale = lead.days_in_stage >= 7 && !['Won', 'Lost'].includes(lead.stage);
  return (
    <View style={[styles.leadCard, isStale && styles.staleCard, shadow.sm]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <View style={styles.refChip}>
          <Text style={styles.refText}>{lead.ref_number}</Text>
        </View>
        {isStale && <Text style={{ fontSize: 10, color: colors.warning, fontWeight: '600' }}>⚠ {lead.days_in_stage}d</Text>}
      </View>
      <Text style={styles.leadTitle}>{lead.project_name}</Text>
      <Text style={styles.leadClient}>{lead.client_name || 'No client'}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Text style={styles.leadValue}>${Number(lead.value).toLocaleString()}</Text>
        <Text style={styles.leadDays}>{lead.days_in_stage}d in stage</Text>
      </View>
    </View>
  );
}

export default function LeadsScreen() {
  const [leads, setLeads] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStage, setSelectedStage] = useState('New Lead');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/leads');
      setLeads(res.data);
    } catch {}
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const stageLeads = leads.filter(l => l.stage === selectedStage);
  const pipelineValue = leads
    .filter(l => !['Won', 'Lost'].includes(l.stage))
    .reduce((s, l) => s + Number(l.value || 0), 0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Leads Pipeline</Text>
        <Text style={styles.headerSub}>${pipelineValue.toLocaleString()} pipeline value</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stageTabs} contentContainerStyle={{ paddingHorizontal: spacing.md }}>
        {STAGES.map(stage => {
          const count = leads.filter(l => l.stage === stage).length;
          return (
            <TouchableOpacity
              key={stage}
              onPress={() => setSelectedStage(stage)}
              style={[styles.stageTab, { borderBottomColor: selectedStage === stage ? STAGE_COLORS[stage] : 'transparent' }]}
            >
              <Text style={[styles.stageTabText, { color: selectedStage === stage ? STAGE_COLORS[stage] : colors.gray500 }]}>
                {stage}
              </Text>
              <View style={[styles.stageBadge, { backgroundColor: STAGE_COLORS[stage] }]}>
                <Text style={styles.stageBadgeText}>{count}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.md, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {stageLeads.length === 0 && (
          <View style={styles.empty}>
            <Text style={{ fontSize: 32, marginBottom: 8 }}>🎯</Text>
            <Text style={{ color: colors.gray400, textAlign: 'center' }}>No leads in {selectedStage}</Text>
          </View>
        )}
        {stageLeads.map(lead => <LeadCard key={lead.id} lead={lead} />)}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.gray50 },
  header: { backgroundColor: colors.primary, padding: spacing.md, paddingTop: spacing.lg },
  headerTitle: { fontSize: 18, fontWeight: '700', color: 'white' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  stageTabs: { backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  stageTab: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 2,
  },
  stageTabText: { fontSize: 12, fontWeight: '600' },
  stageBadge: { borderRadius: 99, paddingHorizontal: 6, paddingVertical: 1 },
  stageBadgeText: { color: 'white', fontSize: 10, fontWeight: '700' },
  leadCard: {
    backgroundColor: colors.white, borderRadius: 10,
    padding: spacing.md, marginBottom: 0,
  },
  staleCard: { borderLeftWidth: 3, borderLeftColor: colors.warning },
  refChip: { backgroundColor: colors.accentLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, alignSelf: 'flex-start' },
  refText: { fontFamily: 'Courier New', fontSize: 10, fontWeight: '700', color: colors.primary },
  leadTitle: { fontSize: 14, fontWeight: '600', color: colors.gray800, marginBottom: 2 },
  leadClient: { fontSize: 12, color: colors.gray500 },
  leadValue: { fontSize: 14, fontWeight: '700', color: colors.primary },
  leadDays: { fontSize: 11, color: colors.gray400 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
});
