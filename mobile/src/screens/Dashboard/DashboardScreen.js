import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import { colors, spacing, shadow, typography } from '../../theme';

function StatCard({ label, value, sub, color = colors.primary, icon }) {
  return (
    <View style={[styles.statCard, shadow.sm]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.statLabel}>{label.toUpperCase()}</Text>
          <Text style={[styles.statValue, { color }]}>{value}</Text>
          {sub && <Text style={styles.statSub}>{sub}</Text>}
        </View>
        <Text style={{ fontSize: 28 }}>{icon}</Text>
      </View>
    </View>
  );
}

function RefChip({ ref_number }) {
  return (
    <View style={styles.refChip}>
      <Text style={styles.refText}>{ref_number}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch {}
  };

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const fmt = n => `$${Number(n).toLocaleString('en-US')}`;

  if (!data) {
    return <View style={styles.loading}><Text style={{ color: colors.gray400 }}>Loading…</Text></View>;
  }

  const revDiff = data.revenue_this_month - data.revenue_last_month;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good day, {user?.full_name?.split(' ')[0]} 👋</Text>
          <Text style={styles.subGreeting}>Here's your business overview</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>Sign out</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <StatCard label="Active Projects" value={data.active_projects} icon="📁" />
        <StatCard
          label="Pipeline Leads"
          value={data.leads_in_pipeline.count}
          sub={fmt(data.leads_in_pipeline.total_value)}
          icon="🎯"
        />
        <StatCard
          label="Revenue This Month"
          value={fmt(data.revenue_this_month)}
          sub={revDiff >= 0 ? `▲ ${fmt(Math.abs(revDiff))}` : `▼ ${fmt(Math.abs(revDiff))}`}
          color={revDiff >= 0 ? colors.success : colors.danger}
          icon="💰"
        />
        <StatCard
          label="Outstanding"
          value={fmt(data.outstanding_total)}
          icon="⏳"
          color={colors.warning}
        />
        {data.overdue_count > 0 && (
          <StatCard
            label="Overdue Invoices"
            value={data.overdue_count}
            icon="🚨"
            color={colors.danger}
          />
        )}
      </View>

      {data.upcoming_deadlines.length > 0 && (
        <View style={[styles.section, shadow.sm]}>
          <Text style={styles.sectionTitle}>Upcoming Deadlines (7 days)</Text>
          {data.upcoming_deadlines.map((d, i) => (
            <View key={i} style={styles.deadlineRow}>
              <RefChip ref_number={d.ref_number} />
              <Text style={styles.deadlineTitle} numberOfLines={1}>{d.title}</Text>
              <Text style={styles.deadlineDate}>{new Date(d.date).toLocaleDateString()}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={[styles.section, shadow.sm]}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        {data.recent_activity.slice(0, 8).map(a => (
          <View key={a.id} style={styles.activityRow}>
            <View style={{ flex: 1 }}>
              {a.ref_number && <RefChip ref_number={a.ref_number} />}
              <Text style={styles.activityAction}>{a.action}</Text>
            </View>
            <Text style={styles.activityTime}>{new Date(a.created_at).toLocaleDateString()}</Text>
          </View>
        ))}
        {data.recent_activity.length === 0 && (
          <Text style={{ color: colors.gray400, fontSize: 13 }}>No recent activity.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.gray50 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    backgroundColor: colors.primary,
    padding: spacing.lg,
    paddingTop: spacing.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greeting: { fontSize: 20, fontWeight: '700', color: 'white', marginBottom: 2 },
  subGreeting: { fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  logoutBtn: { paddingTop: 4 },
  statsGrid: { padding: spacing.md, gap: 12 },
  statCard: {
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: spacing.md,
  },
  statLabel: { fontSize: 10, fontWeight: '600', color: colors.gray500, letterSpacing: 0.5, marginBottom: 4 },
  statValue: { fontSize: 26, fontWeight: '700', marginBottom: 2 },
  statSub: { fontSize: 11, color: colors.gray400 },
  section: {
    backgroundColor: colors.white,
    borderRadius: 10,
    margin: spacing.md,
    marginTop: 0,
    padding: spacing.md,
  },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: colors.gray700, marginBottom: 12 },
  deadlineRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  deadlineTitle: { flex: 1, fontSize: 12, color: colors.gray700 },
  deadlineDate: { fontSize: 11, color: colors.gray400 },
  activityRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  activityAction: { fontSize: 12, color: colors.gray700, marginTop: 3 },
  activityTime: { fontSize: 10, color: colors.gray400, marginTop: 2 },
  refChip: { backgroundColor: colors.accentLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, alignSelf: 'flex-start', marginBottom: 2 },
  refText: { fontFamily: 'Courier New', fontSize: 10, fontWeight: '700', color: colors.primary },
});
