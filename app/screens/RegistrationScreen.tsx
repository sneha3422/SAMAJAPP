import CustomAlert, { AlertButton, AlertType } from '@/components/CustomAlert';
import { FontAwesome6 } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect } from '@react-navigation/native';
import React, { memo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform, RefreshControl,
  ScrollView,
  StyleSheet,
  Text, TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Modal from "react-native-modal";


import {
  API,
  RoleAPI,
  SamajMasterAPI,
  SamajUserAPI,
  StateMasterAPI
} from '@/src/services/API';
import { router } from 'expo-router';
const { width } = Dimensions.get('window');

const OrnamentDivider = memo(() => (
  <View style={styles.ornamentRow}>
    <View style={styles.ornamentLine} />
    <Text style={styles.ornamentDiamond}>❖</Text>
    <View style={styles.ornamentLine} />
  </View>
));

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
        underlineColorAndroid="transparent"
        selectionColor="#c0392b"
        {...props}
      />
    </View>
  </View>
));


const Dropdown = memo(({ data, label, onSelect, placeholder, icon, required, value, loading }: any) => {
  const [open, setOpen]     = useState(false);
  const [search, setSearch] = useState('');

  const handleToggle = useCallback(() => {
    setOpen(o => {
      if (o) setSearch('');
      return !o;
    });
  }, []);

  const handleSelect = useCallback((item: any) => {
    onSelect(item);
    setOpen(false);
    setSearch('');
  }, [onSelect]);

  const safeData = Array.isArray(data) ? data : [];
  const filtered = safeData.filter((item: any) =>
    item[label]?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.inputWrapper}>
      <Text style={styles.fieldLabel}>
        {placeholder}{required && <Text style={styles.required}> *</Text>}
      </Text>

      <TouchableOpacity
        style={[styles.inputBox, open && styles.inputBoxFocused]}
        onPress={loading ? undefined : handleToggle}
        activeOpacity={loading ? 1 : 0.8}
      >
        {icon && (
          <View style={styles.inputIconWrap}>
            {loading
              ? <ActivityIndicator size="small" color="#a78845" />
              : <FontAwesome6 name={icon} size={13} color={open ? '#c0392b' : '#a78845'} />
            }
          </View>
        )}
        <Text style={[styles.inputText, { flex: 1 }, !value && { color: '#b8a882' }]}>
          {loading ? `Loading ${placeholder}...` : (value || `Select ${placeholder}`)}
        </Text>
        {!loading && (
          <FontAwesome6
            name={open ? 'chevron-up' : 'chevron-down'}
            size={12} color="#a78845" style={{ marginRight: 12 }}
          />
        )}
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
              filtered.map((item: any, idx: number) => (
                <TouchableOpacity
                  key={item.Id?.toString() || idx.toString()}
                  style={[styles.dropdownItem, idx === filtered.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => handleSelect(item)}
                >
                  <Text style={styles.dropdownItemText}>{item[label]}</Text>
                  {value === item[label] && (
                    <FontAwesome6 name="check" size={11} color="#c0392b" />
                  )}
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
});


const DropdownStatic = memo(({ data, onSelect, placeholder, icon, required, value }: any) => {
  const [open, setOpen]     = useState(false);
  const [search, setSearch] = useState('');

  const handleToggle = useCallback(() => {
    setOpen(o => {
      if (o) setSearch('');
      return !o;
    });
  }, []);

  const handleSelect = useCallback((item: string) => {
    onSelect(item);
    setOpen(false);
    setSearch('');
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
                  {value === item && (
                    <FontAwesome6 name="check" size={11} color="#c0392b" />
                  )}
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
});

const RadioGroup = memo(({ label, options, value, onChange, required }: any) => (
  <View style={styles.inputWrapper}>
    <Text style={styles.fieldLabel}>
      {label}{required && <Text style={styles.required}> *</Text>}
    </Text>
    <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
      {options.map((opt: string) => (
        <TouchableOpacity
          key={opt}
          style={[styles.radioBtn, value === opt && styles.radioBtnActive]}
          onPress={() => onChange(opt)}
          activeOpacity={0.8}
        >
          <View style={[styles.radioCircle, value === opt && styles.radioCircleActive]}>
            {value === opt && <View style={styles.radioInner} />}
          </View>
          <Text style={[styles.radioLabel, value === opt && styles.radioLabelActive]}>{opt}</Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
));

const INITIAL_FORM = {
  SamajId: '', SamajName: '',
  FullName: '', UserName: '', Password: '',
  MobileNo: '', Email: '',
  Dob: '', Gender: '', MartialStatus: '',
  Profession: '', Education: '',
  State: '', City: '', Address: '', Image: '', AadharNo: '',
  RoleId: '', RoleName: '',
};

export default function RegisterScreen({ route, navigation }: any) {
  const isInner = route?.params?.inner === true;
  const [samajList, setSamajList] = useState<any[]>([]);
  const [roles, setRoles]         = useState<any[]>([]);
  const [states, setStates]       = useState<any[]>([]);
  const [cities, setCities]       = useState<any[]>([]);
  const [image, setImage]         = useState<string | null>(null);
  const [visible, setVisible]     = useState(false);
  const [showDate, setShowDate]   = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [refreshing, setRefreshing]     = useState(false);
  const [dataLoading, setDataLoading]   = useState(true);
  const [cityLoading, setCityLoading]   = useState(false);
  const [alertCfg, setAlertCfg] = useState<{
    visible: boolean; type: AlertType; title: string; message: string;
    buttons?: AlertButton[];
  }>({ visible: false, type: 'info', title: '', message: '' });

  const showAlert = useCallback((
    type: AlertType, title: string, message: string, buttons?: AlertButton[]
  ) => setAlertCfg({ visible: true, type, title, message, buttons }), []);

  const hideAlert = useCallback(() =>
    setAlertCfg(prev => ({ ...prev, visible: false })), []);

  const [form, setForm] = useState(INITIAL_FORM);

  const handleChange = useCallback((key: string, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleSamajSelect = useCallback((v: any) => {
    setForm(prev => ({ ...prev, SamajId: String(v.Id ?? ''), SamajName: v.SamajName }));
  }, []);

  const handleStateSelect = useCallback((v: any) => {
    setForm(prev => ({ ...prev, State: v.state_name, City: '' }));
    loadCities(v.state_id);
  }, []);

  const handleRoleSelect = useCallback((v: any) => {
    setForm(prev => ({ ...prev, RoleId: String(v.ID ?? ''), RoleName: v.RoleName }));
  }, []);

  const handleCitySelect       = useCallback((v: any)    => handleChange('City', v.CityName), [handleChange]);
  const handleProfessionSelect = useCallback((v: string) => handleChange('Profession', v), [handleChange]);
  const handleEducationSelect  = useCallback((v: string) => handleChange('Education', v), [handleChange]);
  const handleGenderChange     = useCallback((v: string) => handleChange('Gender', v), [handleChange]);
  const handleMaritalChange    = useCallback((v: string) => handleChange('MartialStatus', v), [handleChange]);

  const requestPermission = async (type: "camera" | "gallery") => {
    const permission = type === "camera"
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert('warning', 'Permission Required', 'Please allow access to continue.');
      return false;
    }
    return true;
  };

  const pickImage = async (type: "camera" | "gallery") => {
    setVisible(false);
    if (!await requestPermission(type)) return;
    const result = type === "camera"
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!result.canceled) setImage(result.assets[0].uri);
  };


  const loadSamaj  = async () => { try { const data = await SamajMasterAPI.getAll(); setSamajList(Array.isArray(data) ? data : []); } catch { setSamajList([]); } };
  const loadRoles  = async () => { try { const data = await RoleAPI.getAll(); setRoles(Array.isArray(data) ? data : []); } catch { setRoles([]); } };
  const loadStates = async () => { try { const data = await StateMasterAPI.getAll(); setStates(Array.isArray(data) ? data : []); } catch { setStates([]); } };
  const loadCities = async (stateId: string) => { setCityLoading(true); try { const data = await StateMasterAPI.getCities(stateId); setCities(Array.isArray(data) ? data : []); } catch { setCities([]); } finally { setCityLoading(false); } };

  useEffect(() => {
    Promise.all([loadSamaj(), loadRoles(), loadStates()]).finally(() => setDataLoading(false));
  }, []);

  useFocusEffect(useCallback(() => { loadSamaj(); }, []));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try { await Promise.all([loadSamaj(), loadRoles(), loadStates()]); } catch {}
    setRefreshing(false);
  }, []);

  const validate = () => {
    if (!form.SamajId)                        return "Please select your Samaj";
    if (isInner && !form.RoleName)            return "Please select your Role";
    if (!form.FullName.trim())                return "Full Name is required";
    if (!form.UserName.trim())                return "User Name is required";
    if (!form.Password)                       return "Password is required";
    if (!/^[6-9]\d{9}$/.test(form.MobileNo)) return "Enter a valid 10-digit mobile number";
     if (!/^\d{12}$/.test(form.AadharNo)) return "Enter a valid 12-digit Aadhar number";
    if (!/\S+@\S+\.\S+/.test(form.Email))     return "Enter a valid email address";
    if (!form.Dob)                            return "Date of Birth is required";
    if (!form.Gender)                         return "Please select Gender";
    if (!form.MartialStatus)                  return "Please select Marital Status";
    if (!form.Profession)                     return "Please select Profession";
    if (!form.Education)                      return "Please select Education";
    if (!form.State)                          return "Please select State";
    if (!form.City)                           return "Please select City";
    if (!form.Address.trim())                 return "Address is required";
    return "";
  };

  const resetAll = useCallback(() => {
    setForm(INITIAL_FORM);
    setImage(null);
    setCities([]);           
    setShowPassword(false);
  }, []);

  const handleSubmit = async () => {
    const error = validate();
    if (error) return showAlert('warning', 'Incomplete Form', error);

    setSubmitting(true);

    let uploadedImage = form.Image;
    if (image && !uploadedImage) {
      try {
        const res = await API.uploadImage(image);
        uploadedImage = res.fileName ?? '';
      } catch {
        showAlert('error', 'Upload Failed', 'Could not upload photo. Please try again.');
        setSubmitting(false);
        return;
      }
    }

    const { SamajName, RoleName, ...formData } = form;

    const payload = {
      Id: "00000000-0000-0000-0000-000000000000",
      ...formData,
      Image: uploadedImage || undefined,
      CreatedBy: 'SUPERADMIN',
      CreatedOn: new Date().toISOString(),
      Status: isInner ? 0 : 1,
      RoleId: isInner ? form.RoleId : "116372DB-725B-4B06-B60E-1E55F2DCCB47",
    };

    try {
      const result = await SamajUserAPI.save(payload);

      if (result && typeof result === 'object' && (result.error || result.Error || result.status === 500)) {
        const serverMsg = result.message || result.Message || result.error || result.Error || 'Registration failed on server.';
        showAlert('error', 'Registration Failed', String(serverMsg));
        return;
      }
      if (!result.includes('success')) {
   showAlert('error', 'Registration Failed', String(result.toString()));
        return;
}
      showAlert('success', 'Registration Complete!', 'Your registration is complete.', [{
        text: 'Okay',
        onPress: () => { resetAll(); if (isInner) { navigation.goBack(); } else { router.replace('/(tabs)'); } },
      }]);
    } catch (err: any) {
      const data = err?.response?.data;
      const msg = (typeof data === 'object' && data !== null)
        ? (data.message || data.Message || data.title || data.Title || JSON.stringify(data))
        : (typeof data === 'string' && data ? data : (err?.message || 'Could not save. Please try again.'));
      showAlert('error', 'Registration Failed', String(msg));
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
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7b1c1c']} tintColor="#7b1c1c" />
        }
      >
        <View style={styles.heroBanner}>
          <View style={styles.heroPattern}>
            {[...Array(6)].map((_, i) => (
              <Text key={i} style={[styles.patternChar, { opacity: 0.08 + i * 0.02, fontSize: 28 + i * 4 }]}>ॐ</Text>
            ))}
          </View>
          {isInner && (
            <TouchableOpacity style={styles.drawerBtn} onPress={() => navigation.openDrawer()} activeOpacity={0.8}>
              <FontAwesome6 name="bars" size={20} color="#ffd700" />
            </TouchableOpacity>
          )}
          <View style={styles.lotusCircle}><Text style={styles.lotusEmoji}>🪷</Text></View>
          <Text style={styles.heroTitle}>समाज पंजीकरण</Text>
          <Text style={styles.heroSubtitle}>Samaj Member Registration</Text>
          <View style={styles.heroDivider}><Text style={styles.heroDividerText}>❈ ❈ ❈</Text></View>
        </View>

        <View style={styles.progressRow}>
          {['Identity', 'Personal', 'Academic', 'Location'].map((step, i) => (
            <View key={step} style={styles.progressChip}>
              <View style={styles.progressDot}><Text style={styles.progressNum}>{i + 1}</Text></View>
              <Text style={styles.progressLabel}>{step}</Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionCard}>
          <SectionHeader icon="camera" title="Profile Photo" />
          <TouchableOpacity style={styles.avatarContainer} onPress={() => setVisible(true)} activeOpacity={0.8}>
            {image
              ? <Image source={{ uri: image }} style={styles.avatarImage} />
              : <View style={styles.avatarPlaceholder}>
                  <View style={styles.avatarInnerRing}>
                    <FontAwesome6 name="user" size={40} color="#c0a060" />
                  </View>
                </View>
            }
            <View style={styles.avatarBadge}><FontAwesome6 name="pen" size={10} color="#fff" /></View>
          </TouchableOpacity>
          <Text style={styles.avatarHint}>Tap to upload your photo</Text>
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
          <SectionHeader icon="om" title="Samaj & Identity" />

          <Dropdown
            data={samajList}
            label="SamajName"
            placeholder="Samaj"
            icon="users"
            required
            value={form.SamajName}
            onSelect={handleSamajSelect}
            loading={dataLoading}
          />

          {isInner && (
            <Dropdown
              data={roles}
              label="RoleName"
              placeholder="Role"
              icon="user-shield"
              required
              value={form.RoleName}
              onSelect={handleRoleSelect}
              loading={dataLoading}
            />
          )}

          <LabeledInput
            label="Full Name" icon="user-pen" required
            value={form.FullName}
            placeholder="Enter your full name"
            onChangeText={(v: string) => handleChange('FullName', v)}
          />

          <LabeledInput
            label="UserName" icon="user" required
            value={form.UserName}
            placeholder="Enter your user name"
            onChangeText={(v: string) => handleChange('UserName', v)}
          />

          {/* Password with show/hide */}
          <View style={styles.inputWrapper}>
            <Text style={styles.fieldLabel}>
              Password <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.inputBox}>
              <View style={styles.inputIconWrap}>
                <FontAwesome6 name="key" size={13} color="#a78845" />
              </View>
              <TextInput
                style={styles.inputText}
                value={form.Password}
                placeholder="Enter your password"
                placeholderTextColor="#b8a882"
                secureTextEntry={!showPassword}
                onChangeText={(v: string) => handleChange('Password', v)}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ paddingHorizontal: 12 }}>
                <FontAwesome6 name={showPassword ? "eye" : "eye-slash"} size={14} color="#a78845" />
              </TouchableOpacity>
            </View>
          </View>

          <LabeledInput
            label="Mobile Number" icon="mobile-screen" required
            value={form.MobileNo}
            placeholder="10-digit mobile"
            keyboardType="number-pad"
            maxLength={10}
            onChangeText={(v: string) => handleChange('MobileNo', v)}
          />
          <LabeledInput
            label="Aadhar Number" icon="id-card" required
            value={form.AadharNo}
            placeholder="12-digit Aadhar"
            keyboardType="number-pad"
            maxLength={12}
            onChangeText={(v: string) => handleChange('AadharNo', v)}
          />

          <LabeledInput
            label="Email Address" icon="envelope" required
            value={form.Email}
            placeholder="yourname@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            onChangeText={(v: string) => handleChange('Email', v)}
          />
        </View>

        {/* ══ SECTION 3 — PERSONAL DETAILS ══ */}
        <View style={styles.sectionCard}>
          <SectionHeader icon="heart" title="Personal Details" />

          {/* Date of Birth */}
          <View style={styles.inputWrapper}>
            <Text style={styles.fieldLabel}>Date of Birth <Text style={styles.required}>*</Text></Text>
            <TouchableOpacity
              style={[styles.inputBox, showDate && styles.inputBoxFocused]}
              onPress={() => setShowDate(true)}
              activeOpacity={0.8}
            >
              <View style={styles.inputIconWrap}>
                <FontAwesome6 name="calendar-days" size={13} color={showDate ? '#c0392b' : '#a78845'} />
              </View>
              <Text style={[styles.inputText, !form.Dob && { color: '#b8a882' }]}>
                {form.Dob || 'Select Date of Birth'}
              </Text>
              <FontAwesome6 name="chevron-right" size={11} color="#a78845" style={{ marginRight: 12 }} />
            </TouchableOpacity>
          </View>
          {showDate && (
            <DateTimePicker
              value={form.Dob ? new Date(form.Dob) : new Date()}
              mode="date"
              maximumDate={new Date()}
              onChange={(e, date: any) => {
                setShowDate(false);
                if (date) handleChange('Dob', date.toISOString().split('T')[0]);
              }}
            />
          )}

          <RadioGroup label="Gender" options={['Male', 'Female', 'Other']} value={form.Gender} onChange={handleGenderChange} required />
          <RadioGroup label="Marital Status" options={['Married', 'Unmarried']} value={form.MartialStatus} onChange={handleMaritalChange} required />
        </View>

        <View style={styles.sectionCard}>
          <SectionHeader icon="briefcase" title="Profession & Education" />

          <DropdownStatic
            data={['Job', 'Business', 'Student', 'Self-Employed', 'Retired', 'Homemaker', 'Doctor', 'Engineer', 'Teacher', 'Artist', 'CA','Government Employee', 'Other']}
            placeholder="Profession"
            icon="briefcase"
            required
            value={form.Profession}
            onSelect={handleProfessionSelect}
          />

          <DropdownStatic
            data={['Below 10th', '10th', '12th', 'Diploma', 'Graduate', 'Post Graduate', 'Doctorate']}
            placeholder="Education"
            icon="graduation-cap"
            required
            value={form.Education}
            onSelect={handleEducationSelect}
          />
        </View>

        <View style={styles.sectionCard}>
          <SectionHeader icon="location-dot" title="Location & Address" />

          <Dropdown
            data={states}
            label="state_name"
            placeholder="State"
            icon="map"
            required
            value={form.State}
            onSelect={handleStateSelect}
            loading={dataLoading}
          />

          <Dropdown
            data={cities}
            label="CityName"
            placeholder="City"
            icon="city"
            required
            value={form.City}
            onSelect={handleCitySelect}
            loading={cityLoading}
          />

          <LabeledInput
            label="Full Address" icon="house" required
            value={form.Address}
            placeholder="Enter your complete address"
            multiline
            numberOfLines={3}
            onChangeText={(v: string) => handleChange('Address', v)}
          />
        </View>

        <View style={styles.submitSection}>
          <OrnamentDivider />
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
                    <FontAwesome6 name="paper-plane" size={16} color="#fff" style={{ marginRight: 10 }} />
                    <Text style={styles.submitBtnText}>Complete Registration</Text>
                  </>
              }
            </View>
            <View style={styles.submitBtnShine} />
          </TouchableOpacity>
         <Text style={styles.submitNote}>
  Already have an account?{' '}
  <Text
    style={styles.loginLink}
    onPress={() => router.replace('/(tabs)')}
  >
    Login here
  </Text>
</Text>
        </View>

        <Modal
          isVisible={visible}
          onBackdropPress={() => setVisible(false)}
          style={{ justifyContent: 'flex-end', margin: 0 }}
          backdropOpacity={0.6}
          animationIn="slideInUp"
          animationOut="slideOutDown"
        >
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetLotus}><Text style={{ fontSize: 28 }}>🪷</Text></View>
            <Text style={styles.sheetTitle}>Upload Profile Photo</Text>
            <Text style={styles.sheetSub}>Choose source for your photo</Text>
            <TouchableOpacity style={styles.sheetOption} onPress={() => pickImage("camera")} activeOpacity={0.8}>
              <View style={styles.sheetOptionIcon}><FontAwesome6 name="camera" size={18} color="#fff" /></View>
              <View>
                <Text style={styles.sheetOptionTitle}>Take a Photo</Text>
                <Text style={styles.sheetOptionSub}>Use your camera</Text>
              </View>
              <FontAwesome6 name="chevron-right" size={12} color="#a78845" style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetOption} onPress={() => pickImage("gallery")} activeOpacity={0.8}>
              <View style={[styles.sheetOptionIcon, { backgroundColor: '#8b5cf6' }]}>
                <FontAwesome6 name="images" size={18} color="#fff" />
              </View>
              <View>
                <Text style={styles.sheetOptionTitle}>Choose from Gallery</Text>
                <Text style={styles.sheetOptionSub}>Pick an existing photo</Text>
              </View>
              <FontAwesome6 name="chevron-right" size={12} color="#a78845" style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetCancel} onPress={() => setVisible(false)}>
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Modal>

        <View style={{ height: 40 }} />
      </ScrollView>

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

  heroBanner: {
    backgroundColor: '#7b1c1c', paddingTop: 50, paddingBottom: 32,
    alignItems: 'center', overflow: 'hidden',
    borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
  },
  drawerBtn: {
    position: 'absolute', top: 48, left: 16,
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: 'rgba(255,215,0,0.15)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,215,0,0.3)',
    zIndex: 10,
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
  loginLink: { color: '#7b1c1c', fontWeight: '600' },

  progressRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 18,
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: -1,
    borderRadius: 16, shadowColor: '#7b1c1c', shadowOpacity: 0.12,
    shadowRadius: 8, elevation: 5, marginBottom: 8,
  },
  progressChip: { alignItems: 'center', flex: 1 },
  progressDot: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: '#7b1c1c',
    justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  progressNum: { color: '#ffd700', fontSize: 11, fontWeight: '700' },
  progressLabel: { color: '#7b1c1c', fontSize: 10, fontWeight: '600' },

  ornamentRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 20, paddingHorizontal: 10 },
  ornamentLine: { flex: 1, height: 1, backgroundColor: '#d4aa70' },
  ornamentDiamond: { color: '#d4aa70', fontSize: 16, marginHorizontal: 10 },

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
  searchInput: {
    flex: 1, fontSize: 13, color: '#2c1a0e',
    paddingVertical: 0,
  },
  noResultText: {
    textAlign: 'center', color: '#b8a882',
    fontSize: 13, paddingVertical: 16,
  },
  dropdownItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 13,
    borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  dropdownItemText: { fontSize: 14, color: '#2c1a0e' },

  radioBtn: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 10, borderWidth: 1.5, borderColor: '#e8d5b0',
    backgroundColor: '#fdf6e3', gap: 8, flex: 1, justifyContent: 'center',
  },
  radioBtnActive: { backgroundColor: '#fff0f0', borderColor: '#c0392b' },
  radioCircle: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#c0a060', justifyContent: 'center', alignItems: 'center' },
  radioCircleActive: { borderColor: '#c0392b' },
  radioInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#c0392b' },
  radioLabel: { fontSize: 13, color: '#6b4c1e', fontWeight: '600' },
  radioLabelActive: { color: '#c0392b' },

  submitSection: { paddingHorizontal: 16, paddingTop: 8 },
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
  submitNote: { textAlign: 'center', color: '#a78845', fontSize: 17, marginTop: 12, letterSpacing: 0.3 },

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
