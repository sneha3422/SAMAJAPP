import { useFocusEffect } from '@react-navigation/native';
import React, { useEffect, useState, useCallback, memo } from 'react';
import {
  View, Text, TextInput, StyleSheet, ScrollView,
  TouchableOpacity, Image, ActivityIndicator, KeyboardAvoidingView,
  Platform, StatusBar, RefreshControl,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Modal from 'react-native-modal';
import * as ImagePicker from 'expo-image-picker';
import { FontAwesome6 } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CustomAlert, { AlertType, AlertButton } from '@/components/CustomAlert';
import { SamajUserAPI, StateMasterAPI, API } from '@/src/services/API';
import { buildImgUrl } from '@/src/utils/imageUtils';
import { SamajUserM } from '@/types/SamajUserM';

const PROFESSIONS = ['Job', 'Business', 'Student', 'Self-Employed', 'Retired', 'Homemaker', 'Doctor', 'Engineer', 'Teacher', 'Artist', 'Other'];
const EDUCATIONS  = ['Below 10th', '10th', '12th', 'Diploma', 'Graduate', 'Post Graduate', 'Doctorate'];

const SectionHeader = memo(({ icon, title }: { icon: string; title: string }) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionIconWrap}>
      <FontAwesome6 name={icon} size={13} color="#fff" />
    </View>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionLine} />
  </View>
));

const LabeledInput = memo(({ label, icon, required, ...props }: any) => (
  <View style={styles.inputWrapper}>
    <Text style={styles.fieldLabel}>
      {label}{required && <Text style={styles.required}> *</Text>}
    </Text>
    <View style={styles.inputBox}>
      {icon && (
        <View style={styles.inputIconWrap}>
          <FontAwesome6 name={icon} size={13} color="#a78845" />
        </View>
      )}
      <TextInput
        style={styles.inputText}
        placeholderTextColor="#b8a882"
        selectionColor="#c0392b"
        {...props}
      />
    </View>
  </View>
));

const InfoRow = memo(({ icon, label, value }: { icon: string; label: string; value: string }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIconWrap}>
      <FontAwesome6 name={icon} size={13} color="#a78845" />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || '—'}</Text>
    </View>
    <View style={styles.lockBadge}>
      <FontAwesome6 name="lock" size={9} color="#a78845" />
    </View>
  </View>
));

const ChipPicker = memo(({ label, options, value, onChange, color = '#7b1c1c', required }: any) => (
  <View style={styles.inputWrapper}>
    <Text style={styles.fieldLabel}>
      {label}{required && <Text style={styles.required}> *</Text>}
    </Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
      {options.map((opt: string) => {
        const active = value === opt;
        return (
          <TouchableOpacity key={opt} onPress={() => onChange(opt)}
            style={[styles.chip, active && { backgroundColor: color, borderColor: color }]}
            activeOpacity={0.75}>
            <Text style={[styles.chipText, active && { color: '#fff' }]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
));

const Dropdown = memo(({ data, labelKey, placeholder, icon, required, value, onSelect }: any) => {
  const [open, setOpen]     = useState(false);
  const [search, setSearch] = useState('');

  const filtered = data.filter((item: any) =>
    (labelKey ? item[labelKey] : item)?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.inputWrapper}>
      <Text style={styles.fieldLabel}>
        {placeholder}{required && <Text style={styles.required}> *</Text>}
      </Text>
      <TouchableOpacity
        style={[styles.inputBox, open && styles.inputBoxFocused]}
        onPress={() => { setOpen(o => !o); if (open) setSearch(''); }}
        activeOpacity={0.8}
      >
        {icon && <View style={styles.inputIconWrap}><FontAwesome6 name={icon} size={13} color={open ? '#c0392b' : '#a78845'} /></View>}
        <Text style={[styles.inputText, { flex: 1 }, !value && { color: '#b8a882' }]}>
          {value || `Select ${placeholder}`}
        </Text>
        <FontAwesome6 name={open ? 'chevron-up' : 'chevron-down'} size={12} color="#a78845" style={{ marginRight: 12 }} />
      </TouchableOpacity>
      {open && (
        <View style={styles.dropdownList}>
          <View style={styles.searchBar}>
            <FontAwesome6 name="magnifying-glass" size={12} color="#a78845" style={{ marginRight: 8 }} />
            <TextInput style={styles.searchInput} placeholder={`Search...`} placeholderTextColor="#b8a882"
              value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} />
            {search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><FontAwesome6 name="xmark" size={12} color="#a78845" /></TouchableOpacity>}
          </View>
          <ScrollView style={{ maxHeight: 200 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            {filtered.length === 0
              ? <Text style={styles.noResult}>No results found</Text>
              : filtered.map((item: any, idx: number) => {
                  const display = labelKey ? item[labelKey] : item;
                  return (
                    <TouchableOpacity key={idx} style={styles.dropdownItem}
                      onPress={() => { onSelect(item); setOpen(false); setSearch(''); }}>
                      <Text style={styles.dropdownText}>{display}</Text>
                      {value === display && <FontAwesome6 name="check" size={11} color="#c0392b" />}
                    </TouchableOpacity>
                  );
                })
            }
          </ScrollView>
        </View>
      )}
    </View>
  );
});

function formatDob(dob?: string) {
  if (!dob) return '';
  const d = new Date(dob);
  return isNaN(d.getTime()) ? dob : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function EditProfileScreen({ navigation }: any) {
  const [userId, setUserId]         = useState('');
  const [userStatus, setUserStatus] = useState<number | undefined>(undefined);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving]   = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [localImage, setLocalImage]     = useState<string | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [states, setStates]   = useState<any[]>([]);
  const [cities, setCities]   = useState<any[]>([]);
  const [newPassword, setNewPassword]         = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [storedAadharNo, setStoredAadharNo]   = useState('');
  const [storedMobileNo, setStoredMobileNo]   = useState('');
  const [maskAadhar, setMaskAadhar]           = useState('');

  const [form, setForm] = useState({
    FullName: '', MobileNo: '', Email: '',
    Dob: '', Gender: '', MartialStatus: '',
    Profession: '', Education: '',
    State: '', City: '', Address: '',
    Image: '', AadharNo: '',
    // read-only display
    UserName: '', SamajName: '', RoleName: '', SamajId: '',
    Password: '', RoleId: '',
  });


  const [alertCfg, setAlertCfg] = useState<{
    visible: boolean; type: AlertType; title: string; message: string; buttons?: AlertButton[];
  }>({ visible: false, type: 'info', title: '', message: '' });

  const showAlert = useCallback((type: AlertType, title: string, message: string, buttons?: AlertButton[]) =>
    setAlertCfg({ visible: true, type, title, message, buttons }), []);
  const hideAlert = useCallback(() => setAlertCfg(p => ({ ...p, visible: false })), []);
  const set = useCallback((key: string, val: string) => setForm(p => ({ ...p, [key]: val })), []);

  const loadUser = async () => {
    try {
      const stored = await AsyncStorage.getItem('samaj_user');
      if (!stored) return;
      const u = JSON.parse(stored);
      const uid = u.Id ?? u.UserId ?? u.id ?? u.userId ?? '';
      setUserId(uid);
      setUserStatus(u.Status);
      setStoredAadharNo(u.AadharNo ?? '');
      setStoredMobileNo(u.MobileNo ?? '');
      setMaskAadhar(u.MaskAadhar ?? '');
      setForm({
        FullName:    u.FullName    ?? '',
        MobileNo:    u.MobileNo   ?? '',
        Email:       u.Email       ?? '',
        Dob:         u.Dob         ?? '',
        Gender:      u.Gender      ?? '',
        MartialStatus: u.MartialStatus ?? '',
        Profession:  u.Profession  ?? '',
        Education:   u.Education   ?? '',
        State:       u.State       ?? '',
        City:        u.City        ?? '',
        Address:     u.Address     ?? '',
        Image:       u.Image       ?? '',
        UserName:    u.UserName    ?? '',
        SamajName:   u.SamajName   ?? '',
        RoleName:    u.RoleName    ?? '',
        SamajId:     u.SamajId     ?? '',
        Password:    u.Password    ?? '',
        RoleId:      u.RoleId      ?? '',
        AadharNo:    '',
      });
    } catch {}
  };

  const loadStates = async () => {
    try {
      const data = await StateMasterAPI.getAll();
      setStates(data);
    } catch {}
  };

  const loadCitiesForState = async (stateName: string, stateList: any[]) => {
    const stateObj = stateList.find(s => s.state_name === stateName);
    if (stateObj) {
      try {
        const data = await StateMasterAPI.getCities(stateObj.state_id);
        setCities(data);
      } catch {}
    }
  };

  useFocusEffect(useCallback(() => {
    loadUser();
    loadStates();
  }, []));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadUser(), loadStates()]);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    if (form.State && states.length > 0) {
      loadCitiesForState(form.State, states);
    }
  }, [states, form.State]);

  const pickImage = async (type: 'camera' | 'gallery') => {
    setPickerVisible(false);
    const perm = type === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { showAlert('warning', 'Permission Required', 'Please allow access to continue.'); return; }
    const r = type === 'camera'
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!r.canceled) setLocalImage(r.assets[0].uri);
  };


  const handleSave = async () => {
    if (!form.FullName.trim()) return showAlert('warning', 'Missing', 'Full name is required.');
    if (form.MobileNo.trim() && form.MobileNo !== storedMobileNo && !/^[6-9]\d{9}$/.test(form.MobileNo.trim()))
      return showAlert('warning', 'Invalid', 'Enter a valid 10-digit mobile number.');
     if (form.AadharNo && !/^\d{12}$/.test(form.AadharNo))
      return showAlert('warning', 'Invalid', 'Enter a valid 12-digit Aadhar number.');
    if (form.Email && !/\S+@\S+\.\S+/.test(form.Email))
      return showAlert('warning', 'Invalid', 'Enter a valid email address.');

    setSaving(true);

    let uploadedImage = form.Image;
    if (localImage && !uploadedImage) {
      try {
        const res = await API.uploadImage(localImage);
        uploadedImage = res.fileName ?? '';
      } catch {
        showAlert('error', 'Upload Failed', 'Could not upload photo. Please try again.');
        setSaving(false);
        return;
      }
    }

    try {
      const stored = await AsyncStorage.getItem('samaj_user');
      const u = stored ? JSON.parse(stored) : {};
      const uid = u.Id ?? u.UserId ?? u.id ?? u.userId ?? userId;

      console.log('DEBUG uid:', uid, '| stored keys:', Object.keys(u));

      const payload: SamajUserM = {
        Id:            uid || '00000000-0000-0000-0000-000000000000',
        SamajId:       form.SamajId,
        FullName:      form.FullName.trim(),
        UserName:      form.UserName,
        Password:      newPassword.trim() || undefined,
        MobileNo:      form.MobileNo.trim() || storedMobileNo,
        Email:         form.Email,
        Dob:           form.Dob || undefined,
        Gender:        form.Gender || undefined,
        MartialStatus: form.MartialStatus || undefined,
        Profession:    form.Profession || undefined,
        Education:     form.Education || undefined,
        State:         form.State || undefined,
        City:          form.City || undefined,
        Address:       form.Address || undefined,
        Image:         uploadedImage || undefined,
        AadharNo:      form.AadharNo.trim() || storedAadharNo || undefined,
        RoleId:        form.RoleId || undefined,
        RoleName:      form.RoleName || undefined,
        SamajName:     form.SamajName || undefined,
        UpdatedBy:     uid,
        UpdatedOn:     new Date().toISOString(),
        Status:        userStatus,
      };

      if (uid && uid !== '00000000-0000-0000-0000-000000000000') {
        const updateRes = await SamajUserAPI.update(payload);
        console.log('DEBUG update response:', JSON.stringify(updateRes));
      }

      const updatedPassword = newPassword.trim() ? newPassword.trim() : u.Password;
      const updatedAadharNo = form.AadharNo.trim() ? form.AadharNo.trim() : storedAadharNo;
      const updatedMobileNo = form.MobileNo.trim() ? form.MobileNo.trim() : storedMobileNo;
      const updated = { ...u, ...form, Id: uid, UserName: u.UserName, Password: updatedPassword, AadharNo: updatedAadharNo, MobileNo: updatedMobileNo };
      await AsyncStorage.setItem('samaj_user', JSON.stringify(updated));

      if (uid && uid !== '00000000-0000-0000-0000-000000000000') {
        const profileEdits = {
          FullName:      form.FullName.trim(),
          Email:         form.Email,
          Dob:           form.Dob || undefined,
          Gender:        form.Gender || undefined,
          MartialStatus: form.MartialStatus || undefined,
          Profession:    form.Profession || undefined,
          Education:     form.Education || undefined,
          State:         form.State || undefined,
          City:          form.City || undefined,
          Address:       form.Address || undefined,
          Image:         uploadedImage || undefined,
        };
        await AsyncStorage.setItem(`samaj_profile_edits_${uid}`, JSON.stringify(profileEdits));
      }

      showAlert('success', 'Profile Updated!', 'Your profile has been saved successfully.', [{
        text: 'OK', onPress: () => navigation.goBack(),
      }]);
    } catch (e: any) {
      showAlert('error', 'Save Failed', e?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const profileImg = localImage ?? buildImgUrl(form.Image);
  const initial    = (form.FullName || form.UserName || 'U').charAt(0).toUpperCase();

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      enabled={Platform.OS === 'ios'}
    >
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
            <Text style={styles.headerTitle}>✏️  Edit Profile</Text>
            <Text style={styles.headerSub}>Update your information</Text>
          </View>
          <TouchableOpacity style={[styles.iconBtn, styles.saveIconBtn]}
            onPress={handleSave} disabled={saving} activeOpacity={0.8}>
            {saving
              ? <ActivityIndicator color="#ffd700" size="small" />
              : <FontAwesome6 name="floppy-disk" size={16} color="#ffd700" />
            }
          </TouchableOpacity>
        </View>
        <View style={styles.goldBand}>{[...Array(16)].map((_, i) => <View key={i} style={styles.bandDot} />)}</View>
      </View>

      <ScrollView
          style={{ flex: 1, backgroundColor: '#fdf6e3' }}
          contentContainerStyle={{ paddingBottom: 200 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7b1c1c']} tintColor="#7b1c1c" />}
        >
          {/* ── Avatar ── */}
          <View style={styles.avatarSection}>
            <TouchableOpacity style={styles.avatarOuter} onPress={() => setPickerVisible(true)} activeOpacity={0.85}>
              <View style={styles.avatarRing}>
                {profileImg
                  ? <Image source={{ uri: profileImg }} style={styles.avatarImg} resizeMode="cover" />
                  : <View style={styles.avatarFb}>
                      <Text style={styles.avatarInitial}>{initial}</Text>
                    </View>
                }
              </View>
              <View style={styles.cameraBadge}>
                <FontAwesome6 name="camera" size={11} color="#fff" />
              </View>
            </TouchableOpacity>
            {form.Image ? (
              <View style={styles.uploadedBadge}>
                <FontAwesome6 name="circle-check" size={12} color="#1a6b3c" />
                <Text style={styles.uploadedText}>Photo uploaded</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <SectionHeader icon="shield-halved" title="Account Info" />
            <InfoRow icon="user"          label="Username"   value={form.UserName} />
            <InfoRow icon="users"         label="Samaj"      value={form.SamajName} />
            <InfoRow icon="id-badge"      label="Role"       value={form.RoleName} />

          </View>

          <View style={styles.card}>
            <SectionHeader icon="user-pen" title="Personal Info" />
            <LabeledInput
              label="Full Name" icon="user-pen" required
              value={form.FullName}
              placeholder="Enter your full name"
              onChangeText={(v: string) => set('FullName', v)}
              autoCapitalize="words"
            />
            <LabeledInput
              label="Mobile Number" icon="mobile-screen"
              value={form.MobileNo}
              placeholder="10-digit mobile number"
              keyboardType="number-pad"
              maxLength={10}
              onChangeText={(v: string) => set('MobileNo', v)}
            />
            <LabeledInput
              label="Email Address" icon="envelope"
              value={form.Email}
              placeholder="yourname@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              onChangeText={(v: string) => set('Email', v)}
            />
            {maskAadhar ? (
              <InfoRow icon="id-card" label="Aadhar No" value={maskAadhar} />
            ) : null}
          </View>

          <View style={styles.card}>
            <SectionHeader icon="heart" title="Personal Details" />

            {/* DOB */}
            <View style={styles.inputWrapper}>
              <Text style={styles.fieldLabel}>Date of Birth</Text>
              <TouchableOpacity
                style={[styles.inputBox, showDate && styles.inputBoxFocused]}
                onPress={() => setShowDate(true)} activeOpacity={0.8}
              >
                <View style={styles.inputIconWrap}>
                  <FontAwesome6 name="calendar-days" size={13} color={showDate ? '#c0392b' : '#a78845'} />
                </View>
                <Text style={[styles.inputText, !form.Dob && { color: '#b8a882' }]}>
                  {form.Dob ? formatDob(form.Dob) : 'Select date of birth'}
                </Text>
                <FontAwesome6 name="chevron-right" size={11} color="#a78845" style={{ marginRight: 12 }} />
              </TouchableOpacity>
            </View>
            {showDate && (
              <DateTimePicker
                value={form.Dob ? new Date(form.Dob) : new Date()}
                mode="date" maximumDate={new Date()}
                onChange={(_e, d) => { setShowDate(false); if (d) set('Dob', d.toISOString().split('T')[0]); }}
              />
            )}

            <ChipPicker label="Gender" options={['Male', 'Female', 'Other']}
              value={form.Gender} onChange={(v: string) => set('Gender', v)} required />
            <ChipPicker label="Marital Status" options={['Married', 'Unmarried']}
              value={form.MartialStatus} onChange={(v: string) => set('MartialStatus', v)}
              color="#b5830a" />
          </View>

          <View style={styles.card}>
            <SectionHeader icon="briefcase" title="Profession & Education" />
            <ChipPicker label="Profession" options={PROFESSIONS}
              value={form.Profession} onChange={(v: string) => set('Profession', v)} color="#1e3a8a" />
            <ChipPicker label="Education" options={EDUCATIONS}
              value={form.Education} onChange={(v: string) => set('Education', v)} color="#6b21a8" />
          </View>

          <View style={styles.card}>
            <SectionHeader icon="location-dot" title="Location & Address" />
            <Dropdown
              data={states} labelKey="state_name"
              placeholder="State" icon="map"
              value={form.State}
              onSelect={(v: any) => {
                set('State', v.state_name);
                set('City', '');
                StateMasterAPI.getCities(v.state_id).then(setCities).catch(() => {});
              }}
            />
            <Dropdown
              data={cities} labelKey="CityName"
              placeholder="City" icon="city"
              value={form.City}
              onSelect={(v: any) => set('City', v.CityName)}
            />
            <LabeledInput
              label="Full Address" icon="house"
              value={form.Address}
              placeholder="Enter your complete address"
              multiline numberOfLines={3}
              onChangeText={(v: string) => set('Address', v)}
            />
          </View>

          <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
            <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.7 }]}
              onPress={handleSave} disabled={saving} activeOpacity={0.85}>
              <View style={styles.saveBtnInner}>
                {saving
                  ? <ActivityIndicator color="#ffd700" size="small" />
                  : <>
                      <FontAwesome6 name="floppy-disk" size={16} color="#ffd700" style={{ marginRight: 10 }} />
                      <Text style={styles.saveBtnText}>Save Changes</Text>
                    </>
                }
              </View>
              <View style={styles.saveBtnShine} />
            </TouchableOpacity>
          </View>
        </ScrollView>

      <Modal isVisible={pickerVisible} onBackdropPress={() => setPickerVisible(false)}
        animationIn="slideInUp" animationOut="slideOutDown" style={{ justifyContent: 'flex-end', margin: 0 }}>
        <View style={styles.pickerSheet}>
          <View style={styles.pickerHandle} />
          <Text style={styles.pickerTitle}>Choose Photo Source</Text>
          <TouchableOpacity style={styles.pickerOption} onPress={() => pickImage('camera')} activeOpacity={0.8}>
            <View style={[styles.pickerOptIcon, { backgroundColor: '#7b1c1c' }]}>
              <FontAwesome6 name="camera" size={18} color="#fff" />
            </View>
            <View>
              <Text style={styles.pickerOptLabel}>Camera</Text>
              <Text style={styles.pickerOptSub}>Take a new photo</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pickerOption} onPress={() => pickImage('gallery')} activeOpacity={0.8}>
            <View style={[styles.pickerOptIcon, { backgroundColor: '#b5830a' }]}>
              <FontAwesome6 name="images" size={18} color="#fff" />
            </View>
            <View>
              <Text style={styles.pickerOptLabel}>Gallery</Text>
              <Text style={styles.pickerOptSub}>Choose from library</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pickerCancel} onPress={() => setPickerVisible(false)}>
            <Text style={styles.pickerCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <CustomAlert visible={alertCfg.visible} type={alertCfg.type} title={alertCfg.title}
        message={alertCfg.message} buttons={alertCfg.buttons} onClose={hideAlert} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root:       { flex: 1, backgroundColor: '#fdf6e3' },
  header:     { backgroundColor: '#7b1c1c', overflow: 'hidden' },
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
  saveIconBtn: { backgroundColor: 'rgba(255,215,0,0.2)', borderWidth: 1, borderColor: 'rgba(255,215,0,0.35)' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#ffd700', letterSpacing: 1.5, fontFamily: 'serif' },
  headerSub:   { fontSize: 11, color: 'rgba(255,255,255,0.65)', letterSpacing: 0.8, marginTop: 2 },

  avatarSection: { alignItems: 'center', paddingTop: 28, paddingBottom: 20 },
  avatarOuter:   { position: 'relative', marginBottom: 12 },
  avatarRing: {
    width: 100, height: 100, borderRadius: 50,
    borderWidth: 3, borderColor: '#ffd700',
    overflow: 'hidden', backgroundColor: '#fdf6e3',
  },
  avatarImg:     { width: 100, height: 100, borderRadius: 50 },
  avatarFb: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#7b1c1c', justifyContent: 'center', alignItems: 'center',
  },
  avatarInitial: { fontSize: 38, fontWeight: '800', color: '#ffd700', fontFamily: 'serif' },
  cameraBadge: {
    position: 'absolute', bottom: 0, right: 0, width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#7b1c1c', justifyContent: 'center', alignItems: 'center',
    borderWidth: 2.5, borderColor: '#fff',
  },
  uploadBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#7b1c1c', borderRadius: 20,
    paddingHorizontal: 18, paddingVertical: 9,
  },
  uploadBtnText: { color: '#ffd700', fontSize: 13, fontWeight: '700' },
  uploadedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#f0fff4', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7,
    borderWidth: 1, borderColor: '#86efac',
  },
  uploadedText: { color: '#1a6b3c', fontSize: 12, fontWeight: '600' },

  card: {
    backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 14,
    borderRadius: 20, padding: 18,
    shadowColor: '#7b1c1c', shadowOpacity: 0.07, shadowRadius: 10, elevation: 3,
    borderWidth: 1, borderColor: 'rgba(192,160,96,0.15)',
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  sectionIconWrap: {
    width: 26, height: 26, borderRadius: 7, backgroundColor: '#7b1c1c',
    justifyContent: 'center', alignItems: 'center', marginRight: 9,
  },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#7b1c1c', letterSpacing: 0.8, textTransform: 'uppercase', marginRight: 10 },
  sectionLine:  { flex: 1, height: 1.5, backgroundColor: '#f0e0c0' },

  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  infoIconWrap: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#fdf6e3', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  infoLabel: { fontSize: 10, color: '#a78845', fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  infoValue: { fontSize: 14, color: '#2c1a0e', fontWeight: '600', marginTop: 2 },
  lockBadge: {
    width: 22, height: 22, borderRadius: 11, backgroundColor: '#fdf6e3',
    justifyContent: 'center', alignItems: 'center', marginLeft: 8,
    borderWidth: 1, borderColor: '#e8d5b0',
  },

  inputWrapper: { marginBottom: 14 },
  fieldLabel:   { fontSize: 11, fontWeight: '700', color: '#6b4c1e', marginBottom: 7, letterSpacing: 0.6, textTransform: 'uppercase' },
  required:     { color: '#c0392b', fontSize: 13 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fdf6e3',
    borderWidth: 1.5, borderColor: '#e8d5b0', borderRadius: 12, minHeight: 50,
  },
  inputBoxFocused: { borderColor: '#c0392b', borderWidth: 2 },
  inputIconWrap:   { width: 44, alignItems: 'center', justifyContent: 'center' },
  inputText:       { flex: 1, fontSize: 14, color: '#2c1a0e', paddingVertical: 12, paddingRight: 12 },

  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#fdf6e3', borderWidth: 1.5, borderColor: '#e8d5b0',
  },
  chipText: { fontSize: 12, fontWeight: '600', color: '#6b4c1e' },

  dropdownList: {
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#e8d5b0',
    borderRadius: 12, marginTop: 4, shadowColor: '#7b1c1c',
    shadowOpacity: 0.1, shadowRadius: 8, elevation: 6, overflow: 'hidden',
  },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: 1, borderColor: '#f0e0c0', backgroundColor: '#fffbf2',
  },
  searchInput: { flex: 1, fontSize: 13, color: '#2c1a0e', paddingVertical: 0 },
  noResult:     { textAlign: 'center', color: '#b8a882', fontSize: 13, paddingVertical: 16 },
  dropdownItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  dropdownText: { fontSize: 14, color: '#2c1a0e' },

  saveBtn: {
    borderRadius: 16, overflow: 'hidden', backgroundColor: '#7b1c1c',
    elevation: 6, shadowColor: '#7b1c1c', shadowOpacity: 0.3, shadowRadius: 10,
  },
  saveBtnInner: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    paddingVertical: 18, backgroundColor: '#7b1c1c',
  },
  saveBtnShine: {
    position: 'absolute', top: 0, left: 0, right: 0, height: '50%',
    backgroundColor: 'rgba(255,255,255,0.07)', borderTopLeftRadius: 16, borderTopRightRadius: 16,
  },
  saveBtnText: { color: '#ffd700', fontSize: 15, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase', fontFamily: 'serif' },

  pickerSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingBottom: 36, paddingHorizontal: 20,
    borderWidth: 1.5, borderColor: 'rgba(192,160,96,0.2)',
  },
  pickerHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#e8d5b0', alignSelf: 'center', marginTop: 10, marginBottom: 16 },
  pickerTitle:  { fontSize: 15, fontWeight: '800', color: '#7b1c1c', fontFamily: 'serif', textAlign: 'center', marginBottom: 20 },
  pickerOption: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, paddingHorizontal: 8, borderBottomWidth: 1, borderColor: '#f0e0c0' },
  pickerOptIcon:  { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  pickerOptLabel: { fontSize: 15, fontWeight: '700', color: '#2c1a0e' },
  pickerOptSub:   { fontSize: 11, color: '#a78845', marginTop: 2 },
  pickerCancel: { marginTop: 16, paddingVertical: 14, backgroundColor: '#fdf6e3', borderRadius: 16, borderWidth: 1.5, borderColor: '#e8d5b0', alignItems: 'center' },
  pickerCancelText: { fontSize: 14, fontWeight: '700', color: '#7b5c2e' },
});
