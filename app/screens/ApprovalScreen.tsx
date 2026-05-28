import CustomAlert, { AlertButton, AlertType } from '@/components/CustomAlert';
import { SamajUserAPI } from '@/src/services/API';
import { SamajUserM } from '@/types/SamajUserM';
import { FontAwesome6 } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Modal from 'react-native-modal';

function formatDate(val?: string) {
  if (!val) return '—';
  const d = new Date(val);
  return isNaN(d.getTime()) ? val : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function maskMobile(val?: string) {
  if (!val) return '—';
  return val.length > 4 ? 'XXXXXX' + val.slice(-4) : val;
}

function maskAadhar(val?: string) {
  if (!val) return '—';
  return val.length > 4 ? 'XXXXXXXX' + val.slice(-4) : val;
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value?: string }) {
  return (
    <View style={det.infoRow}>
      <View style={det.infoIcon}>
        <FontAwesome6 name={icon as any} size={12} color="#a78845" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={det.infoLabel}>{label}</Text>
        <Text style={det.infoValue}>{value || '—'}</Text>
      </View>
    </View>
  );
}

export default function ApprovalScreen({ navigation }: any) {
  const [list, setList]           = useState<SamajUserM[]>([]);
  const [loading, setLoading]     = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving]       = useState(false);

  const [detailUser, setDetailUser]       = useState<SamajUserM | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [remark, setRemark]               = useState('');

  const [alertCfg, setAlertCfg] = useState<{
    visible: boolean; type: AlertType; title: string; message: string; buttons?: AlertButton[];
  }>({ visible: false, type: 'info', title: '', message: '' });

  const showAlert = useCallback((type: AlertType, title: string, message: string, buttons?: AlertButton[]) =>
    setAlertCfg({ visible: true, type, title, message, buttons }), []);
  const hideAlert = useCallback(() =>
    setAlertCfg(prev => ({ ...prev, visible: false })), []);

  const fetchList = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const stored = await AsyncStorage.getItem('samaj_user');
      const user = stored ? JSON.parse(stored) : null;
      const sid: string = user?.SamajId || '';
      console.log('[ApprovalScreen] SamajId:', sid, '| user keys:', user ? Object.keys(user) : null);
      if (!sid) { setList([]); return; }
      const data = await SamajUserAPI.getApv(sid);
      console.log('[ApprovalScreen] API response:', JSON.stringify(data));
      setList(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.log('[ApprovalScreen] API error:', err?.response?.status, JSON.stringify(err?.response?.data), err?.message);
      showAlert('error', 'Error', `Failed to load approval requests. (${err?.response?.status ?? err?.message ?? 'network error'})`);
    } finally {
      isRefresh ? setRefreshing(false) : setLoading(false);
    }
  }, [showAlert]);

  useFocusEffect(useCallback(() => { fetchList(); }, [fetchList]));

  const openDetail = (user: SamajUserM) => {
    setDetailUser(user);
    setRemark('');
    setDetailVisible(true);
  };

  const handleApprove = async () => {
    if (!detailUser) return;
    setSaving(true);
    try {
      const payload: SamajUserM = {
        ...detailUser,
        Status: 1,
        ApvBy: detailUser.CreatedBy || '',
        ApvOn: new Date().toISOString(),
        Remark: remark,
      };
      await SamajUserAPI.saveApv(payload);
      setDetailVisible(false);
      showAlert('success', 'Approved', `${detailUser.FullName || detailUser.UserName} approved successfully.`);
      fetchList();
    } catch {
      showAlert('error', 'Error', 'Failed to approve. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async () => {
    if (!detailUser) return;
    setSaving(true);
    try {
      const payload: SamajUserM = {
        ...detailUser,
        Status: 2,
        ApvBy: detailUser.CreatedBy || '',
        ApvOn: new Date().toISOString(),
        Remark: remark,
      };
      await SamajUserAPI.saveApv(payload);
      setDetailVisible(false);
      showAlert('warning', 'Rejected', `${detailUser.FullName || detailUser.UserName} has been rejected.`);
      fetchList();
    } catch {
      showAlert('error', 'Error', 'Failed to reject. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const renderCard = (user: SamajUserM, index: number) => {
    const initial = (user.FullName || user.UserName || '?').charAt(0).toUpperCase();
    return (
      <TouchableOpacity
        key={user.Id || String(index)}
        style={styles.card}
        onPress={() => openDetail(user)}
        activeOpacity={0.82}
      >
        <View style={styles.cardTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.fullName}>{user.FullName || '—'}</Text>
            <View style={styles.detailRow}>
              <FontAwesome6 name="at" size={10} color="#a78845" />
              <Text style={styles.detailText}>{user.UserName || '—'}</Text>
            </View>
            {user.MobileNo ? (
              <View style={styles.detailRow}>
                <FontAwesome6 name="phone" size={10} color="#888" />
                <Text style={styles.detailText}>{maskMobile(user.MobileNo)}</Text>
              </View>
            ) : null}
            {user.City ? (
              <View style={styles.detailRow}>
                <FontAwesome6 name="location-dot" size={10} color="#888" />
                <Text style={styles.detailText}>{user.City}</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.cardRight}>
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingText}>Pending</Text>
            </View>
            <FontAwesome6 name="chevron-right" size={12} color="#c0a060" style={{ marginTop: 8 }} />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={styles.container}>
      <StatusBar backgroundColor="#7b1c1c" barStyle="light-content" />

      <View style={styles.header}>
        <View style={styles.headerBg}>
          {[...Array(5)].map((_, i) => (
            <Text key={i} style={[styles.patternChar, { opacity: 0.06 + i * 0.012, fontSize: 20 + i * 4 }]}>ॐ</Text>
          ))}
        </View>
        <View style={styles.goldBand}>
          {[...Array(16)].map((_, i) => <View key={i} style={styles.bandDot} />)}
        </View>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.openDrawer()} activeOpacity={0.7}>
            <FontAwesome6 name="bars" size={18} color="#ffd700" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>✅  Approvals</Text>
            <Text style={styles.headerSub}>Pending member requests</Text>
          </View>
          <View style={[styles.iconBtn, { backgroundColor: 'transparent' }]} />
        </View>
        <View style={styles.goldBand}>
          {[...Array(16)].map((_, i) => <View key={i} style={styles.bandDot} />)}
        </View>
      </View>

      {!loading && (
        <View style={styles.countRow}>
          <FontAwesome6 name="hourglass-half" size={11} color="#a78845" />
          <Text style={styles.countText}>
            {list.length} request{list.length !== 1 ? 's' : ''} pending
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#7b1c1c" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={list.length === 0 ? styles.centerFlex : styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchList(true)}
              colors={['#7b1c1c']}
              tintColor="#7b1c1c"
            />
          }
        >
          {list.length === 0 ? (
            <View style={styles.emptyWrap}>
              <FontAwesome6 name="circle-check" size={52} color="#e8d5b0" />
              <Text style={styles.emptyTitle}>All clear!</Text>
              <Text style={styles.emptyText}>No pending approvals</Text>
            </View>
          ) : (
            list.map(renderCard)
          )}
        </ScrollView>
      )}

      <Modal
        isVisible={detailVisible}
        onBackdropPress={() => { if (!saving) setDetailVisible(false); }}
        animationIn="slideInUp"
        animationOut="slideOutDown"
        backdropOpacity={0.55}
        style={{ justifyContent: 'flex-end', margin: 0 }}
        useNativeDriverForBackdrop
      >
        <View style={det.sheet}>
          <View style={det.handle} />

          <View style={det.sheetHeader}>
            <View style={det.goldBand}>
              {[...Array(14)].map((_, i) => <View key={i} style={det.bandDot} />)}
            </View>
            <View style={det.sheetTitleRow}>
              <View style={det.sheetAvatar}>
                <Text style={det.sheetAvatarText}>
                  {(detailUser?.FullName || detailUser?.UserName || '?').charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={det.sheetName}>{detailUser?.FullName || '—'}</Text>
                <Text style={det.sheetUser}>@{detailUser?.UserName || '—'}</Text>
              </View>
              <TouchableOpacity onPress={() => !saving && setDetailVisible(false)} style={det.closeBtn}>
                <FontAwesome6 name="xmark" size={15} color="#7b1c1c" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            style={{ flexGrow: 0 }}
            contentContainerStyle={det.body}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={det.pendingRow}>
              <View style={det.pendingBadge}>
                <FontAwesome6 name="hourglass-half" size={10} color="#c0890a" />
                <Text style={det.pendingText}>Pending Approval</Text>
              </View>
            </View>

            <View style={det.sectionHeader}>
              <View style={det.sectionIcon}>
                <FontAwesome6 name="user" size={11} color="#fff" />
              </View>
              <Text style={det.sectionTitle}>Personal Info</Text>
              <View style={det.sectionLine} />
            </View>

            <InfoRow icon="id-card"        label="Full Name"      value={detailUser?.FullName} />
            <InfoRow icon="at"             label="Username"       value={detailUser?.UserName} />
            <InfoRow icon="envelope"       label="Email"          value={detailUser?.Email} />
            <InfoRow icon="phone"          label="Mobile"         value={detailUser?.MobileNo} />
            <InfoRow icon="venus-mars"     label="Gender"         value={detailUser?.Gender} />
            <InfoRow icon="cake-candles"   label="Date of Birth"  value={formatDate(detailUser?.Dob)} />
            <InfoRow icon="heart"          label="Marital Status" value={detailUser?.MartialStatus} />

            <View style={[det.sectionHeader, { marginTop: 6 }]}>
              <View style={[det.sectionIcon, { backgroundColor: '#1e3a8a' }]}>
                <FontAwesome6 name="briefcase" size={11} color="#fff" />
              </View>
              <Text style={det.sectionTitle}>Professional</Text>
              <View style={det.sectionLine} />
            </View>

            <InfoRow icon="briefcase"    label="Profession" value={detailUser?.Profession} />
            <InfoRow icon="graduation-cap" label="Education" value={detailUser?.Education} />

            <View style={[det.sectionHeader, { marginTop: 6 }]}>
              <View style={[det.sectionIcon, { backgroundColor: '#15803d' }]}>
                <FontAwesome6 name="location-dot" size={11} color="#fff" />
              </View>
              <Text style={det.sectionTitle}>Location</Text>
              <View style={det.sectionLine} />
            </View>

            <InfoRow icon="city"         label="City"    value={detailUser?.City} />
            <InfoRow icon="map"          label="State"   value={detailUser?.State} />
            <InfoRow icon="house"        label="Address" value={detailUser?.Address} />

            <View style={[det.sectionHeader, { marginTop: 6 }]}>
              <View style={[det.sectionIcon, { backgroundColor: '#6b21a8' }]}>
                <FontAwesome6 name="calendar-days" size={11} color="#fff" />
              </View>
              <Text style={det.sectionTitle}>Registration</Text>
              <View style={det.sectionLine} />
            </View>

            <InfoRow icon="users"          label="Samaj"       value={detailUser?.SamajName} />
            <InfoRow icon="calendar-plus"  label="Registered On" value={formatDate(detailUser?.CreatedOn)} />

            <View style={det.ornRow}>
              <View style={det.ornLine} />
              <Text style={det.ornChar}>❖</Text>
              <View style={det.ornLine} />
            </View>

            <Text style={det.remarkLabel}>Remark</Text>
            <View style={det.remarkBox}>
              <FontAwesome6 name="pen" size={13} color="#a78845" style={{ marginTop: 2 }} />
              <TextInput
                style={det.remarkInput}
                placeholder="Enter remark before approving..."
                placeholderTextColor="#b8a882"
                value={remark}
                onChangeText={setRemark}
                selectionColor="#c0392b"
                multiline
                textAlignVertical="top"
              />
            </View>

            <View style={det.btnRow}>
              <TouchableOpacity
                style={det.cancelBtn}
                onPress={() => setDetailVisible(false)}
                disabled={saving}
                activeOpacity={0.8}
              >
                <Text style={det.cancelBtnText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[det.rejectBtn, saving && { opacity: 0.6 }]}
                onPress={handleReject}
                disabled={saving}
                activeOpacity={0.8}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <FontAwesome6 name="circle-xmark" size={15} color="#fff" />
                    <Text style={det.rejectBtnText}>Reject</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[det.approveBtn, saving && { opacity: 0.6 }]}
                onPress={handleApprove}
                disabled={saving}
                activeOpacity={0.8}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <FontAwesome6 name="circle-check" size={15} color="#fff" />
                    <Text style={det.approveBtnText}>Approve</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View style={det.footer}>
              <View style={det.ornLine} />
              <Text style={{ fontSize: 16, marginHorizontal: 10 }}>🪷</Text>
              <View style={det.ornLine} />
            </View>
          </ScrollView>
        </View>
      </Modal>

      <CustomAlert
        visible={alertCfg.visible}
        type={alertCfg.type}
        title={alertCfg.title}
        message={alertCfg.message}
        buttons={alertCfg.buttons}
        onClose={hideAlert}
      />
    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fdf8f0' },

  header: { backgroundColor: '#7b1c1c', overflow: 'hidden' },
  headerBg: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', alignItems: 'center',
  },
  patternChar: { color: '#fff', fontFamily: 'serif' },
  goldBand: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 4, paddingVertical: 7, backgroundColor: 'rgba(0,0,0,0.18)', width: '100%',
  },
  bandDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#ffd700', opacity: 0.65 },
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center',
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#ffd700', letterSpacing: 1.2, fontFamily: 'serif' },
  headerSub: { fontSize: 11, color: 'rgba(255,255,255,0.65)', letterSpacing: 0.8, marginTop: 2 },

  countRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: '#fdf3e3', borderBottomWidth: 1, borderColor: '#f0e0c0',
  },
  countText: { fontSize: 12, color: '#a78845', fontWeight: '600' },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  centerFlex: { flexGrow: 1 },
  emptyWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingVertical: 60 },
  loadingText: { color: '#7b1c1c', fontSize: 13, marginTop: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#c0a060', fontFamily: 'serif' },
  emptyText: { fontSize: 13, color: '#b8a882' },

  listContent: { padding: 14, gap: 12 },

  card: {
    backgroundColor: '#fff', borderRadius: 16,
    borderWidth: 1.5, borderColor: '#f0e0c0', overflow: 'hidden',
    elevation: 3, shadowColor: '#7b1c1c', shadowOpacity: 0.08, shadowRadius: 8,
  },
  cardTop: { flexDirection: 'row', padding: 14, alignItems: 'center' },
  avatar: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: '#7b1c1c', justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  avatarText: { color: '#ffd700', fontSize: 20, fontWeight: '800', fontFamily: 'serif' },
  cardInfo: { flex: 1 },
  fullName: { fontSize: 15, fontWeight: '800', color: '#3d2008', fontFamily: 'serif', marginBottom: 4 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 2 },
  detailText: { fontSize: 12, color: '#7a6040' },
  cardRight: { alignItems: 'flex-end', gap: 4 },
  pendingBadge: {
    backgroundColor: '#fff7e6', borderRadius: 10, borderWidth: 1, borderColor: '#f0c060',
    paddingHorizontal: 8, paddingVertical: 3,
  },
  pendingText: { fontSize: 10, color: '#c0890a', fontWeight: '700' },
});

const det = StyleSheet.create({
  sheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    maxHeight: '92%', overflow: 'hidden',
    borderWidth: 1.5, borderColor: 'rgba(192,160,96,0.2)',
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: '#e8d5b0', alignSelf: 'center', marginTop: 10, marginBottom: 0,
  },

  sheetHeader: { overflow: 'hidden' },
  goldBand: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 4, paddingVertical: 8, backgroundColor: '#7b1c1c', marginTop: 6,
  },
  bandDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#ffd700', opacity: 0.65 },
  sheetTitleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: '#fdf6e3', borderBottomWidth: 1, borderColor: '#e8d5b0',
  },
  sheetAvatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: '#7b1c1c', justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: 'rgba(255,215,0,0.5)',
  },
  sheetAvatarText: { color: '#ffd700', fontSize: 20, fontWeight: '800', fontFamily: 'serif' },
  sheetName: { fontSize: 16, fontWeight: '800', color: '#3d2008', fontFamily: 'serif' },
  sheetUser: { fontSize: 12, color: '#a78845', marginTop: 2 },
  closeBtn: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: 'rgba(123,28,28,0.1)', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(123,28,28,0.2)',
  },

  body: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },

  pendingRow: { alignItems: 'flex-start', marginBottom: 12 },
  pendingBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#fff7e6', borderRadius: 12, borderWidth: 1, borderColor: '#f0c060',
    paddingHorizontal: 12, paddingVertical: 5,
  },
  pendingText: { fontSize: 11, color: '#c0890a', fontWeight: '700' },

  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8,
  },
  sectionIcon: {
    width: 24, height: 24, borderRadius: 7,
    backgroundColor: '#7b1c1c', justifyContent: 'center', alignItems: 'center',
  },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: '#7b1c1c', letterSpacing: 1, textTransform: 'uppercase' },
  sectionLine: { flex: 1, height: 1, backgroundColor: '#e8d5b0' },

  infoRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    paddingVertical: 8, borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  infoIcon: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: '#fdf6e3', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: '#e8d5b0',
  },
  infoLabel: { fontSize: 10, color: '#a78845', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  infoValue: { fontSize: 14, color: '#3d2008', fontWeight: '600', marginTop: 2 },

  ornRow: {
    flexDirection: 'row', alignItems: 'center',
    marginVertical: 14,
  },
  ornLine: { flex: 1, height: 1, backgroundColor: '#e8d5b0' },
  ornChar: { color: '#d4aa70', fontSize: 13, marginHorizontal: 8 },

  remarkLabel: { fontSize: 11, fontWeight: '700', color: '#7b5c2e', marginBottom: 6, letterSpacing: 0.4, textTransform: 'uppercase' },
  remarkBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    borderWidth: 1.5, borderColor: '#e8d5b0', borderRadius: 14,
    backgroundColor: '#fffdf8', paddingHorizontal: 12, paddingVertical: 10,
    marginBottom: 16,
  },
  remarkInput: { flex: 1, fontSize: 14, color: '#3d2008', minHeight: 52, textAlignVertical: 'top' },

  btnRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  cancelBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 14,
    backgroundColor: '#f5ead0', borderWidth: 1.5, borderColor: '#e8d5b0', alignItems: 'center',
  },
  cancelBtnText: { fontSize: 13, fontWeight: '700', color: '#7b5c2e' },
  rejectBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 13, borderRadius: 14,
    backgroundColor: '#c0392b', elevation: 3,
  },
  rejectBtnText: { fontSize: 13, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  approveBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 13, borderRadius: 14,
    backgroundColor: '#15803d', elevation: 3,
  },
  approveBtnText: { fontSize: 13, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },

  footer: {
    flexDirection: 'row', alignItems: 'center', marginTop: 6, marginBottom: 8,
  },
});
