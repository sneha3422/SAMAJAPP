import React, { useCallback, useRef, useState } from 'react';
import {ActivityIndicator,Dimensions,Image,KeyboardAvoidingView,Modal,Platform,RefreshControl,ScrollView,StatusBar,StyleSheet,Text,TextInput,TouchableOpacity,View,} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { FontAwesome6 } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
// import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
// import * as ExpoLocation from 'expo-location';
import { API, EventAPI, EventGalleryApi, EventRegApi } from '@/src/services/API';
import { EventM } from '@/types/EventM';
import { EventRegM } from '@/types/EventRegM';
import { Eventgallery } from '@/types/Eventgallery';
import CustomAlert, { AlertType, AlertButton } from '@/components/CustomAlert';

const { width } = Dimensions.get('window');
const IMG_BASE = 'https://aonapps.in:6070/SamajApi/api/FileUpload/GetImage/';

const EVENT_CATEGORIES = ['Cultural', 'Religious', 'Sports', 'Social', 'Educational', 'Other'];


function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}


function toISOTime(d: Date): string {
  const h   = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `2000-01-01T${h}:${min}:00`;
}

function toDisplayTime(value: string): string {
  if (!value) return '';
  const d = new Date(value);
  if (!isNaN(d.getTime())) {
    let h = d.getHours();
    const min = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${min} ${ampm}`;
  }
  return value; 
}

function parseTimeStr(str: string): Date {
  if (!str) return new Date();
  const d = new Date(str);
  if (!isNaN(d.getTime())) return d;
  const base = new Date();
  const match = str.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (match) {
    let h = parseInt(match[1], 10);
    const min = parseInt(match[2], 10);
    const ampm = match[3]?.toUpperCase();
    if (ampm === 'PM' && h !== 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    base.setHours(h, min, 0, 0);
  }
  return base;
}

function formatDate(d?: Date | string | null): string {
  if (!d) return '—';
  const dt = new Date(d as string);
  if (isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

const OrnamentDivider = () => (
  <View style={styles.ornamentRow}>
    <View style={styles.ornamentLine} />
    <Text style={styles.ornamentDiamond}>❖</Text>
    <View style={styles.ornamentLine} />
  </View>
);

function Field({
  label, value, onChangeText, placeholder, multiline, keyboardType, required,
  error, maxLength,
}: {
  label: string; value: string; onChangeText: (t: string) => void;
  placeholder?: string; multiline?: boolean;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad';
  required?: boolean;
  error?: string;
  maxLength?: number;
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>
        {label}{required ? <Text style={{ color: '#c0392b' }}> *</Text> : null}
      </Text>
      <TextInput
        style={[
          styles.fieldInput,
          multiline && { height: 80, textAlignVertical: 'top' },
          !!error && styles.fieldInputError,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder ?? label}
        placeholderTextColor="#c0a060"
        multiline={multiline}
        keyboardType={keyboardType}
        maxLength={maxLength}
      />
      {!!error && (
        <View style={styles.fieldErrorRow}>
          <FontAwesome6 name="circle-exclamation" size={11} color="#c0392b" />
          <Text style={styles.fieldErrorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

function DatePickerField({
  label, value, onChange, required, show, onOpen, onClose,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  show: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const dateValue = value && !isNaN(new Date(value).getTime()) ? new Date(value) : new Date();

  const handleChange = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') onClose(); 
    if (selected) onChange(toISODate(selected));
  };

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>
        {label}{required ? <Text style={{ color: '#c0392b' }}> *</Text> : null}
      </Text>
      <TouchableOpacity
        style={[styles.fieldInput, styles.pickerTrigger]}
        onPress={onOpen}
        activeOpacity={0.7}
      >
        <Text style={[styles.pickerTriggerText, !value && { color: '#c0a060' }]}>
          {value ? formatDate(value) : `Select ${label}`}
        </Text>
        <FontAwesome6 name="calendar" size={14} color="#b5830a" />
      </TouchableOpacity>

      {show && (
        <>
          <DateTimePicker
            value={dateValue}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleChange}
          />
          {Platform.OS === 'ios' && (
            <TouchableOpacity style={styles.pickerDoneBtn} onPress={onClose}>
              <Text style={styles.pickerDoneText}>Done</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
}

function TimePickerField({
  label, value, onChange, show, onOpen, onClose,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const timeValue = value ? parseTimeStr(value) : new Date();

  const handleChange = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') onClose();
    if (selected) onChange(toISOTime(selected)); 
  };

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity
        style={[styles.fieldInput, styles.pickerTrigger]}
        onPress={onOpen}
        activeOpacity={0.7}
      >
        <Text style={[styles.pickerTriggerText, !value && { color: '#c0a060' }]}>
          {value ? toDisplayTime(value) : `Select ${label}`}
        </Text>
        <FontAwesome6 name="clock" size={14} color="#b5830a" />
      </TouchableOpacity>

      {show && (
        <>
          <DateTimePicker
            value={timeValue}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            is24Hour={false}
            onChange={handleChange}
          />
          {Platform.OS === 'ios' && (
            <TouchableOpacity style={styles.pickerDoneBtn} onPress={onClose}>
              <Text style={styles.pickerDoneText}>Done</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
}

function CategoryPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>Category</Text>
      <View style={styles.categoryRow}>
        {EVENT_CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.catChip, value === cat && styles.catChipActive]}
            onPress={() => onChange(cat)}
            activeOpacity={0.7}
          >
            <Text style={[styles.catChipText, value === cat && styles.catChipTextActive]}>
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <TouchableOpacity style={styles.toggleRow} onPress={() => onChange(!value)} activeOpacity={0.7}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <View style={[styles.toggleTrack, value && styles.toggleTrackOn]}>
        <View style={[styles.toggleThumb, value && styles.toggleThumbOn]} />
      </View>
    </TouchableOpacity>
  );
}

export default function EventScreen({ navigation }: any) {
  const [events,        setEvents]        = useState<EventM[]>([]);
  const [registrations, setRegistrations] = useState<EventRegM[]>([]);
  const [regLoading,    setRegLoading]    = useState<string | null>(null); 
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);
  const [userRole,      setUserRole]      = useState('');
  const [userId,        setUserId]        = useState('');
  const [samajId,       setSamajId]       = useState('');

  const [showForm,   setShowForm]   = useState(false);
  const [saving,     setSaving]     = useState(false);

  const [selectedEvent, setSelectedEvent] = useState<EventM | null>(null);

  const [showEventDatePicker,  setShowEventDatePicker]  = useState(false);
  const [showStartTimePicker,  setShowStartTimePicker]  = useState(false);
  const [showEndTimePicker,    setShowEndTimePicker]    = useState(false);
  const [showDeadlinePicker,   setShowDeadlinePicker]   = useState(false);

  const [imgLoading, setImgLoading] = useState(false);

  const [showGallery,      setShowGallery]      = useState(false);
  const [galleryEvent,     setGalleryEvent]     = useState<EventM | null>(null);
  const [galleryImages,    setGalleryImages]    = useState<Eventgallery[]>([]);
  const [galleryLoading,   setGalleryLoading]   = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);

  const [showBannerPicker,  setShowBannerPicker]  = useState(false);
  const [showGalleryPicker, setShowGalleryPicker] = useState(false);

  const [viewerUri,  setViewerUri]  = useState('');
  const [showViewer, setShowViewer] = useState(false);

  // ── MAP STATE — commented out ──────────────────────────────────────────────
  // const [showLocationPicker, setShowLocationPicker] = useState(false);
  // const [markerCoord, setMarkerCoord] = useState<{ latitude: number; longitude: number } | null>(null);
  // const [mapRegion, setMapRegion] = useState({ latitude: 22.3511148, longitude: 78.6677428, latitudeDelta: 8, longitudeDelta: 8 });
  // const [locLoading, setLocLoading] = useState(false);
  // const [detectedAddress, setDetectedAddress] = useState('');
  // const [detectedStreet, setDetectedStreet] = useState('');
  // const [detectedCity, setDetectedCity] = useState('');
  // const mapRef = useRef<MapView>(null);
  // const wasShowingForm = useRef(false);
  // const [locationSearch, setLocationSearch] = useState('');
  // const [searchLoading, setSearchLoading] = useState(false);
  // type PlaceSuggestion = { displayName: string; lat: number; lon: number; extent?: [number,number,number,number]; street?: string; city?: string };
  // const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  // const [showSuggestions, setShowSuggestions] = useState(false);
  // const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // ─────────────────────────────────────────────────────────────────────────

  const [alertCfg, setAlertCfg] = useState<{
    visible: boolean; type: AlertType; title: string; message: string;
    buttons?: AlertButton[];
  }>({ visible: false, type: 'info', title: '', message: '' });

  const showAlert = useCallback((type: AlertType, title: string, message: string, buttons?: AlertButton[]) =>
    setAlertCfg({ visible: true, type, title, message, buttons }), []);
  const hideAlert = useCallback(() =>
    setAlertCfg(prev => ({ ...prev, visible: false })), []);

  const blankForm = (): Partial<EventM> => ({
    EventTitle: '', ShortDescription: '', EBImage: '',
    EventCategory: '', EventDate: '', StartTime: '', EndTime: '',
    RDeadline: '',
    VenuName: '', Address: '', City: '', Map: '',
    OrganizerName: '', ContactNo: '',
    Email: '', MaximumMembers: '',
  });
  const [form, setForm] = useState<Partial<EventM>>(blankForm());
  const setF = (key: keyof EventM, val: any) => setForm(prev => ({ ...prev, [key]: val }));

  const [formErrors, setFormErrors] = useState<{ contactNo?: string; email?: string }>({});
  const setFieldError = (key: 'contactNo' | 'email', msg: string) =>
    setFormErrors(prev => ({ ...prev, [key]: msg }));
  const clearFieldError = (key: 'contactNo' | 'email') =>
    setFormErrors(prev => ({ ...prev, [key]: undefined }));

  const handleContactChange = (val: string) => {
    // Allow only digits, max 10
    const digits = val.replace(/[^0-9]/g, '').slice(0, 10);
    setF('ContactNo', digits);
    if (digits.length > 0 && digits.length < 10) {
      setFieldError('contactNo', 'Mobile number must be exactly 10 digits');
    } else {
      clearFieldError('contactNo');
    }
  };

  const validateEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleEmailChange = (val: string) => {
    setF('Email', val);
    if (val.trim().length > 0 && !validateEmail(val)) {
      setFieldError('email', 'Enter a valid email address (e.g. name@example.com)');
    } else {
      clearFieldError('email');
    }
  };

  const loadData = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem('samaj_user');
      const user   = stored ? JSON.parse(stored) : null;
      setUserRole(user?.RoleName ?? '');
      setUserId(user?.Id ?? user?.UserId ?? '');
      const sid: string = user?.SamajId ?? '';
      setSamajId(sid);

      const [data, regs] = await Promise.all([
        EventAPI.getAll(),
        EventRegApi.getAll().catch(() => []),
      ]);
      setEvents(
        Array.isArray(data)
          ? data.filter((e: EventM) =>
              !e.DelFlag &&
              (!sid || String(e.SamajId ?? '').toLowerCase() === sid.toLowerCase())
            )
          : []
      );
      setRegistrations(Array.isArray(regs) ? regs : []);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    loadData();
  }, [loadData]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const launchPick = async (
    type: 'camera' | 'gallery',
    opts: { aspect?: [number, number]; quality?: number }
  ) => {
    const perm = type === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAlert('warning', 'Permission Denied', 'Please allow access to continue.');
      return null;
    }
    const r = type === 'camera'
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: opts.aspect ?? [1, 1], quality: opts.quality ?? 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: opts.aspect ?? [1, 1], quality: opts.quality ?? 0.8 });
    return r.canceled ? null : r.assets[0].uri;
  };

  const handlePickBannerImage = () => setShowBannerPicker(true);

  const pickBannerImage = async (type: 'camera' | 'gallery') => {
    setShowBannerPicker(false);
    const uri = await launchPick(type, { aspect: [16, 9], quality: 0.8 });
    if (!uri) return;
    setImgLoading(true);
    try {
      const uploaded = await API.uploadImage(uri);
      const filename = typeof uploaded === 'string' ? uploaded : uploaded?.fileName ?? uploaded?.FileName ?? '';
      setF('EBImage', filename);
    } catch {
      showAlert('error', 'Upload Failed', 'Could not upload image. Please try again.');
    } finally {
      setImgLoading(false);
    }
  };

  const handleSave = async () => {
    if (!form.EventTitle?.trim()) {
      showAlert('warning', 'Validation', 'Event Title is required.');
      return;
    }
    if (!form.EventDate) {
      showAlert('warning', 'Validation', 'Event Date is required.');
      return;
    }
    if (!form.VenuName?.trim()) {
      showAlert('warning', 'Validation', 'Venue Name is required.');
      return;
    }
    if (!form.Address?.trim()) {
      showAlert('warning', 'Validation', 'Address is required.');
      return;
    }
    if (!form.City?.trim()) {
      showAlert('warning', 'Validation', 'City is required.');
      return;
    }
    if (form.ContactNo && form.ContactNo.trim().length > 0) {
      if (!/^\d{10}$/.test(form.ContactNo.trim())) {
        setFieldError('contactNo', 'Mobile number must be exactly 10 digits');
        showAlert('warning', 'Validation', 'Contact number must be exactly 10 digits.');
        return;
      }
    }
    // Email validation
    if (form.Email && form.Email.trim().length > 0) {
      if (!validateEmail(form.Email)) {
        setFieldError('email', 'Enter a valid email address (e.g. name@example.com)');
        showAlert('warning', 'Validation', 'Please enter a valid email address.');
        return;
      }
    }
    setSaving(true);
    try {
      const orNull = (v?: string) => (v && v.trim() ? v.trim() : undefined);

      const payload: EventM = {
        ...form,
        Location: [form.VenuName, form.Address, form.City].filter(Boolean).join(', ') || undefined,
        SamajId:    orNull(samajId),
        CreatedBy:  orNull(userId),
        CreatedOn:  new Date().toISOString(),
        DelFlag:    0,
        EventDate:  orNull(form.EventDate  as string),
        StartTime:  orNull(form.StartTime  as string),
        EndTime:    orNull(form.EndTime    as string),
        RDeadline:  orNull(form.RDeadline  as string),
        EBImage:    orNull(form.EBImage),
        VenuName:   orNull(form.VenuName),
        Address:    orNull(form.Address),
        City:       orNull(form.City),
        Map:        orNull(form.Map),
        OrganizerName:  orNull(form.OrganizerName),
        ContactNo:      orNull(form.ContactNo),
        Email:          orNull(form.Email),
        MaximumMembers: orNull(form.MaximumMembers),
        ShortDescription: orNull(form.ShortDescription),
        EventTitle: form.EventTitle?.trim(),
        EventCategory: orNull(form.EventCategory),
      } as EventM;

      const result = await EventAPI.save(payload);

      if (result === false || result === null ||
          (result && (result.success === false || result.Status === 0 || result.status === 'error'))) {
        showAlert('error', 'Error', result?.message || result?.Message || 'Failed to save event. Please try again.');
        return;
      }

      showAlert('success', 'Success', 'Event saved successfully!', [
        {
          text: 'OK', style: 'default',
          onPress: () => {
            setShowForm(false);
            setForm(blankForm());
            loadData();
          },
        },
      ]);
    } catch (err: any) {
      const msg = err?.response?.data?.message
        || err?.response?.data?.Message
        || err?.message
        || 'Failed to save event. Please try again.';
      showAlert('error', 'Error', msg);
    } finally {
      setSaving(false);
    }
  };

  const isRegistered = (eventId?: string) =>
    !!eventId && registrations.some(
      r => String(r.EventID).toLowerCase() === String(eventId).toLowerCase()
        && String(r.UserID).toLowerCase()  === userId.toLowerCase()
    );

  const handleRegister = async (ev: EventM) => {
    const stored = await AsyncStorage.getItem('samaj_user');
    const user   = stored ? JSON.parse(stored) : null;
    const uid    = user?.Id ?? user?.UserId ?? '';
    const sid    = user?.SamajId ?? samajId;

    if (!uid) {
      showAlert('warning', 'Login Required', 'Please log in to register for events.');
      return;
    }
    if (isRegistered(ev.Id)) return; 
    setRegLoading(ev.Id ?? null);
    try {
      const payload: EventRegM = {
        EventID:   ev.Id,
        UserID:    uid,
        SamajId:   sid,
        CreatedOn: new Date().toISOString(),
        Status:    0,
      };
      await EventRegApi.save(payload);
      const regs = await EventRegApi.getAll().catch(() => []);
      setRegistrations(Array.isArray(regs) ? regs : []);
      showAlert('success', 'Registered!', `You have successfully registered for "${ev.EventTitle}".`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Registration failed. Please try again.';
      showAlert('error', 'Error', msg);
    } finally {
      setRegLoading(null);
    }
  };

  const openGallery = async (ev: EventM) => {
    setGalleryEvent(ev);
    setShowGallery(true);
    setGalleryLoading(true);
    try {
      const all = await EventGalleryApi.getAll();
      const filtered = Array.isArray(all)
        ? all.filter(g => String(g.EventID ?? '').toLowerCase() === String(ev.Id ?? '').toLowerCase())
        : [];
      setGalleryImages(filtered);
    } catch {
      setGalleryImages([]);
    } finally {
      setGalleryLoading(false);
    }
  };

  const refreshGallery = async (eventId: string) => {
    const all = await EventGalleryApi.getAll().catch(() => []);
    setGalleryImages(
      Array.isArray(all)
        ? all.filter(g => String(g.EventID ?? '').toLowerCase() === eventId.toLowerCase())
        : []
    );
  };

  const handleAddGalleryPhoto = () => setShowGalleryPicker(true);

  const pickGalleryImage = async (type: 'camera' | 'gallery') => {
    setShowGalleryPicker(false);
    if (!galleryEvent?.Id) return;
    const uri = await launchPick(type, { aspect: [4, 3], quality: 0.8 });
    if (!uri) return;
    setGalleryUploading(true);
    try {
      const uploaded = await API.uploadImage(uri);
      const filename = typeof uploaded === 'string'
        ? uploaded
        : uploaded?.fileName ?? uploaded?.FileName ?? '';
      await EventGalleryApi.save({
        EventID:   galleryEvent.Id,
        Image:     filename,
        CreatedOn: new Date().toISOString(),
        Status:    0,
      });
      await refreshGallery(galleryEvent.Id);
    } catch {
      showAlert('error', 'Upload Failed', 'Could not upload photo. Please try again.');
    } finally {
      setGalleryUploading(false);
    }
  };

  const visibleEvents = events.filter(() => {
    return true;
  });

  const canAdd = userRole.toLowerCase() === 'admin';

  // ── MAP FUNCTIONS — commented out ─────────────────────────────────────────
  // const openLocationPicker = () => { ... };
  // const closeLocationPicker = () => { ... };
  // useEffect — BackHandler for location picker
  // const parseNominatimAddress = (addr) => { ... };
  // const reverseGeocode = async (lat, lon) => { ... };
  // const handleUseCurrentLocation = async () => { ... };
  // const bbToExtent = (bb) => { ... };
  // const animateToResult = (lat, lon, extent) => { ... };
  // const fetchSuggestions = async (query) => { ... };
  // const handleLocationSearchChange = (text) => { ... };
  // const handleSelectSuggestion = (s) => { ... };
  // const handleSearchLocation = async () => { ... };
  // const handleConfirmLocation = () => { ... };
  // ───────────────────────────────────────────────────────────────────────────

  const closeAllPickers = () => {
    setShowEventDatePicker(false);
    setShowStartTimePicker(false);
    setShowEndTimePicker(false);
    setShowDeadlinePicker(false);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#fdf6e3' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor="#7b1c1c" />

      <View style={styles.header}>
        <View style={styles.headerPattern}>
          {[...Array(5)].map((_, i) => (
            <Text key={i} style={[styles.patternChar, { opacity: 0.07 + i * 0.012, fontSize: 22 + i * 5 }]}>ॐ</Text>
          ))}
        </View>
        <View style={styles.goldBand}>
          {[...Array(14)].map((_, i) => <View key={i} style=
          
          {styles.bandDot} />)}
        </View>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.openDrawer()} activeOpacity={0.7}>
            <FontAwesome6 name="bars" size={17} color="#ffd700" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerLogo}>🗓</Text>
            <Text style={styles.headerTitle}>समाज आयोजन</Text>
          </View>
        </View>
        <View style={[styles.goldBand, { marginBottom: 0 }]}>
          {[...Array(14)].map((_, i) => <View key={i} style={styles.bandDot} />)}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32, paddingTop: 8 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7b1c1c" colors={['#7b1c1c']} />
        }
      >
        {loading ? (
          <ActivityIndicator color="#7b1c1c" style={{ paddingVertical: 40 }} size="large" />
        ) : visibleEvents.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyEmoji}>📅</Text>
            <Text style={styles.emptyTitle}>No Events Found</Text>
            <Text style={styles.emptyText}>
              {canAdd ? 'Tap + to add the first event.' : 'No events have been added yet.'}
            </Text>
          </View>
        ) : (
          visibleEvents.map((ev, i) => {
            return (
              <TouchableOpacity
                key={ev.Id || i}
                style={styles.eventCard}
                onPress={() => setSelectedEvent(ev)}
                activeOpacity={0.85}
              >
                {ev.EBImage ? (
                  <Image
                    source={{ uri: `${IMG_BASE}${ev.EBImage}` }}
                    style={styles.eventBanner}
                    resizeMode="cover"
                  />
                ) : null}

                <View style={styles.eventCardContent}>
                  {/* Top row */}
                  <View style={styles.eventCardTop}>
                    {ev.EventCategory ? (
                      <View style={styles.catBadge}>
                        <Text style={styles.catBadgeText}>{ev.EventCategory}</Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={styles.eventTitle}>{ev.EventTitle || '—'}</Text>

                  {ev.ShortDescription ? (
                    <Text style={styles.eventDesc} numberOfLines={2}>{ev.ShortDescription}</Text>
                  ) : null}

                  <OrnamentDivider />

                  {/* Meta row */}
                  <View style={styles.eventMeta}>
                    <View style={styles.eventMetaItem}>
                      <FontAwesome6 name="calendar" size={11} color="#b5830a" />
                      <Text style={styles.eventMetaText}>{formatDate(ev.EventDate)}</Text>
                    </View>
                    {(ev.City || ev.VenuName || ev.Location) ? (
                      <View style={styles.eventMetaItem}>
                        <FontAwesome6 name="location-dot" size={11} color="#7b1c1c" />
                        <Text style={styles.eventMetaText} numberOfLines={1}>
                          {ev.City || ev.VenuName || ev.Location}
                        </Text>
                      </View>
                    ) : null}
                    {ev.OrganizerName ? (
                      <View style={styles.eventMetaItem}>
                        <FontAwesome6 name="user" size={11} color="#1a6b3c" />
                        <Text style={styles.eventMetaText} numberOfLines={1}>{ev.OrganizerName}</Text>
                      </View>
                    ) : null}
                  </View>

                  {ev.MaximumMembers ? (
                    <View style={styles.eventFooterRow}>
                      <View style={styles.seatChip}>
                        <FontAwesome6 name="users" size={10} color="#1d4ed8" />
                        <Text style={styles.seatChipText}>Max {ev.MaximumMembers}</Text>
                      </View>
                    </View>
                  ) : null}

                  {(() => {
                    const registered = isRegistered(ev.Id);
                    const busy       = regLoading === ev.Id;
                    return (
                      <View style={styles.cardBtnRow}>
                        <TouchableOpacity
                          style={[styles.regBtn, registered && styles.regBtnDone, busy && { opacity: 0.7 }, { flex: 1 }]}
                          onPress={() => handleRegister(ev)}
                          disabled={registered || busy}
                          activeOpacity={0.8}
                        >
                          {busy ? (
                            <ActivityIndicator size="small" color="#fff" />
                          ) : registered ? (
                            <>
                              <FontAwesome6 name="circle-check" size={13} color="#fff" />
                              <Text style={styles.regBtnText}>Participated</Text>
                            </>
                          ) : (
                            <>
                              <FontAwesome6 name="ticket" size={13} color="#fff" />
                              <Text style={styles.regBtnText}>Participate</Text>
                            </>
                          )}
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.galleryBtn}
                          onPress={() => openGallery(ev)}
                          activeOpacity={0.8}
                        >
                          <View style={styles.galleryBtnIconWrap}>
                            <FontAwesome6 name="images" size={12} color="#fff" />
                          </View>
                          <Text style={styles.galleryBtnText}>Gallery</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })()}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {canAdd && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => { setForm(blankForm()); setShowForm(true); }}
          activeOpacity={0.85}
        >
          <FontAwesome6 name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      )}

      <Modal
        visible={showForm}
        transparent
        animationType="slide"
        onRequestClose={() => setShowForm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.formSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.formHeaderRow}>
              <View style={styles.formHeaderIcon}>
                <FontAwesome6 name="calendar-plus" size={18} color="#fff" />
              </View>
              <Text style={styles.formHeaderTitle}>Add New Event</Text>
              <TouchableOpacity style={styles.modalClose} onPress={() => setShowForm(false)}>
                <FontAwesome6 name="xmark" size={16} color="#7b1c1c" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }}>

              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>Event Banner Image</Text>
                <TouchableOpacity
                  style={styles.bannerPickBtn}
                  onPress={handlePickBannerImage}
                  disabled={imgLoading}
                  activeOpacity={0.8}
                >
                  {imgLoading ? (
                    <ActivityIndicator color="#7b1c1c" size="large" />
                  ) : form.EBImage ? (
                    <>
                      <Image
                        source={{ uri: `${IMG_BASE}${form.EBImage}` }}
                        style={styles.bannerPreview}
                        resizeMode="cover"
                      />
                      <View style={styles.bannerEditOverlay}>
                        <FontAwesome6 name="pen" size={14} color="#fff" />
                        <Text style={styles.bannerEditText}>Change</Text>
                      </View>
                    </>
                  ) : (
                    <View style={styles.bannerPlaceholder}>
                      <FontAwesome6 name="image" size={32} color="#d4aa70" />
                      <Text style={styles.bannerPlaceholderText}>Tap to upload banner</Text>
                      <Text style={styles.bannerPlaceholderSub}>16 : 9  •  JPG / PNG</Text>
                    </View>
                  )}
                </TouchableOpacity>
                {form.EBImage ? (
                  <TouchableOpacity
                    style={styles.bannerRemoveBtn}
                    onPress={() => setF('EBImage', '')}
                  >
                    <FontAwesome6 name="trash" size={11} color="#c0392b" />
                    <Text style={styles.bannerRemoveText}>Remove image</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <Field label="Event Title" value={form.EventTitle ?? ''} onChangeText={v => setF('EventTitle', v)} required />
              <Field label="Event Description" value={form.ShortDescription ?? ''} onChangeText={v => setF('ShortDescription', v)} multiline placeholder="Brief description of the event..." />
              <CategoryPicker value={form.EventCategory ?? ''} onChange={v => setF('EventCategory', v)} />

              <DatePickerField
                label="Event Date"
                value={form.EventDate ? String(form.EventDate) : ''}
                onChange={v => setF('EventDate', v)}
                required
                show={showEventDatePicker}
                onOpen={() => { closeAllPickers(); setShowEventDatePicker(true); }}
                onClose={() => setShowEventDatePicker(false)}
              />

              <TimePickerField
                label="Start Time"
                value={form.StartTime ? String(form.StartTime) : ''}
                onChange={v => setF('StartTime', v)}
                show={showStartTimePicker}
                onOpen={() => { closeAllPickers(); setShowStartTimePicker(true); }}
                onClose={() => setShowStartTimePicker(false)}
              />

              <TimePickerField
                label="End Time"
                value={form.EndTime ? String(form.EndTime) : ''}
                onChange={v => setF('EndTime', v)}
                show={showEndTimePicker}
                onOpen={() => { closeAllPickers(); setShowEndTimePicker(true); }}
                onClose={() => setShowEndTimePicker(false)}
              />

              <DatePickerField
                label="Event End Date"
                value={form.RDeadline ? String(form.RDeadline) : ''}
                onChange={v => setF('RDeadline', v)}
                show={showDeadlinePicker}
                onOpen={() => { closeAllPickers(); setShowDeadlinePicker(true); }}
                onClose={() => setShowDeadlinePicker(false)}
              />

              <Field label="Venue Name"  value={form.VenuName ?? ''} onChangeText={v => setF('VenuName', v)}  placeholder="e.g. Samaj Bhavan Hall" required />
              <Field label="Address"     value={form.Address  ?? ''} onChangeText={v => setF('Address', v)}   placeholder="Street / Area" multiline required />
              <Field label="City"        value={form.City     ?? ''} onChangeText={v => setF('City', v)}      placeholder="City name" required />

              {/* Exact Location (Map) field — commented out */}
              <Field label="Organizer Name"  value={form.OrganizerName  ?? ''} onChangeText={v => setF('OrganizerName', v)} />
              <Field
                label="Contact No"
                value={form.ContactNo ?? ''}
                onChangeText={handleContactChange}
                keyboardType="phone-pad"
                placeholder="10-digit mobile number"
                maxLength={10}
                error={formErrors.contactNo}
              />
              <Field
                label="Email"
                value={form.Email ?? ''}
                onChangeText={handleEmailChange}
                keyboardType="email-address"
                placeholder="name@example.com"
                error={formErrors.email}
              />
              <Field label="Maximum Members" value={form.MaximumMembers ?? ''} onChangeText={v => setF('MaximumMembers', v)} keyboardType="numeric" />

              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.8}
              >
                {saving
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <>
                      <FontAwesome6 name="floppy-disk" size={15} color="#fff" />
                      <Text style={styles.saveBtnText}>Save Event</Text>
                    </>
                }
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── Location Picker Overlay — commented out ── */}

      <Modal
        visible={!!selectedEvent}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedEvent(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailSheet}>
            <View style={styles.modalHandle} />

            {selectedEvent && (() => {
              return (
                <>
                  {/* Banner in detail */}
                  {selectedEvent.EBImage ? (
                    <Image
                      source={{ uri: `${IMG_BASE}${selectedEvent.EBImage}` }}
                      style={styles.detailBanner}
                      resizeMode="cover"
                    />
                  ) : null}

                  <View style={styles.detailHeaderRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailTitle}>{selectedEvent.EventTitle}</Text>
                      {selectedEvent.EventCategory ? (
                        <Text style={styles.detailCat}>{selectedEvent.EventCategory}</Text>
                      ) : null}
                    </View>
                    <TouchableOpacity style={styles.modalClose} onPress={() => setSelectedEvent(null)}>
                      <FontAwesome6 name="xmark" size={16} color="#7b1c1c" />
                    </TouchableOpacity>
                  </View>

                  <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: '75%' }}>
                    {selectedEvent.ShortDescription ? (
                      <Text style={styles.detailDesc}>{selectedEvent.ShortDescription}</Text>
                    ) : null}
                    {selectedEvent.ShortDescription ? <OrnamentDivider /> : null}

                    {[
                      { icon: 'calendar',        label: 'Date',          value: formatDate(selectedEvent.EventDate) },
                      { icon: 'clock',           label: 'Time',          value: [selectedEvent.StartTime, selectedEvent.EndTime].filter(Boolean).map(t => toDisplayTime(String(t))).join(' – ') || null },
                      { icon: 'calendar-xmark',  label: 'RSVP Deadline', value: formatDate(selectedEvent.RDeadline) },
                      { icon: 'building',        label: 'Venue',         value: selectedEvent.VenuName },
                      { icon: 'location-dot',    label: 'Address',       value: selectedEvent.Address },
                      { icon: 'city',            label: 'City',          value: selectedEvent.City },
                      { icon: 'user-tie',        label: 'Organizer',     value: selectedEvent.OrganizerName },
                      { icon: 'phone',           label: 'Contact',       value: selectedEvent.ContactNo },
                      { icon: 'envelope',        label: 'Email',         value: selectedEvent.Email },
                      { icon: 'users',           label: 'Max Members',   value: selectedEvent.MaximumMembers },
                    ].filter(r => r.value).map((row, idx) => (
                      <View key={idx} style={styles.detailRow}>
                        <View style={styles.detailIconWrap}>
                          <FontAwesome6 name={row.icon as any} size={13} color="#7b1c1c" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.detailLabel}>{row.label}</Text>
                          <Text style={styles.detailValue}>{row.value}</Text>
                        </View>
                      </View>
                    ))}

                    {/* View on Google Maps button — commented out */}
                  </ScrollView>
                </>
              );
            })()}
          </View>
        </View>
      </Modal>

      <Modal
        visible={showGallery}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGallery(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.gallerySheet}>
            <View style={styles.modalHandle} />

            <View style={styles.galleryHeaderRow}>
              <View style={styles.galleryHeaderIcon}>
                <FontAwesome6 name="images" size={16} color="#b5830a" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.galleryHeaderTitle}>Event Gallery</Text>
                <Text style={styles.galleryHeaderSub} numberOfLines={1}>
                  {galleryEvent?.EventTitle ?? ''}
                </Text>
              </View>
              {/* Add Photo button — admin only */}
              {canAdd && (
                <TouchableOpacity
                  style={[styles.galleryAddBtn, galleryUploading && { opacity: 0.6 }]}
                  onPress={handleAddGalleryPhoto}
                  disabled={galleryUploading}
                  activeOpacity={0.8}
                >
                  {galleryUploading
                    ? <ActivityIndicator size="small" color="#fff" />
                    : <><FontAwesome6 name="camera" size={12} color="#fff" /><Text style={styles.galleryAddBtnText}>Add</Text></>
                  }
                </TouchableOpacity>
              )}
              <TouchableOpacity style={[styles.modalClose, { marginLeft: 8 }]} onPress={() => setShowGallery(false)}>
                <FontAwesome6 name="xmark" size={16} color="#7b1c1c" />
              </TouchableOpacity>
            </View>

            {galleryLoading ? (
              <ActivityIndicator color="#7b1c1c" size="large" style={{ marginTop: 40 }} />
            ) : galleryImages.length === 0 ? (
              <View style={styles.galleryEmpty}>
                <Text style={styles.galleryEmptyEmoji}>🖼️</Text>
                <Text style={styles.galleryEmptyText}>No photos yet{canAdd ? ' — tap Add to upload' : ''}</Text>
              </View>
            ) : (
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: 16 }}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.galleryGrid}>
                  {galleryImages.map((img, idx) => (
                    <TouchableOpacity
                      key={img.ID || idx}
                      activeOpacity={0.85}
                      onPress={() => { setViewerUri(`${IMG_BASE}${img.Image}`); setShowViewer(true); }}
                    >
                      <Image
                        source={{ uri: `${IMG_BASE}${img.Image}` }}
                        style={styles.galleryThumb}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* ── Fullscreen Image Viewer ── */}
      <Modal
        visible={showViewer}
        transparent
        animationType="fade"
        onRequestClose={() => setShowViewer(false)}
        statusBarTranslucent
      >
        <View style={styles.viewerOverlay}>
          <TouchableOpacity style={styles.viewerClose} onPress={() => setShowViewer(false)}>
            <FontAwesome6 name="xmark" size={20} color="#fff" />
          </TouchableOpacity>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.viewerScroll}
            maximumZoomScale={5}
            minimumZoomScale={1}
            bouncesZoom
            centerContent
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
          >
            <Image
              source={{ uri: viewerUri }}
              style={styles.viewerImage}
              resizeMode="contain"
            />
          </ScrollView>
        </View>
      </Modal>

      {/* ── Banner Image Picker Sheet ── */}
      <Modal
        visible={showBannerPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBannerPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHandle} />
            <Text style={styles.pickerTitle}>Event Banner Photo</Text>
            <TouchableOpacity style={styles.pickerOption} onPress={() => pickBannerImage('camera')} activeOpacity={0.8}>
              <View style={[styles.pickerOptIcon, { backgroundColor: '#7b1c1c' }]}>
                <FontAwesome6 name="camera" size={18} color="#fff" />
              </View>
              <View>
                <Text style={styles.pickerOptLabel}>Camera</Text>
                <Text style={styles.pickerOptSub}>Take a new photo</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickerOption} onPress={() => pickBannerImage('gallery')} activeOpacity={0.8}>
              <View style={[styles.pickerOptIcon, { backgroundColor: '#b5830a' }]}>
                <FontAwesome6 name="images" size={18} color="#fff" />
              </View>
              <View>
                <Text style={styles.pickerOptLabel}>Gallery</Text>
                <Text style={styles.pickerOptSub}>Choose from library</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickerCancel} onPress={() => setShowBannerPicker(false)}>
              <Text style={styles.pickerCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showGalleryPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGalleryPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHandle} />
            <Text style={styles.pickerTitle}>Add Gallery Photo</Text>
            <TouchableOpacity style={styles.pickerOption} onPress={() => pickGalleryImage('camera')} activeOpacity={0.8}>
              <View style={[styles.pickerOptIcon, { backgroundColor: '#7b1c1c' }]}>
                <FontAwesome6 name="camera" size={18} color="#fff" />
              </View>
              <View>
                <Text style={styles.pickerOptLabel}>Camera</Text>
                <Text style={styles.pickerOptSub}>Take a new photo</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickerOption} onPress={() => pickGalleryImage('gallery')} activeOpacity={0.8}>
              <View style={[styles.pickerOptIcon, { backgroundColor: '#b5830a' }]}>
                <FontAwesome6 name="images" size={18} color="#fff" />
              </View>
              <View>
                <Text style={styles.pickerOptLabel}>Gallery</Text>
                <Text style={styles.pickerOptSub}>Choose from library</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickerCancel} onPress={() => setShowGalleryPicker(false)}>
              <Text style={styles.pickerCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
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
  header: { backgroundColor: '#7b1c1c', overflow: 'hidden' },
  headerPattern: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'space-around', alignItems: 'center',
  },
  patternChar: { color: '#fff', fontFamily: 'serif' },
  goldBand: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 5, paddingVertical: 7, backgroundColor: 'rgba(0,0,0,0.18)', width: '100%',
  },
  bandDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#ffd700', opacity: 0.65 },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 48, paddingBottom: 14,
  },
  headerBtn: {
    width: 38, height: 38, borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  headerLogo: { fontSize: 20 },
  headerTitle: { color: '#ffd700', fontSize: 17, fontWeight: '800', fontFamily: 'serif', letterSpacing: 1.2, marginRight:110 },

  // filter
  filterRow: {
    flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10, gap: 6,
    backgroundColor: '#fdf6e3', borderBottomWidth: 1, borderColor: '#ecdfc0',
  },
  filterChip: {
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20,
    backgroundColor: '#f5ead0', borderWidth: 1, borderColor: '#e0cba0',
  },
  filterChipActive: { backgroundColor: '#7b1c1c', borderColor: '#7b1c1c' },
  filterChipText: { fontSize: 11, fontWeight: '700', color: '#7b5533', letterSpacing: 0.3 },
  filterChipTextActive: { color: '#fff' },

  // event card
  eventCard: {
    backgroundColor: '#fff', marginHorizontal: 14, marginTop: 12,
    borderRadius: 18, overflow: 'hidden',
    shadowColor: '#7b1c1c', shadowOpacity: 0.07, shadowRadius: 8, elevation: 3,
    borderWidth: 1, borderColor: 'rgba(192,160,96,0.18)',
  },
  eventBanner: { width: '100%', height: 160 },
  eventStripe: { width: 5 },
  eventCardContent: { padding: 14 },
  eventCardTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  statusBadge: {
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3,
    borderWidth: 1, alignSelf: 'flex-start',
  },
  statusBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  catBadge: { backgroundColor: '#f5f0e8', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: '#e0cba0' },
  catBadgeText: { fontSize: 10, color: '#7b5533', fontWeight: '700' },
  eventTitle: { fontSize: 16, fontWeight: '800', color: '#2c1a0e', fontFamily: 'serif', marginBottom: 4 },
  eventDesc: { fontSize: 12, color: '#7b5533', lineHeight: 17 },
  eventMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  eventMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  eventMetaText: { fontSize: 11, color: '#7b5533', fontWeight: '600', maxWidth: width * 0.3 },
  eventFooterRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' },
  feeChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fffbf0', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: '#e8d5b0' },
  feeChipText: { fontSize: 11, color: '#b5830a', fontWeight: '700' },
  seatChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#eff6ff', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: '#bfdbfe' },
  seatChipText: { fontSize: 11, color: '#1d4ed8', fontWeight: '700' },
  rsvpChip: { backgroundColor: '#fef3c7', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: '#fde68a', marginLeft: 4 },
  rsvpChipText: { fontSize: 10, color: '#92400e', fontWeight: '700' },

  // empty
  emptyWrap: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#7b1c1c', fontFamily: 'serif', marginBottom: 6 },
  emptyText: { fontSize: 13, color: '#a08060', textAlign: 'center', lineHeight: 19 },

  fab: {
    position: 'absolute', right: 20, bottom: 28,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#7b1c1c',
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#7b1c1c', shadowOpacity: 0.35, shadowRadius: 8, elevation: 8,
    borderWidth: 2.5, borderColor: 'rgba(255,215,0,0.4)',
  },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  formSheet: {
    backgroundColor: '#fdf6e3',
    borderTopLeftRadius: 26, borderTopRightRadius: 26,
    paddingHorizontal: 18, paddingBottom: 24, paddingTop: 12,
    height: '92%',
    borderTopWidth: 2, borderColor: '#d4aa70',
  },
  detailSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 26, borderTopRightRadius: 26,
    paddingHorizontal: 18, paddingBottom: 36, paddingTop: 12,
    maxHeight: '88%',
    borderTopWidth: 2, borderColor: '#d4aa70',
  },
  modalHandle: { width: 40, height: 4, backgroundColor: '#e8d5b0', borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  modalClose: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#fff0f0', justifyContent: 'center', alignItems: 'center' },

  formHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18, gap: 10 },
  formHeaderIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#7b1c1c', justifyContent: 'center', alignItems: 'center' },
  formHeaderTitle: { flex: 1, fontSize: 17, fontWeight: '800', color: '#2c1a0e', fontFamily: 'serif' },
  fieldWrap: { marginBottom: 14 },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: '#7b5533', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  fieldInput: {
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1.5, borderColor: '#e0cba0',
    paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: '#2c1a0e',
  },
  fieldInputError: {
    borderColor: '#c0392b', backgroundColor: '#fff8f8',
  },
  fieldErrorRow: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5,
  },
  fieldErrorText: {
    fontSize: 11, color: '#c0392b', fontWeight: '600', flex: 1,
  },

  pickerTrigger: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  pickerTriggerText: { fontSize: 14, color: '#2c1a0e', flex: 1 },

  pickerDoneBtn: {
    alignSelf: 'flex-end', marginTop: 4, paddingHorizontal: 14, paddingVertical: 6,
    backgroundColor: '#7b1c1c', borderRadius: 8,
  },
  pickerDoneText: { color: '#ffd700', fontWeight: '800', fontSize: 13 },

  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f5ead0', borderWidth: 1, borderColor: '#e0cba0' },
  catChipActive: { backgroundColor: '#7b1c1c', borderColor: '#7b1c1c' },
  catChipText: { fontSize: 12, fontWeight: '700', color: '#7b5533' },
  catChipTextActive: { color: '#fff' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, marginBottom: 6 },
  toggleLabel: { fontSize: 13, fontWeight: '600', color: '#2c1a0e' },
  toggleTrack: { width: 44, height: 24, borderRadius: 12, backgroundColor: '#e0cba0', justifyContent: 'center', paddingHorizontal: 2 },
  toggleTrackOn: { backgroundColor: '#1a6b3c' },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 2, elevation: 2 },
  toggleThumbOn: { alignSelf: 'flex-end' },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  statusChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#e0cba0', backgroundColor: '#f5ead0' },
  statusChipText: { fontSize: 12, fontWeight: '700', color: '#7b5533' },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#7b1c1c', borderRadius: 14,
    paddingVertical: 14, marginTop: 12,
    borderWidth: 1.5, borderColor: 'rgba(255,215,0,0.3)',
  },
  saveBtnText: { fontSize: 15, fontWeight: '800', color: '#ffd700', letterSpacing: 0.5 },

  detailBanner: { width: '100%', height: 180, borderRadius: 12, marginBottom: 12 },
  detailHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  detailStatusDot: { width: 12, height: 12, borderRadius: 6 },
  detailTitle: { fontSize: 19, fontWeight: '800', color: '#2c1a0e', fontFamily: 'serif', flexShrink: 1 },
  detailCat: { fontSize: 11, color: '#a78845', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 2 },
  detailDesc: { fontSize: 13, color: '#7b5533', lineHeight: 19 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: '#f5ead0' },
  detailIconWrap: { width: 32, height: 32, borderRadius: 9, backgroundColor: '#7b1c1c14', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  detailLabel: { fontSize: 10, color: '#a78845', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  detailValue: { fontSize: 14, color: '#2c1a0e', fontWeight: '600', marginTop: 2 },

  
  ornamentRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  ornamentLine: { flex: 1, height: 1, backgroundColor: '#f0e0c0' },
  ornamentDiamond: { color: '#d4aa70', fontSize: 12, marginHorizontal: 8 },

  mapPickBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1.5, borderColor: '#e0cba0',
    paddingHorizontal: 14, paddingVertical: 12,
  },
  mapPickPinnedLabel: { fontSize: 13, fontWeight: '700', color: '#1a6b3c' },
  mapPickCoords: { fontSize: 10, color: '#7b5533', marginTop: 2, fontFamily: 'monospace' },
  mapPickPlaceholder: { fontSize: 13, color: '#c0a060' },

  // ── Location Picker overlay (absolute, avoids MapView-in-Modal crash on Android) ──
  locationPickerOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: '#f5f5f5',
    zIndex: 9999,
    elevation: 9999,
  },

  // ── Location Picker (Flipkart style) ──────────────────────────
  lpHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: Platform.OS === 'android' ? 44 : 56,
    paddingBottom: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1, borderColor: '#eee',
    elevation: 3, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4,
  },
  lpBackBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center',
  },
  lpHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#111', letterSpacing: 0.2 },

  lpSearchWrap: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1, borderColor: '#eee',
  },
  lpSearchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#f5f5f5', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  lpSearchInput: { flex: 1, fontSize: 14, color: '#111', padding: 0 },

  lpGpsRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#fff',
    paddingHorizontal: 16, paddingVertical: 16,
    borderBottomWidth: 6, borderColor: '#f0f0f0',
  },
  lpGpsIconWrap: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#e8f0fe',
    justifyContent: 'center', alignItems: 'center',
  },
  lpGpsTitle: { fontSize: 14, fontWeight: '700', color: '#2874f0', marginBottom: 2 },
  lpGpsSub:   { fontSize: 12, color: '#888', lineHeight: 16 },

  suggestionsBox: { backgroundColor: '#fff', maxHeight: 320 },
  suggestionItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14, gap: 12,
  },
  suggestionItemBorder: { borderBottomWidth: 1, borderColor: '#f0f0f0' },
  suggestionIconWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center',
  },
  suggestionText: { flex: 1, fontSize: 13, color: '#222', lineHeight: 18 },

  lpMapHint: {
    position: 'absolute', bottom: 16, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 24,
    paddingHorizontal: 18, paddingVertical: 10,
  },
  lpMapHintText: { fontSize: 13, color: '#fff', fontWeight: '600' },

  lpConfirmBar: {
    backgroundColor: '#fff',
    paddingHorizontal: 16, paddingTop: 14, paddingBottom: Platform.OS === 'android' ? 16 : 28,
    borderTopWidth: 1, borderColor: '#eee',
    elevation: 12, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 6,
  },
  lpConfirmInfo: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  lpConfirmLabel:  { fontSize: 11, fontWeight: '700', color: '#888', textTransform: 'uppercase', letterSpacing: 0.4 },
  lpConfirmStreet: { fontSize: 15, color: '#111', fontWeight: '800', marginTop: 3, lineHeight: 20 },
  lpConfirmCity:   { fontSize: 12, color: '#555', fontWeight: '500', marginTop: 2, lineHeight: 17 },
  lpConfirmAddr:   { fontSize: 13, color: '#111', fontWeight: '500', marginTop: 2, lineHeight: 18 },
  lpConfirmBtn: {
    backgroundColor: '#2874f0', borderRadius: 8,
    paddingVertical: 14, alignItems: 'center',
  },
  lpConfirmBtnText: { fontSize: 15, fontWeight: '800', color: '#fff', letterSpacing: 0.3 },

  mapHintBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#fff8e1', paddingHorizontal: 14, paddingVertical: 8,
    borderBottomWidth: 1, borderColor: '#fde68a',
  },
  mapHintText: { fontSize: 12, color: '#7b5533', flex: 1, lineHeight: 17 },
  myLocBtn: { display: 'none' },  // replaced by lpGpsRow
  myLocText: { display: 'none' } as any,

  bannerPickBtn: {
    width: '100%', height: 180, borderRadius: 14,
    backgroundColor: '#fdf6e3', borderWidth: 1.5, borderColor: '#e0cba0',
    borderStyle: 'dashed', overflow: 'hidden',
    justifyContent: 'center', alignItems: 'center',
  },
  bannerPreview: { width: '100%', height: '100%' },
  bannerEditOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: 'rgba(0,0,0,0.45)', paddingVertical: 8,
  },
  bannerEditText: { fontSize: 13, color: '#fff', fontWeight: '700' },
  bannerPlaceholder: { alignItems: 'center', gap: 8 },
  bannerPlaceholderText: { fontSize: 13, color: '#a08060', fontWeight: '600' },
  bannerPlaceholderSub: { fontSize: 11, color: '#c0a060' },
  bannerRemoveBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    alignSelf: 'flex-end', marginTop: 6, paddingVertical: 4, paddingHorizontal: 8,
  },
  bannerRemoveText: { fontSize: 11, color: '#c0392b', fontWeight: '700' },

  cardBtnRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  galleryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    backgroundColor: '#fff8e8', borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 14,
    borderWidth: 1.5, borderColor: '#e0c878',
    shadowColor: '#b5830a', shadowOpacity: 0.12, shadowRadius: 4, elevation: 2,
  },
  galleryBtnIconWrap: {
    width: 22, height: 22, borderRadius: 6,
    backgroundColor: '#b5830a', justifyContent: 'center', alignItems: 'center',
  },
  galleryBtnText: { fontSize: 13, fontWeight: '800', color: '#7b5c1a', letterSpacing: 0.3 },

  viewerOverlay: { flex: 1, backgroundColor: '#000' },
  viewerClose: {
    position: 'absolute', top: Platform.OS === 'android' ? 40 : 54, right: 18,
    zIndex: 10, width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)', justifyContent: 'center', alignItems: 'center',
  },
  // No flex:1 here — content must be able to grow beyond screen when zoomed
  viewerScroll: { justifyContent: 'center', alignItems: 'center' },
  viewerImage: { width, height: width },

  pickerSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingBottom: 32,
  },
  pickerHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#e8d5b0', alignSelf: 'center', marginTop: 10, marginBottom: 16 },
  pickerTitle:  { fontSize: 15, fontWeight: '800', color: '#7b1c1c', fontFamily: 'serif', textAlign: 'center', marginBottom: 20 },
  pickerOption: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, paddingHorizontal: 8, borderBottomWidth: 1, borderColor: '#f0e0c0' },
  pickerOptIcon:  { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  pickerOptLabel: { fontSize: 15, fontWeight: '700', color: '#2c1a0e' },
  pickerOptSub:   { fontSize: 11, color: '#a78845', marginTop: 2 },
  pickerCancel: { marginTop: 16, paddingVertical: 14, backgroundColor: '#fdf6e3', borderRadius: 16, borderWidth: 1.5, borderColor: '#e8d5b0', alignItems: 'center' },
  pickerCancelText: { fontSize: 14, fontWeight: '700', color: '#7b5c2e' },

  galleryAddBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#7b1c1c', borderRadius: 9,
    paddingHorizontal: 12, paddingVertical: 7,
  },
  galleryAddBtnText: { fontSize: 12, fontWeight: '800', color: '#fff' },

  gallerySheet: {
    backgroundColor: '#fdf6e3',
    borderTopLeftRadius: 26, borderTopRightRadius: 26,
    paddingHorizontal: 16, paddingBottom: 32, paddingTop: 12,
    maxHeight: '92%', flex: 1,
    borderTopWidth: 2, borderColor: '#d4aa70',
  },
  galleryHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 10 },
  galleryHeaderIcon: { width: 38, height: 38, borderRadius: 11, backgroundColor: '#b5830a22', justifyContent: 'center', alignItems: 'center' },
  galleryHeaderTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: '#2c1a0e', fontFamily: 'serif' },
  galleryHeaderSub: { fontSize: 11, color: '#a08060', marginTop: 2 },
  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  galleryThumb: { width: (width - 32 - 18) / 3, height: (width - 32 - 18) / 3, borderRadius: 10 },
  galleryEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 48 },
  galleryEmptyEmoji: { fontSize: 40 },
  galleryEmptyText: { fontSize: 14, color: '#c0a060', fontWeight: '600' },

  regBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    backgroundColor: '#7b1c1c', borderRadius: 10,maxWidth:150,
    paddingVertical: 10, marginTop: 10,
    borderWidth: 1.5, borderColor: 'rgba(255,215,0,0.25)',
  },
  regBtnDone: {
    backgroundColor: '#1a6b3c',
    borderColor: 'rgba(255,255,255,0.15)',
  },
  regBtnText: { fontSize: 13, fontWeight: '800', color: '#fff', letterSpacing: 0.4 },

  viewMapBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#1a6b3c', borderRadius: 12,
    paddingVertical: 12, marginTop: 14, marginBottom: 4,
  },
  viewMapBtnText: { fontSize: 14, fontWeight: '800', color: '#fff', letterSpacing: 0.3 },
});
