import CustomAlert, { AlertButton, AlertType } from '@/components/CustomAlert';
import { API, SamajMasterAPI } from '@/src/services/API';
import { FontAwesome6 } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { memo, useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text, TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Modal from 'react-native-modal';

const CATEGORIES = ['Religious', 'Cultural', 'Social', 'Educational', 'Charitable', 'Professional', 'Other'];

const SectionHeader = memo(({ icon, title }: { icon: string; title: string }) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionIconWrap}>
      <FontAwesome6 name={icon} size={14} color="#fff" />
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

const DropdownStatic = memo(({ data, onSelect, placeholder, icon, required, value }: any) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const handleToggle = useCallback(() => {
    setOpen(o => { if (o) setSearch(''); return !o; });
  }, []);

  const handleSelect = useCallback((item: string) => {
    onSelect(item); setOpen(false); setSearch('');
  }, [onSelect]);

  const filtered = data.filter((item: string) =>
    item.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.inputWrapper}>
      <Text style={styles.fieldLabel}>
        {placeholder}{required && <Text style={styles.required}> *</Text>}
      </Text>
      <TouchableOpacity
        style={[styles.inputBox, open && styles.inputBoxFocused]}
        onPress={handleToggle}
        activeOpacity={0.8}
      >
        {icon && (
          <View style={styles.inputIconWrap}>
            <FontAwesome6 name={icon} size={13} color={open ? '#c0392b' : '#a78845'} />
          </View>
        )}
        <Text style={[styles.inputText, { flex: 1 }, !value && { color: '#b8a882' }]}>
          {value || `Select ${placeholder}`}
        </Text>
        <FontAwesome6
          name={open ? 'chevron-up' : 'chevron-down'}
          size={12} color="#a78845" style={{ marginRight: 12 }}
        />
      </TouchableOpacity>

      {open && (
        <View style={styles.dropdownList}>
          <View style={styles.searchBar}>
            <FontAwesome6 name="magnifying-glass" size={12} color="#a78845" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder={`Search ${placeholder}...`}
              placeholderTextColor="#b8a882"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <FontAwesome6 name="xmark" size={12} color="#a78845" />
              </TouchableOpacity>
            )}
          </View>
          <ScrollView style={{ maxHeight: 200 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            {filtered.length === 0 ? (
              <Text style={styles.noResultText}>No results found</Text>
            ) : (
              filtered.map((item: string, idx: number) => (
                <TouchableOpacity
                  key={item}
                  style={[styles.dropdownItem, idx === filtered.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => handleSelect(item)}
                >
                  <Text style={styles.dropdownItemText}>{item}</Text>
                  {value === item && <FontAwesome6 name="check" size={11} color="#c0392b" />}
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
});

const INITIAL_FORM = {
  SamajName: '',
  SamajDesc: '',
  Category: '',
  Location: '',
  Logo: '',
};

export default function SamajMasterScreen({ navigation }: any) {
  const [form, setForm]           = useState(INITIAL_FORM);
  const [image, setImage]         = useState<string | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [alertCfg, setAlertCfg]   = useState<{
    visible: boolean; type: AlertType; title: string; message: string;
    buttons?: AlertButton[];
  }>({ visible: false, type: 'info', title: '', message: '' });

  const showAlert = useCallback((
    type: AlertType, title: string, message: string, buttons?: AlertButton[]
  ) => setAlertCfg({ visible: true, type, title, message, buttons }), []);

  const hideAlert = useCallback(() =>
    setAlertCfg(prev => ({ ...prev, visible: false })), []);

  const handleChange = useCallback((key: string, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  }, []);


  const requestPermission = async (type: 'camera' | 'gallery') => {
    const perm = type === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAlert('warning', 'Permission Required', 'Please allow access to continue.');
      return false;
    }
    return true;
  };

  const pickImage = async (type: 'camera' | 'gallery') => {
    setPickerVisible(false);
    if (!await requestPermission(type)) return;
    const result = type === 'camera'
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!result.canceled) setImage(result.assets[0].uri);
  };


  const validate = () => {
    if (!form.SamajName.trim()) return 'Samaj Name is required';
    if (!form.Category)         return 'Please select a Category';
    return '';
  };

  const resetAll = useCallback(() => {
    setForm(INITIAL_FORM);
    setImage(null);
  }, []);

  const handleSubmit = async () => {
    const error = validate();
    if (error) return showAlert('warning', 'Incomplete Form', error);

    setSubmitting(true);

    let uploadedLogo = form.Logo;
    if (image && !uploadedLogo) {
      try {
        const res = await API.uploadImage(image);
        uploadedLogo = res.fileName ?? '';
      } catch {
        showAlert('error', 'Upload Failed', 'Could not upload logo. Please try again.');
        setSubmitting(false);
        return;
      }
    }

    const payload = {
      Id: '00000000-0000-0000-0000-000000000000',
      SamajName: form.SamajName.trim(),
      SamajDesc: form.SamajDesc.trim(),
      Category: form.Category,
      Location: form.Location.trim(),
      Logo: uploadedLogo,
      CreatedBy: 'ADMIN',
      CreatedOn: new Date().toISOString(),
    };

    try {
      await SamajMasterAPI.save(payload as any);
      showAlert('success', 'Samaj Added!', 'Samaj has been saved successfully.', [{
        text: 'OK',
        onPress: () => { resetAll(); router.back(); },
      }]);
    } catch (err: any) {
      const msg = err?.response?.data?.message
        || err?.response?.data
        || err?.message
        || 'Could not save. Please try again.';
      showAlert('error', 'Save Failed', String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
    >
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View style={styles.heroBanner}>
          <View style={styles.heroPattern}>
            {[...Array(6)].map((_, i) => (
              <Text key={i} style={[styles.patternChar, { opacity: 0.08 + i * 0.02, fontSize: 28 + i * 4 }]}>ॐ</Text>
            ))}
          </View>
          <TouchableOpacity style={styles.navBtn} onPress={() => navigation.openDrawer()} activeOpacity={0.7}>
            <FontAwesome6 name="bars" size={18} color="#ffd700" />
          </TouchableOpacity>
          <View style={styles.lotusCircle}><Text style={styles.lotusEmoji}>🏛️</Text></View>
          <Text style={styles.heroTitle}>समाज मास्टर</Text>
          <Text style={styles.heroSubtitle}>Add New Samaj</Text>
          <View style={styles.heroDivider}><Text style={styles.heroDividerText}>❈ ❈ ❈</Text></View>
        </View>

        <View style={styles.sectionCard}>
          <SectionHeader icon="image" title="Samaj Logo" />
          <TouchableOpacity style={styles.avatarContainer} onPress={() => setPickerVisible(true)} activeOpacity={0.8}>
            {image
              ? <Image source={{ uri: image }} style={styles.avatarImage} />
              : <View style={styles.avatarPlaceholder}>
                  <View style={styles.avatarInnerRing}>
                    <FontAwesome6 name="building-columns" size={36} color="#c0a060" />
                  </View>
                </View>
            }
            <View style={styles.avatarBadge}><FontAwesome6 name="pen" size={10} color="#fff" /></View>
          </TouchableOpacity>
          <Text style={styles.avatarHint}>Tap to upload Samaj logo</Text>
          {image && (
            <View style={styles.photoActions}>
              <TouchableOpacity style={styles.photoActionBtn} onPress={() => setImage(null)}>
                <FontAwesome6 name="trash" size={13} color="#c0392b" />
                <Text style={[styles.photoActionText, { color: '#c0392b' }]}>Remove</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.sectionCard}>
          <SectionHeader icon="users" title="Samaj Details" />

          <LabeledInput
            label="Samaj Name" icon="users" required
            value={form.SamajName}
            placeholder="Enter Samaj name"
            onChangeText={(v: string) => handleChange('SamajName', v)}
          />

          <LabeledInput
            label="Description" icon="align-left"
            value={form.SamajDesc}
            placeholder="Brief description of the Samaj"
            multiline
            numberOfLines={3}
            onChangeText={(v: string) => handleChange('SamajDesc', v)}
          />
          <DropdownStatic
            data={CATEGORIES}
            value={form.Category}
            placeholder="Category"
            icon="tag"
            required
            onSelect={(v: string) => handleChange('Category', v)}
          />
        
         

          <LabeledInput
            label="Location" icon="location-dot"
            value={form.Location}
            placeholder="City / Region"
            onChangeText={(v: string) => handleChange('Location', v)}
          />
        </View>

        <View style={styles.submitSection}>
          <TouchableOpacity
            style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
          >
            <View style={styles.submitBtnInner}>
              {submitting
                ? <ActivityIndicator color="#fff" />
                : <>
                    <FontAwesome6 name="floppy-disk" size={16} color="#fff" style={{ marginRight: 10 }} />
                    <Text style={styles.submitBtnText}>Save Samaj</Text>
                  </>
              }
            </View>
            <View style={styles.submitBtnShine} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal
        isVisible={pickerVisible}
        onBackdropPress={() => setPickerVisible(false)}
        style={{ justifyContent: 'flex-end', margin: 0 }}
        backdropOpacity={0.6}
        animationIn="slideInUp"
        animationOut="slideOutDown"
      >
        <View style={styles.bottomSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetLotus}><Text style={{ fontSize: 28 }}>🏛️</Text></View>
          <Text style={styles.sheetTitle}>Upload Samaj Logo</Text>
          <Text style={styles.sheetSub}>Choose source for your logo</Text>
          <TouchableOpacity style={styles.sheetOption} onPress={() => pickImage('camera')} activeOpacity={0.8}>
            <View style={styles.sheetOptionIcon}><FontAwesome6 name="camera" size={18} color="#fff" /></View>
            <View>
              <Text style={styles.sheetOptionTitle}>Take a Photo</Text>
              <Text style={styles.sheetOptionSub}>Use your camera</Text>
            </View>
            <FontAwesome6 name="chevron-right" size={12} color="#a78845" style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.sheetOption} onPress={() => pickImage('gallery')} activeOpacity={0.8}>
            <View style={[styles.sheetOptionIcon, { backgroundColor: '#8b5cf6' }]}>
              <FontAwesome6 name="images" size={18} color="#fff" />
            </View>
            <View>
              <Text style={styles.sheetOptionTitle}>Choose from Gallery</Text>
              <Text style={styles.sheetOptionSub}>Pick an existing photo</Text>
            </View>
            <FontAwesome6 name="chevron-right" size={12} color="#a78845" style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.sheetCancel} onPress={() => setPickerVisible(false)}>
            <Text style={styles.sheetCancelText}>Cancel</Text>
          </TouchableOpacity>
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fdf6e3' },

  navBtn: {
    position: 'absolute', top: 52, left: 18,
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center', alignItems: 'center',
  },

  heroBanner: {
    backgroundColor: '#7b1c1c', paddingTop: 50, paddingBottom: 32,
    alignItems: 'center', overflow: 'hidden',
    borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
  },
  heroPattern: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', alignItems: 'center',
  },
  patternChar: { color: '#fff', fontFamily: 'serif' },
  lotusCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 2,
    borderColor: 'rgba(255,215,0,0.4)', justifyContent: 'center', alignItems: 'center', marginBottom: 14,
  },
  lotusEmoji: { fontSize: 40 },
  heroTitle: { fontSize: 28, fontWeight: '800', color: '#ffd700', letterSpacing: 2, fontFamily: 'serif' },
  heroSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.75)', letterSpacing: 3, marginTop: 4, textTransform: 'uppercase' },
  heroDivider: { marginTop: 14 },
  heroDividerText: { color: 'rgba(255,215,0,0.6)', fontSize: 16, letterSpacing: 8 },

  sectionCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 16,
    borderRadius: 20, padding: 20, shadowColor: '#7b1c1c',
    shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
    borderWidth: 1, borderColor: 'rgba(192,160,96,0.18)',
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  sectionIconWrap: {
    width: 28, height: 28, borderRadius: 8, backgroundColor: '#7b1c1c',
    justifyContent: 'center', alignItems: 'center', marginRight: 10,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#7b1c1c', letterSpacing: 0.8, textTransform: 'uppercase', marginRight: 10 },
  sectionLine: { flex: 1, height: 1.5, backgroundColor: '#f0e0c0' },

  avatarContainer: { alignSelf: 'center', marginBottom: 6, position: 'relative' },
  avatarPlaceholder: {
    width: 110, height: 110, borderRadius: 55, backgroundColor: '#fdf6e3',
    borderWidth: 3, borderColor: '#d4aa70', borderStyle: 'dashed',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarInnerRing: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#fff8ee', justifyContent: 'center', alignItems: 'center' },
  avatarImage: { width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: '#d4aa70' },
  avatarBadge: {
    position: 'absolute', bottom: 4, right: 4, width: 26, height: 26,
    borderRadius: 13, backgroundColor: '#7b1c1c', justifyContent: 'center',
    alignItems: 'center', borderWidth: 2, borderColor: '#fff',
  },
  avatarHint: { textAlign: 'center', color: '#a78845', fontSize: 12, marginBottom: 14, letterSpacing: 0.3 },
  photoActions: { flexDirection: 'row', gap: 10 },
  photoActionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, padding: 11, borderRadius: 10, borderWidth: 1.5, borderColor: '#c0392b',
  },
  photoUploadBtn: { backgroundColor: '#7b1c1c', borderColor: '#7b1c1c', flex: 2 },
  photoActionText: { fontSize: 13, fontWeight: '600' },

  inputWrapper: { marginBottom: 14 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#6b4c1e', marginBottom: 6, letterSpacing: 0.4, textTransform: 'uppercase' },
  required: { color: '#c0392b', fontSize: 13 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fdf6e3', borderWidth: 1.5,
    borderColor: '#e8d5b0', borderRadius: 12, minHeight: 48,
  },
  inputBoxFocused: { borderColor: '#c0392b', borderWidth: 2 },
  inputIconWrap: { width: 44, alignItems: 'center', justifyContent: 'center' },
  inputText: {
    flex: 1, fontSize: 14, color: '#2c1a0e',
    paddingVertical: 12, paddingRight: 12,
  },

  dropdownList: {
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#e8d5b0',
    borderRadius: 12, marginTop: 4, shadowColor: '#7b1c1c',
    shadowOpacity: 0.1, shadowRadius: 8, elevation: 6, overflow: 'hidden',
  },
  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: 1, borderColor: '#f0e0c0',
    backgroundColor: '#fffbf2',
  },
  searchInput: { flex: 1, fontSize: 13, color: '#2c1a0e', paddingVertical: 0 },
  noResultText: { textAlign: 'center', color: '#b8a882', fontSize: 13, paddingVertical: 16 },
  dropdownItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 13,
    borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  dropdownItemText: { fontSize: 14, color: '#2c1a0e' },

  submitSection: { paddingHorizontal: 16, paddingTop: 24 },
  submitBtn: {
    borderRadius: 16, overflow: 'hidden', elevation: 8,
    shadowColor: '#7b1c1c', shadowOpacity: 0.35, shadowRadius: 12,
    backgroundColor: '#7b1c1c',
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnInner: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    paddingVertical: 18, paddingHorizontal: 24, backgroundColor: '#7b1c1c',
  },
  submitBtnShine: {
    position: 'absolute', top: 0, left: 0, right: 0, height: '50%',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderTopLeftRadius: 16, borderTopRightRadius: 16,
  },
  submitBtnText: {
    color: '#ffd700', fontSize: 16, fontWeight: '800',
    letterSpacing: 1.2, textTransform: 'uppercase', fontFamily: 'serif',
  },
  cancelBtn: {
    alignItems: 'center', padding: 14, marginTop: 8,
  },
  cancelBtnText: { color: '#9b8060', fontSize: 14, fontWeight: '600', letterSpacing: 0.5 },

  bottomSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20, paddingBottom: 36, paddingTop: 12,
    borderTopWidth: 2, borderColor: '#d4aa70',
  },
  sheetHandle: { width: 40, height: 4, backgroundColor: '#e8d5b0', borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  sheetLotus: { alignItems: 'center', marginBottom: 8 },
  sheetTitle: { textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#7b1c1c', fontFamily: 'serif' },
  sheetSub: { textAlign: 'center', fontSize: 12, color: '#a78845', marginBottom: 20, marginTop: 4 },
  sheetOption: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fdf6e3', padding: 14, borderRadius: 14,
    marginBottom: 10, borderWidth: 1, borderColor: '#e8d5b0', gap: 14,
  },
  sheetOptionIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#7b1c1c', justifyContent: 'center', alignItems: 'center' },
  sheetOptionTitle: { fontSize: 14, fontWeight: '700', color: '#2c1a0e' },
  sheetOptionSub: { fontSize: 11, color: '#a78845', marginTop: 2 },
  sheetCancel: { alignItems: 'center', padding: 14, marginTop: 4 },
  sheetCancelText: { color: '#9b8060', fontSize: 14, fontWeight: '600', letterSpacing: 0.5 },
});
