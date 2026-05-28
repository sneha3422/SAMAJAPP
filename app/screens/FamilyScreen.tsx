import CustomAlert, { AlertButton, AlertType } from '@/components/CustomAlert';
import { API, SamajFamilyAPI } from '@/src/services/API';
import { buildImgUrl } from '@/src/utils/imageUtils';
import { SamajFamilyM } from '@/types/SamajFamilyM';
import { FontAwesome6 } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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

const RELATIONS = [
  'Father',
  'Mother',
  'Brother',
  'Sister',
  'Husband',
  'Wife',
  'Son',
  'Daughter',
  'Jiju',
  'Bhabhi',
  'Damad',
  'Bahu',
  'GrandFather',
  'GrandMother',
  'GrandSon',
  'GrandDaughter',
  'Nephew',
  'Niece',
];
const GENDERS     = ['Male', 'Female', 'Other'];
const MARITALS    = ['Single', 'Married', 'Divorced', 'Widowed'];
const PROFESSIONS = ['Business', 'Service', 'Agriculture', 'Doctor', 'Engineer', 'Teacher', 'Lawyer', 'Homemaker', 'Student', 'Other', 'None'];
const EDUCATIONS  = ['Primary', 'Secondary', 'Higher Secondary', 'Graduate', 'Post Graduate', 'PhD', 'Other','None'];


const RELATION_TIER: Record<string, number> = {
  GrandFather: -2,
  GrandMother: -2,

  Father: -1,
  Mother: -1,

  Brother: 0,
  Sister: 0,
  Husband: 0,
  Wife: 0,
  Jiju: 0,
  Bhabhi: 0,

  Son: 1,
  Daughter: 1,
  Damad: 1,
  Bahu: 1,

  GrandSon: 2,
  GrandDaughter: 2,

  Nephew: 2,
  Niece: 2,
};
const TIER_META: Record<number, { label: string; color: string }> = {
  [-2]: { label: 'Grandparents',      color: '#7b1c1c' },
  [-1]: { label: 'Parents & Elders',  color: '#b5830a' },
  [0]:  { label: 'Spouse & Siblings', color: '#1a6b3c' },
  [1]:  { label: 'Children',          color: '#1e3a8a' },
  [2]:  { label: 'Nephew / Niece',    color: '#6b21a8' },
  [3]:  { label: 'Others',            color: '#555'    },
};

const BLANK: Omit<SamajFamilyM, 'Id' | 'UserId'> = {
  FullName: '', Relation: '', Gender: '', Dob: '',
  Profession: '', Education: '', MartialStatus: '', Image: '', Status: 1,
  MobileNo: '', AadharNo: '',
};

function formatDob(dob?: string) {
  if (!dob) return '';
  const d = new Date(dob);
  return isNaN(d.getTime()) ? dob : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function TreeNode({ member, color }: {
  member: SamajFamilyM; color: string;
}) {
  const initial = (member.FullName ?? '?').charAt(0).toUpperCase();
  const imgUrl  = buildImgUrl(member.Image);
  return (
    <View style={nodeS.wrap}>
      <View style={[nodeS.avatarRing, { borderColor: color }]}>
        {imgUrl
          ? <Image source={{ uri: imgUrl }} style={nodeS.avatarImg} resizeMode="cover" />
          : <View style={[nodeS.avatarFb, { backgroundColor: color + '22' }]}>
              <Text style={[nodeS.initial, { color }]}>{initial}</Text>
            </View>
        }
      </View>
      <Text style={nodeS.name} numberOfLines={2}>{member.FullName}</Text>
      <View style={[nodeS.badge, { backgroundColor: color + '18', borderColor: color + '40' }]}>
        <Text style={[nodeS.badgeText, { color }]}>{member.Relation}</Text>
      </View>
      {member.Dob ? <Text style={nodeS.dob}>{formatDob(member.Dob)}</Text> : null}
    </View>
  );
}

function SelfNode({ name, imgUrl }: { name: string; imgUrl: string | null }) {
  const initial = name.charAt(0).toUpperCase();
  return (
    <View style={nodeS.selfWrap}>
      <View style={nodeS.selfBadge}><Text style={nodeS.selfBadgeText}>YOU</Text></View>
      <View style={nodeS.selfRing}>
        {imgUrl
          ? <Image source={{ uri: imgUrl }} style={nodeS.selfImg} resizeMode="cover" />
          : <View style={nodeS.selfFb}>
              <Text style={nodeS.selfInitial}>{initial}</Text>
            </View>
        }
      </View>
      <Text style={nodeS.selfName} numberOfLines={2}>{name}</Text>
    </View>
  );
}

const HLine = ({ color }: { color: string }) => (
  <View style={{ justifyContent: 'flex-start', paddingTop: 28 }}>
    <View style={{ width: 18, height: 2, backgroundColor: color + '70' }} />
  </View>
);

const VConnector = ({ color }: { color: string }) => (
  <View style={{ alignItems: 'center', height: 32 }}>
    <View style={{ width: 2, flex: 1, backgroundColor: color + '60' }} />
    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color + '60', marginTop: -4 }} />
  </View>
);

function TierRow({ members, color, label }: {
  members: SamajFamilyM[]; color: string; label: string;
}) {
  return (
    <View style={treeS.tierSection}>
      <View style={[treeS.tierLabelRow, { borderColor: color + '40' }]}>
        <View style={[treeS.tierDot, { backgroundColor: color }]} />
        <Text style={[treeS.tierLabel, { color }]}>{label}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={treeS.tierNodes}>
        {members.map((m, i) => (
          <React.Fragment key={m.Id ?? i}>
            {i > 0 && <HLine color={color} />}
            <TreeNode member={m} color={color} />
          </React.Fragment>
        ))}
      </ScrollView>
    </View>
  );
}

function SelfRow({ siblings, self, spouse }: {
  siblings: SamajFamilyM[]; self: { name: string; imgUrl: string | null }; spouse: SamajFamilyM[];
}) {
  const siblingsColor = '#1a6b3c';
  const spouseColor   = '#c0392b';
  const hasSiblings   = siblings.length > 0;
  const { pairs, singles } = pairRelations(siblings);
  const hasSpouse     = spouse.length > 0;
  return (
    <View style={treeS.selfSection}>
      {(hasSiblings || hasSpouse) && (
        <View style={[treeS.tierLabelRow, { borderColor: '#1a6b3c40' }]}>
          <View style={[treeS.tierDot, { backgroundColor: '#1a6b3c' }]} />
          <Text style={[treeS.tierLabel, { color: '#1a6b3c' }]}>Your Generation</Text>
        </View>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={treeS.tierNodes}>
        <SelfNode name={self.name} imgUrl={self.imgUrl} />
        {spouse.map((m, i) => (
          <React.Fragment key={m.Id ?? i}>
            <HLine color={spouseColor} />
            <TreeNode member={m} color={spouseColor} />
          </React.Fragment>
        ))}
        {singles.map((m, i) => (
          <React.Fragment key={m.Id ?? i}>
            <HLine color={siblingsColor} />
            <TreeNode member={m} color={siblingsColor} />
          </React.Fragment>
        ))}
        {pairs.map((pair, i) => (
          <React.Fragment key={i}>
            <HLine color={siblingsColor} />
            <TreeNode member={pair[0]} color={siblingsColor} />
            <HLine color={siblingsColor} />
            <TreeNode member={pair[1]} color="#c0392b" />
          </React.Fragment>
        ))}
      </ScrollView>
    </View>
  );
}
const pairRelations = (members: SamajFamilyM[]) => {
  const used: Record<string, boolean> = {};
  const pairs: SamajFamilyM[][] = [];
  const singles: SamajFamilyM[] = [];

  members.forEach(m => {
    if (used[m.Id]) return;

    if (m.Relation === 'Sister') {
      const jiju = members.find(x => x.Relation === 'Jiju' && !used[x.Id]);
      if (jiju) {
        used[m.Id] = true;
        used[jiju.Id] = true;
        pairs.push([m, jiju]);
        return;
      }
    }

    if (m.Relation === 'Brother') {
      const bhabhi = members.find(x => x.Relation === 'Bhabhi' && !used[x.Id]);
      if (bhabhi) {
        used[m.Id] = true;
        used[bhabhi.Id] = true;
        pairs.push([m, bhabhi]);
        return;
      }
    }

    used[m.Id] = true;
    singles.push(m);
  });

  return { pairs, singles };
};
function FamilyTreeView({ members, userName, userImgUrl, refreshing, onRefresh }: {
  members: SamajFamilyM[]; userName: string; userImgUrl: string | null;
  refreshing: boolean; onRefresh: () => void;
}) {
  const byTier = (tier: number) => members.filter(m => RELATION_TIER[m.Relation ?? 'Other'] === tier);

  const grandparents = byTier(-2);
  const parents      = byTier(-1);
  const sameGen      = byTier(0);
  const siblings     = sameGen.filter(m => m.Relation !== 'Spouse');
  const spouse       = sameGen.filter(m => m.Relation === 'Spouse');
  const children     = byTier(1);
  const juniors      = byTier(2);
  const others       = byTier(3);

  const hasAbove = grandparents.length > 0 || parents.length > 0;
  const hasBelow = children.length > 0 || juniors.length > 0 || others.length > 0;

  return (
    <ScrollView
      contentContainerStyle={treeS.treeContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7b1c1c']} tintColor="#7b1c1c" />
      }
    >
      {grandparents.length > 0 && (
        <TierRow members={grandparents} color={TIER_META[-2].color} label={TIER_META[-2].label} />
      )}
      {grandparents.length > 0 && parents.length > 0 && <VConnector color={TIER_META[-1].color} />}

      {parents.length > 0 && (
        <TierRow members={parents} color={TIER_META[-1].color} label={TIER_META[-1].label} />
      )}
      {hasAbove && <VConnector color="#7b1c1c" />}

      <SelfRow siblings={siblings} self={{ name: userName, imgUrl: userImgUrl }} spouse={spouse} />

      {children.length > 0 && <VConnector color={TIER_META[1].color} />}
      {children.length > 0 && (
        <TierRow members={children} color={TIER_META[1].color} label={TIER_META[1].label} />
      )}

      {juniors.length > 0 && <VConnector color={TIER_META[2].color} />}
      {juniors.length > 0 && (
        <TierRow members={juniors} color={TIER_META[2].color} label={TIER_META[2].label} />
      )}

      {others.length > 0 && <VConnector color={TIER_META[3].color} />}
      {others.length > 0 && (
        <TierRow members={others} color={TIER_META[3].color} label={TIER_META[3].label} />
      )}

      {!hasAbove && !hasBelow && siblings.length === 0 && spouse.length === 0 && (
        <View style={treeS.onlySelf}>
          <Text style={treeS.onlySelfText}>Tap + to add family members</Text>
        </View>
      )}

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

function PickerRow({ label, options, value, onChange, color = '#7b1c1c' }: {
  label: string; options: string[]; value: string; onChange: (v: string) => void; color?: string;
}) {
  return (
    <View style={formS.pickerWrap}>
      <Text style={formS.fieldLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
        {options.map(opt => {
          const active = value === opt;
          return (
            <TouchableOpacity key={opt} onPress={() => onChange(opt)}
              style={[formS.chip, active && { backgroundColor: color, borderColor: color }]} activeOpacity={0.75}>
              <Text style={[formS.chipText, active && { color: '#fff' }]}>{opt}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function FamilyScreen({ navigation }: any) {
  const [members, setMembers]     = useState<SamajFamilyM[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving]       = useState(false);
  const [userId, setUserId]       = useState('');
  const [userName, setUserName]   = useState('');
  const [userImgUrl, setUserImgUrl] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm]           = useState<Omit<SamajFamilyM, 'Id' | 'UserId'>>(BLANK);
  const [showDate, setShowDate]   = useState(false);
  const [localImage, setLocalImage]     = useState<string | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);

  const [alertCfg, setAlertCfg] = useState<{
    visible: boolean; type: AlertType; title: string; message: string; buttons?: AlertButton[];
  }>({ visible: false, type: 'info', title: '', message: '' });

  const showAlert = useCallback((type: AlertType, title: string, message: string, buttons?: AlertButton[]) =>
    setAlertCfg({ visible: true, type, title, message, buttons }), []);
  const hideAlert = useCallback(() => setAlertCfg(p => ({ ...p, visible: false })), []);
  const set = useCallback(<K extends keyof typeof BLANK>(k: K, v: (typeof BLANK)[K]) =>
    setForm(p => ({ ...p, [k]: v })), []);

  const requestPermission = async (type: 'camera' | 'gallery') => {
    const perm = type === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { showAlert('warning', 'Permission Required', 'Please allow access to continue.'); return false; }
    return true;
  };
  const pickImage = async (type: 'camera' | 'gallery') => {
    setPickerVisible(false);
    if (!await requestPermission(type)) return;
    const r = type === 'camera'
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!r.canceled) setLocalImage(r.assets[0].uri);
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const stored = await AsyncStorage.getItem('samaj_user');
      const user   = stored ? JSON.parse(stored) : {};
      const uid: string = user.Id ?? user.UserId ?? user.id ?? user.userId ?? '';
      setUserId(uid);
      setUserName(user.FullName ?? user.UserName ?? 'Member');
      setUserImgUrl(buildImgUrl(user.Image));

      const raw = await SamajFamilyAPI.getAll();
      let list: SamajFamilyM[] = Array.isArray(raw) ? raw
        : Array.isArray((raw as any)?.data)   ? (raw as any).data
        : Array.isArray((raw as any)?.result)  ? (raw as any).result
        : Array.isArray((raw as any)?.Data)    ? (raw as any).Data
        : [];

      if (uid) {
        const lo = uid.toLowerCase();
        list = list.filter(m => {
          const mid = (m.UserId ?? '').toLowerCase();
          return mid === lo || mid === '' || mid === '00000000-0000-0000-0000-000000000000';
        });
      }
      console.log('[FamilyTree] members Image fields:', list.map(m => ({ name: m.FullName, image: m.Image })));
      setMembers([...list]);
    } catch (e: any) {
      setAlertCfg({ visible: true, type: 'error', title: 'Load Failed', message: String(e?.message ?? e) });
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { loadData(); }, []));

  const openSheet = () => {
    setForm(BLANK);
    setLocalImage(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    if (!form.FullName?.trim()) return showAlert('warning', 'Missing Info', 'Full name is required.');
    if (!form.Relation)         return showAlert('warning', 'Missing Info', 'Please select a relation.');
    if (!form.Gender)           return showAlert('warning', 'Missing Info', 'Please select gender.');
    if (!form.Dob)              return showAlert('warning', 'Missing Info', 'Please select date of birth.');
    if (!form.MartialStatus)    return showAlert('warning', 'Missing Info', 'Please select marital status.');
    if (!form.Profession)       return showAlert('warning', 'Missing Info', 'Please select profession.');
    if (!form.Education)        return showAlert('warning', 'Missing Info', 'Please select education.');

    setSaving(true);

    let uploadedImage = form.Image ?? '';
    if (localImage && !uploadedImage) {
      try {
        const res = await API.uploadImage(localImage);
        uploadedImage = typeof res === 'string' ? res : (res?.fileName ?? res?.FileName ?? '');
      } catch {
        showAlert('error', 'Upload Failed', 'Could not upload photo. Please try again.');
        setSaving(false);
        return;
      }
    }

    try {
      const stored = await AsyncStorage.getItem('samaj_user');
      const fu     = stored ? JSON.parse(stored) : {};
      const uid    = fu.Id ?? fu.UserId ?? fu.id ?? fu.userId ?? userId;
      await SamajFamilyAPI.save({
        Id: '00000000-0000-0000-0000-000000000000',
        UserId: uid,
        FullName: form.FullName?.trim(), Relation: form.Relation, Gender: form.Gender,
        Dob: form.Dob || undefined, Profession: form.Profession || undefined,
        Education: form.Education || undefined, MartialStatus: form.MartialStatus || undefined,
        Image: uploadedImage || undefined, CreatedBy: uid, CreatedOn: new Date(), Status: 1,
        MobileNo: form.MobileNo || '', AadharNo: form.AadharNo || '',
      });
      setSheetOpen(false);
      await loadData();
      showAlert('success', 'Member Added!', `${form.FullName} has been added to your family tree.`);
    } catch (e: any) {
      console.log('[FamilyScreen] save error:', e?.response?.status, JSON.stringify(e?.response?.data), e?.message);
      showAlert('error', 'Failed', `${e?.response?.status ?? ''} ${e?.response?.data?.message ?? e?.message ?? 'Could not add family member.'}`);
    } finally { setSaving(false); }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor="#7b1c1c" />

      <View style={styles.header}>
        <View style={styles.headerBg}>
          {[...Array(5)].map((_, i) => (
            <Text key={i} style={[styles.patternChar, { opacity: 0.06 + i * 0.012, fontSize: 20 + i * 4 }]}>ॐ</Text>
          ))}
        </View>
        <View style={styles.goldBand}>{[...Array(16)].map((_, i) => <View key={i} style={styles.bandDot} />)}</View>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.openDrawer()} activeOpacity={0.7}>
            <FontAwesome6 name="bars" size={18} color="#ffd700" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>🌳  Family Tree</Text>
            <Text style={styles.headerSub}>{userName}'s Family</Text>
          </View>
          <TouchableOpacity style={[styles.iconBtn, styles.addIconBtn]} onPress={openSheet} activeOpacity={0.8}>
            <FontAwesome6 name="plus" size={18} color="#ffd700" />
          </TouchableOpacity>
        </View>
        <View style={styles.goldBand}>{[...Array(16)].map((_, i) => <View key={i} style={styles.bandDot} />)}</View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#7b1c1c" size="large" />
          <Text style={styles.loadingText}>Loading family tree…</Text>
        </View>
      ) : (
        <FamilyTreeView members={members} userName={userName} userImgUrl={userImgUrl} refreshing={refreshing} onRefresh={handleRefresh} />
      )}

      <Modal
        isVisible={sheetOpen}
        onBackdropPress={() => {}}
        swipeDirection={undefined}
        style={formS.modal}
        propagateSwipe
        animationIn="slideInUp"
        animationOut="slideOutDown"
        avoidKeyboard
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 0 }}>
          <View style={formS.sheet}>
            <View style={formS.handle} />
            <View style={formS.sheetHeaderWrap}>
              <View style={formS.sheetGoldBand}>{[...Array(14)].map((_, i) => <View key={i} style={formS.sheetBandDot} />)}</View>
              <View style={formS.sheetTitleRow}>
                <Text style={formS.sheetEmoji}>👨‍👩‍👧‍👦</Text>
                <View style={{ flex: 1 }}>
                  <Text style={formS.sheetTitle}>Add Family Member</Text>
                  <Text style={formS.sheetSub}>Fill in the details below</Text>
                </View>
                <TouchableOpacity onPress={() => !saving && setSheetOpen(false)} style={formS.closeBtn}>
                  <FontAwesome6 name="xmark" size={16} color="#7b1c1c" />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={formS.formContent}
              showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

              <View style={formS.photoSection}>
                <Text style={formS.fieldLabel}>Photo</Text>
                <TouchableOpacity style={formS.avatarWrap} onPress={() => setPickerVisible(true)} activeOpacity={0.8}>
                  {localImage
                    ? <Image source={{ uri: localImage }} style={formS.avatarImg} />
                    : <View style={formS.avatarPlaceholder}>
                        <FontAwesome6 name="camera" size={26} color="#c0a060" />
                        <Text style={formS.avatarHint}>Tap to add photo</Text>
                      </View>
                  }
                  <View style={formS.avatarBadge}><FontAwesome6 name="pen" size={9} color="#fff" /></View>
                </TouchableOpacity>
                {localImage && (
                  <View style={formS.photoActions}>
                    <TouchableOpacity style={formS.photoBtn}
                      onPress={() => { setLocalImage(null); setForm(p => ({ ...p, Image: '' })); }}>
                      <FontAwesome6 name="trash" size={12} color="#c0392b" />
                      <Text style={[formS.photoBtnText, { color: '#c0392b' }]}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              <View style={formS.fieldWrap}>
                <Text style={formS.fieldLabel}>Full Name <Text style={formS.req}>*</Text></Text>
                <View style={formS.inputBox}>
                  <FontAwesome6 name="user" size={13} color="#a78845" style={formS.inputIcon} />
                  <TextInput style={formS.input} placeholder="Enter full name" placeholderTextColor="#b8a882"
                    value={form.FullName} onChangeText={v => set('FullName', v)} autoCapitalize="words" />
                </View>
              </View>

              <View style={formS.fieldWrap}>
                <Text style={formS.fieldLabel}>Mobile No</Text>
                <View style={formS.inputBox}>
                  <FontAwesome6 name="mobile-screen" size={13} color="#a78845" style={formS.inputIcon} />
                  <TextInput style={formS.input} placeholder="10-digit mobile" placeholderTextColor="#b8a882"
                    value={form.MobileNo ?? ''} onChangeText={v => set('MobileNo', v)}
                    keyboardType="number-pad" maxLength={10} />
                </View>
              </View>

              <View style={formS.fieldWrap}>
                <Text style={formS.fieldLabel}>Aadhar No</Text>
                <View style={formS.inputBox}>
                  <FontAwesome6 name="id-card" size={13} color="#a78845" style={formS.inputIcon} />
                  <TextInput style={formS.input} placeholder="12-digit Aadhar" placeholderTextColor="#b8a882"
                    value={form.AadharNo ?? ''} onChangeText={v => set('AadharNo', v)}
                    keyboardType="number-pad" maxLength={12} />
                </View>
              </View>

              <PickerRow label="Relation *" options={RELATIONS} value={form.Relation ?? ''} onChange={v => set('Relation', v)} />
              <PickerRow label="Gender *" options={GENDERS} value={form.Gender ?? ''} onChange={v => set('Gender', v)} color="#1a6b3c" />

              <View style={formS.fieldWrap}>
                <Text style={formS.fieldLabel}>Date of Birth <Text style={formS.req}>*</Text></Text>
                <TouchableOpacity style={[formS.inputBox, showDate && formS.inputBoxFocused]}
                  onPress={() => setShowDate(true)} activeOpacity={0.8}>
                  <FontAwesome6 name="calendar-days" size={13} color={showDate ? '#c0392b' : '#a78845'} style={formS.inputIcon} />
                  <Text style={[formS.input, !form.Dob && { color: '#b8a882' }]}>
                    {form.Dob ? formatDob(form.Dob) : 'Select date of birth'}
                  </Text>
                  <FontAwesome6 name="chevron-right" size={11} color="#a78845" style={{ marginRight: 14 }} />
                </TouchableOpacity>
              </View>
              {showDate && (
                <DateTimePicker value={form.Dob ? new Date(form.Dob) : new Date()} mode="date" maximumDate={new Date()}
                  onChange={(_e, d) => { setShowDate(false); if (d) set('Dob', d.toISOString().split('T')[0]); }} />
              )}

              <PickerRow label="Marital Status *" options={MARITALS}  value={form.MartialStatus ?? ''} onChange={v => set('MartialStatus', v)} color="#b5830a" />
              <PickerRow label="Profession *"    options={PROFESSIONS} value={form.Profession ?? ''} onChange={v => set('Profession', v)} color="#1e3a8a" />
              <PickerRow label="Education *"     options={EDUCATIONS}  value={form.Education ?? ''}  onChange={v => set('Education', v)}  color="#6b21a8" />

              <TouchableOpacity style={[formS.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleSave} disabled={saving} activeOpacity={0.85}>
                <View style={formS.saveBtnInner}>
                  {saving ? <ActivityIndicator color="#ffd700" size="small" /> : <>
                    <FontAwesome6 name="tree" size={15} color="#ffd700" style={{ marginRight: 10 }} />
                    <Text style={formS.saveBtnText}>Add to Family Tree</Text>
                  </>}
                </View>
                <View style={formS.saveBtnShine} />
              </TouchableOpacity>
              <View style={{ height: 24 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal isVisible={pickerVisible} onBackdropPress={() => setPickerVisible(false)}
        animationIn="slideInUp" animationOut="slideOutDown" style={formS.modal}>
        <View style={pickerModalS.sheet}>
          <View style={pickerModalS.handle} />
          <Text style={pickerModalS.title}>Choose Photo Source</Text>
          <TouchableOpacity style={pickerModalS.option} onPress={() => pickImage('camera')} activeOpacity={0.8}>
            <View style={[pickerModalS.optIcon, { backgroundColor: '#7b1c1c' }]}>
              <FontAwesome6 name="camera" size={18} color="#fff" />
            </View>
            <View><Text style={pickerModalS.optLabel}>Camera</Text><Text style={pickerModalS.optSub}>Take a new photo</Text></View>
          </TouchableOpacity>
          <TouchableOpacity style={pickerModalS.option} onPress={() => pickImage('gallery')} activeOpacity={0.8}>
            <View style={[pickerModalS.optIcon, { backgroundColor: '#b5830a' }]}>
              <FontAwesome6 name="images" size={18} color="#fff" />
            </View>
            <View><Text style={pickerModalS.optLabel}>Gallery</Text><Text style={pickerModalS.optSub}>Choose from library</Text></View>
          </TouchableOpacity>
          <TouchableOpacity style={pickerModalS.cancelBtn} onPress={() => setPickerVisible(false)}>
            <Text style={pickerModalS.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <CustomAlert visible={alertCfg.visible} type={alertCfg.type} title={alertCfg.title}
        message={alertCfg.message} buttons={alertCfg.buttons} onClose={hideAlert} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fdf6e3' },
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
  addIconBtn: { backgroundColor: 'rgba(255,215,0,0.2)', borderWidth: 1, borderColor: 'rgba(255,215,0,0.35)' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#ffd700', letterSpacing: 1.5, fontFamily: 'serif' },
  headerSub: { fontSize: 11, color: 'rgba(255,255,255,0.65)', letterSpacing: 0.8, marginTop: 2 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: '#7b1c1c', fontSize: 14, fontWeight: '600' },
});

const treeS = StyleSheet.create({
  treeContent: { paddingTop: 20, paddingHorizontal: 16, alignItems: 'center' },

  tierSection: { width: '100%', alignItems: 'center', marginBottom: 2 },
  tierLabelRow: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4,
    marginBottom: 10, gap: 6, backgroundColor: '#fff',
  },
  tierDot: { width: 8, height: 8, borderRadius: 4 },
  tierLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  tierNodes: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 4, paddingBottom: 4 },

  selfSection: { width: '100%', alignItems: 'center', marginBottom: 2 },

  onlySelf: { marginTop: 16, alignItems: 'center' },
  onlySelfText: { color: '#a78845', fontSize: 13, fontStyle: 'italic' },
});

const nodeS = StyleSheet.create({
  wrap: {
    width: 100, alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 18, padding: 10,
    borderWidth: 1.5, borderColor: '#e8d5b0',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, elevation: 3,
  },
  avatarRing: {
    width: 56, height: 56, borderRadius: 28, borderWidth: 2.5,
    overflow: 'hidden', marginBottom: 8, justifyContent: 'center', alignItems: 'center',
  },
  avatarImg:  { width: 56, height: 56, borderRadius: 28 },
  avatarFb:   { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  initial:    { fontSize: 22, fontWeight: '800', fontFamily: 'serif' },
  name:       { fontSize: 11, fontWeight: '700', color: '#2c1a0e', textAlign: 'center', marginBottom: 5 },
  badge: {
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3,
    borderWidth: 1, marginBottom: 3,
  },
  badgeText: { fontSize: 9, fontWeight: '700', letterSpacing: 0.3 },
  dob:       { fontSize: 9, color: '#a78845', textAlign: 'center' },

  selfWrap: {
    width: 120, alignItems: 'center',
    backgroundColor: '#7b1c1c', borderRadius: 20, padding: 14,
    shadowColor: '#7b1c1c', shadowOpacity: 0.4, shadowRadius: 10, elevation: 8,
    borderWidth: 2, borderColor: 'rgba(255,215,0,0.5)',
  },
  selfBadge: {
    backgroundColor: '#ffd700', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, marginBottom: 8,
  },
  selfBadgeText: { fontSize: 9, fontWeight: '900', color: '#7b1c1c', letterSpacing: 1.5 },
  selfRing: {
    width: 68, height: 68, borderRadius: 34, borderWidth: 3, borderColor: '#ffd700',
    overflow: 'hidden', marginBottom: 8, justifyContent: 'center', alignItems: 'center',
  },
  selfImg:     { width: 68, height: 68, borderRadius: 34 },
  selfFb:      { width: 68, height: 68, borderRadius: 34, backgroundColor: 'rgba(255,215,0,0.2)', justifyContent: 'center', alignItems: 'center' },
  selfInitial: { fontSize: 28, fontWeight: '800', color: '#ffd700', fontFamily: 'serif' },
  selfName:    { fontSize: 12, fontWeight: '800', color: '#ffd700', textAlign: 'center', fontFamily: 'serif' },

});

const formS = StyleSheet.create({
  modal: { justifyContent: 'flex-end', margin: 0 },
  sheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    maxHeight: '92%', overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(192,160,96,0.2)',
  },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#e8d5b0', alignSelf: 'center', marginTop: 10 },
  sheetHeaderWrap: { overflow: 'hidden' },
  sheetGoldBand: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 4, paddingVertical: 8, backgroundColor: '#7b1c1c', width: '100%', marginTop: 8,
  },
  sheetBandDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#ffd700', opacity: 0.65 },
  sheetTitleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#fdf6e3',
    borderBottomWidth: 1, borderColor: '#e8d5b0',
  },
  sheetEmoji: { fontSize: 32 },
  sheetTitle: { fontSize: 16, fontWeight: '800', color: '#7b1c1c', fontFamily: 'serif' },
  sheetSub:   { fontSize: 11, color: '#a78845', marginTop: 2 },
  closeBtn: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: 'rgba(123,28,28,0.12)', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(123,28,28,0.2)',
  },
  formContent: { padding: 20 },

  photoSection: { alignItems: 'center', marginBottom: 20 },
  avatarWrap:   { width: 100, height: 100, borderRadius: 50, overflow: 'hidden', position: 'relative' },
  avatarImg:    { width: 100, height: 100, borderRadius: 50 },
  avatarPlaceholder: {
    width: 100, height: 100, borderRadius: 50, backgroundColor: '#fdf6e3',
    borderWidth: 2, borderColor: '#e8d5b0', borderStyle: 'dashed',
    justifyContent: 'center', alignItems: 'center', gap: 4,
  },
  avatarHint:  { fontSize: 9, color: '#a78845', textAlign: 'center' },
  avatarBadge: {
    position: 'absolute', bottom: 4, right: 10, width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#7b1c1c', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff',
  },
  photoActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  photoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1.5,
    borderColor: '#e8d5b0', backgroundColor: '#fdf6e3',
  },
  photoBtnUpload: { backgroundColor: '#7b1c1c', borderColor: '#7b1c1c' },
  photoBtnText:   { fontSize: 12, fontWeight: '700' },

  fieldWrap:  { marginBottom: 14 },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: '#6b4c1e', marginBottom: 7, letterSpacing: 0.6, textTransform: 'uppercase' },
  req:        { color: '#c0392b', fontSize: 13 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fdf6e3',
    borderWidth: 1.5, borderColor: '#e8d5b0', borderRadius: 14, minHeight: 50,
  },
  inputBoxFocused: { borderColor: '#c0392b', borderWidth: 2 },
  inputIcon: { width: 44, textAlign: 'center' },
  input:     { flex: 1, fontSize: 14, color: '#2c1a0e', paddingVertical: 12, paddingRight: 14 },

  pickerWrap: { marginBottom: 14 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#fdf6e3', borderWidth: 1.5, borderColor: '#e8d5b0',
  },
  chipText: { fontSize: 12, fontWeight: '600', color: '#6b4c1e' },

  saveBtn: {
    borderRadius: 16, overflow: 'hidden', backgroundColor: '#7b1c1c',
    elevation: 6, shadowColor: '#7b1c1c', shadowOpacity: 0.3, shadowRadius: 10, marginTop: 8,
  },
  saveBtnInner: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 18 },
  saveBtnShine: {
    position: 'absolute', top: 0, left: 0, right: 0, height: '50%',
    backgroundColor: 'rgba(255,255,255,0.07)', borderTopLeftRadius: 16, borderTopRightRadius: 16,
  },
  saveBtnText: { color: '#ffd700', fontSize: 15, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase', fontFamily: 'serif' },
});

const pickerModalS = StyleSheet.create({
  sheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingBottom: 32, paddingHorizontal: 20, borderWidth: 1.5, borderColor: 'rgba(192,160,96,0.2)',
  },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#e8d5b0', alignSelf: 'center', marginTop: 10, marginBottom: 16 },
  title:  { fontSize: 15, fontWeight: '800', color: '#7b1c1c', fontFamily: 'serif', textAlign: 'center', marginBottom: 20 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, paddingHorizontal: 8, borderBottomWidth: 1, borderColor: '#f0e0c0' },
  optIcon:   { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  optLabel:  { fontSize: 15, fontWeight: '700', color: '#2c1a0e' },
  optSub:    { fontSize: 11, color: '#a78845', marginTop: 2 },
  cancelBtn: { marginTop: 16, paddingVertical: 14, backgroundColor: '#fdf6e3', borderRadius: 16, borderWidth: 1.5, borderColor: '#e8d5b0', alignItems: 'center' },
  cancelText: { fontSize: 14, fontWeight: '700', color: '#7b5c2e' },
});
