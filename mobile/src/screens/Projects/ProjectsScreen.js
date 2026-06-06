import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../api/client';
import { colors, spacing, shadow } from '../../theme';

const STATUS_COLORS = {
  Active: colors.success,
  'On Hold': colors.warning,
  Completed: colors.gray400,
  Cancelled: colors.danger,
};

function ProgressBar({ done, total }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <View style={{ marginTop: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
        <Text style={{ fontSize: 10, color: colors.gray500 }}>Progress</Text>
        <Text style={{ fontSize: 10, fontWeight: '700', color: colors.primary }}>{pct}%</Text>
      </View>
      <View style={styles.progressBg}>
        <View style={[styles.progressFill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

function ProjectCard({ project }) {
  const navigation = useNavigation();
  const isOverdue = project.deadline && new Date(project.deadline) < new Date() && project.status === 'Active';

  return (
    <TouchableOpacity
      style={[styles.card, shadow.sm, isOverdue && styles.overdueCard]}
      onPress={() => navigation.navigate('ProjectDetail', { id: project.id })}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
        <View style={styles.refChip}>
          <Text style={styles.refText}>{project.ref_number}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[project.status] + '20' }]}>
          <Text style={[styles.statusText, { color: STATUS_COLORS[project.status] }]}>{project.status}</Text>
        </View>
      </View>
      <Text style={styles.projectName}>{project.name}</Text>
      <Text style={styles.clientName}>{project.client_name || 'No client'}</Text>
      {project.deadline && (
        <Text style={[styles.deadline, isOverdue && { color: colors.danger }]}>
          {isOverdue ? '⚠ Overdue: ' : 'Due: '}{new Date(project.deadline).toLocaleDateString()}
        </Text>
      )}
      <ProgressBar done={Number(project.phase_done)} total={Number(project.phase_total)} />
    </TouchableOpacity>
  );
}

export default function ProjectsScreen() {
  const [projects, setProjects] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  const load = async () => {
    try {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      const res = await api.get(`/projects${params}`);
      setProjects(res.data);
    } catch {}
  };

  useEffect(() => { load(); }, [statusFilter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const statuses = ['', 'Active', 'On Hold', 'Completed', 'Cancelled'];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Projects</Text>
        <Text style={styles.headerSub}>{projects.length} projects</Text>
      </View>

      <View style={styles.filterRow}>
        {statuses.map(s => (
          <TouchableOpacity
            key={s}
            onPress={() => setStatusFilter(s)}
            style={[styles.filterBtn, statusFilter === s && styles.filterBtnActive]}
          >
            <Text style={[styles.filterText, statusFilter === s && styles.filterTextActive]}>
              {s || 'All'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={projects}
        keyExtractor={p => p.id}
        renderItem={({ item }) => <ProjectCard project={item} />}
        contentContainerStyle={{ padding: spacing.md, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 32, marginBottom: 8 }}>📁</Text>
            <Text style={{ color: colors.gray400 }}>No projects found</Text>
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
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  filterRow: { flexDirection: 'row', padding: spacing.sm, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray200, gap: 8 },
  filterBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, borderWidth: 1, borderColor: colors.gray200 },
  filterBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: 12, color: colors.gray500, fontWeight: '500' },
  filterTextActive: { color: 'white' },
  card: { backgroundColor: colors.white, borderRadius: 10, padding: spacing.md },
  overdueCard: { borderLeftWidth: 3, borderLeftColor: colors.danger },
  refChip: { backgroundColor: colors.accentLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, alignSelf: 'flex-start' },
  refText: { fontFamily: 'Courier New', fontSize: 10, fontWeight: '700', color: colors.primary },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  statusText: { fontSize: 10, fontWeight: '700' },
  projectName: { fontSize: 15, fontWeight: '600', color: colors.gray800, marginBottom: 2 },
  clientName: { fontSize: 12, color: colors.gray500, marginBottom: 4 },
  deadline: { fontSize: 11, color: colors.gray400 },
  progressBg: { height: 5, backgroundColor: colors.gray200, borderRadius: 99 },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 99 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
});
