import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, KeyboardAvoidingView,
  Platform, RefreshControl,
} from 'react-native';
import { FontAwesome6 } from '@expo/vector-icons';
import { LoginAPI, SamajUserAPI } from '@/src/services/API';
import { LoginM } from '@/types/Login';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CustomAlert, { AlertType, AlertButton } from '@/components/CustomAlert';


const OrnamentDivider = () => (
  <View style={styles.ornamentRow}>
    <View style={styles.ornamentLine} />
    <Text style={styles.ornamentDiamond}>❖</Text>
    <View style={styles.ornamentLine} />
  </View>
);

export default function LoginScreen() {
  const [form, setForm]                 = useState<LoginM>({ UserName: '', Password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading]           = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [checking, setChecking]         = useState(true);
  const [refreshing, setRefreshing]     = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('samaj_user')
      .then(stored => {
        if (stored) {
          const user = JSON.parse(stored);
          if (user?.UserName) { router.replace('/screens/Drawer'); return; }
        }
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, []);
  const [alertCfg, setAlertCfg] = useState<{
    visible: boolean; type: AlertType; title: string; message: string;
    buttons?: AlertButton[];
  }>({ visible: false, type: 'info', title: '', message: '' });

  const showAlert = useCallback((
    type: AlertType, title: string, message: string, buttons?: AlertButton[]
  ) => setAlertCfg({ visible: true, type, title, message, buttons }), []);

  const hideAlert = useCallback(() =>
    setAlertCfg(prev => ({ ...prev, visible: false })), []);

  const router = useRouter();

  const handleChange = useCallback((key: keyof LoginM, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setForm({ UserName: '', Password: '' });
    setShowPassword(false);
    setFocusedField(null);
    setRefreshing(false);
  }, []);

  const validate = () => {
    if (!form.UserName.trim()) return 'Please enter your username';
    if (!form.Password.trim()) return 'Please enter your password';
    return '';
  };

  const handleLogin = async () => {
    const error = validate();
    if (error) return showAlert('warning', 'Incomplete', error);

    try {
      setLoading(true);

      const payload = {
        UserName: form.UserName.trim(),
        Password: form.Password.trim(),
      };

      const response = await LoginAPI.save(payload);
      const userData = Array.isArray(response) ? response[0] : response;

      if (!userData || !userData.UserName) {
        throw new Error('Invalid username or password');
      }

      let mergedData: any = { ...userData };

      try {
        const allUsers = await SamajUserAPI.getAll();
        const profile = Array.isArray(allUsers)
          ? allUsers.find((u: any) =>
              (u.UserName ?? '').toLowerCase() === userData.UserName.toLowerCase() ||
              u.Id === userData.Id
            )
          : null;
        if (profile) {
          const loginMobileNo = mergedData.MobileNo;
          mergedData = { ...mergedData, ...profile };
          if (loginMobileNo) mergedData.MobileNo = loginMobileNo;
        }
      } catch {}

      mergedData.Password = payload.Password;

      try {
        const uid = mergedData.Id ?? mergedData.UserId ?? mergedData.id ?? '';
        if (uid) {
          const editsStr = await AsyncStorage.getItem(`samaj_profile_edits_${uid}`);
          if (editsStr) {
            const edits = JSON.parse(editsStr);
            mergedData = { ...mergedData, ...edits };
          }
        }
      } catch {}

      await AsyncStorage.setItem('samaj_user', JSON.stringify(mergedData));

      showAlert('success', 'Welcome Back!', `Logged in successfully.`, [{
        text: 'Continue',
        onPress: () => router.replace('/screens/Drawer'),
      }]);

    } catch (err: any) {
      showAlert('error', 'Login Failed', err?.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };
  if (checking) {
    return (
      <View style={{ flex: 1, backgroundColor: '#7b1c1c', justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 48, marginBottom: 16 }}>🪷</Text>
        <Text style={{ color: '#ffd700', fontSize: 22, fontWeight: '800', fontFamily: 'serif', letterSpacing: 2 }}>
          समाज पोर्टल
        </Text>
        <ActivityIndicator color="#ffd700" size="large" style={{ marginTop: 32 }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7b1c1c" colors={['#7b1c1c']} />
        }
      >
        <View style={styles.heroBanner}>
          <View style={styles.heroPattern}>
            {[...Array(8)].map((_, i) => (
              <Text key={i} style={[styles.patternChar, { opacity: 0.06 + i * 0.015, fontSize: 24 + i * 5 }]}>
                ॐ
              </Text>
            ))}
          </View>

          <View style={styles.topBand}>
            {[...Array(12)].map((_, i) => <View key={i} style={styles.bandDot} />)}
          </View>

          <View style={styles.emblemRing}>
            <View style={styles.emblemInner}>
              <Text style={styles.emblemEmoji}>🪷</Text>
            </View>
          </View>

          <Text style={styles.heroTitle}>समाज ऐप</Text>
          <Text style={styles.heroSubtitle}>Samaj Member App</Text>
          <Text style={styles.heroTagline}>Sign in to your account</Text>

          <View style={[styles.topBand, { marginTop: 18, marginBottom: 0 }]}>
            {[...Array(12)].map((_, i) => <View key={i} style={styles.bandDot} />)}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardAccent}>
            <Text style={styles.cardAccentText}>❈ प्रवेश ❈</Text>
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.fieldLabel}>Username <Text style={styles.required}>*</Text></Text>
            <View style={[styles.inputBox, focusedField === 'UserName' && styles.inputBoxFocused]}>
              <View style={styles.inputIconWrap}>
                <FontAwesome6 name="user" size={14} color={focusedField === 'UserName' ? '#c0392b' : '#a78845'} />
              </View>
              <TextInput
                style={styles.inputText}
                placeholder="Enter your username"
                placeholderTextColor="#b8a882"
                value={form.UserName}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                onFocus={() => setFocusedField('UserName')}
                onBlur={() => setFocusedField(null)}
                onChangeText={v => handleChange('UserName', v)}
              />
              {form.UserName.length > 0 && (
                <TouchableOpacity onPress={() => handleChange('UserName', '')} style={{ paddingHorizontal: 12 }}>
                  <FontAwesome6 name="xmark" size={12} color="#b8a882" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputWrapper}>
            <Text style={styles.fieldLabel}>Password <Text style={styles.required}>*</Text></Text>
            <View style={[styles.inputBox, focusedField === 'Password' && styles.inputBoxFocused]}>
              <View style={styles.inputIconWrap}>
                <FontAwesome6 name="lock" size={14} color={focusedField === 'Password' ? '#c0392b' : '#a78845'} />
              </View>
              <TextInput
                style={styles.inputText}
                placeholder="Enter your password"
                placeholderTextColor="#b8a882"
                value={form.Password}
                secureTextEntry={!showPassword}
                returnKeyType="done"
                onFocus={() => setFocusedField('Password')}
                onBlur={() => setFocusedField(null)}
                onChangeText={v => handleChange('Password', v)}
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity onPress={() => setShowPassword(s => !s)} style={{ paddingHorizontal: 12 }}>
                <FontAwesome6 name={showPassword ? 'eye' : 'eye-slash'} size={14} color="#a78845" />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.forgotRow}
            activeOpacity={0.7}
            onPress={() => router.push('/screens/ForgotPasswordScreen')}
          >
            <FontAwesome6 name="circle-question" size={12} color="#a78845" style={{ marginRight: 5 }} />
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>

          <OrnamentDivider />

          <TouchableOpacity
            style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            <View style={styles.loginBtnInner}>
              {loading
                ? <ActivityIndicator color="#fff" size="small" />
                : <>
                    <FontAwesome6 name="right-to-bracket" size={16} color="#fff" style={{ marginRight: 10 }} />
                    <Text style={styles.loginBtnText}>Sign In</Text>
                  </>
              }
            </View>
            <View style={styles.loginBtnShine} />
          </TouchableOpacity>

          <View style={styles.registerRow}>
            <Text style={styles.registerNote}>New member? </Text>
            <TouchableOpacity activeOpacity={0.7} onPress={() => router.push('/screens/RegistrationScreen')}>
              <Text style={styles.registerLink}>Register here</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>❈ ❈ ❈</Text>
          <Text style={styles.footerSub}>समाज पोर्टल • Samaj Portal</Text>
        </View>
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
  scrollContent: { flexGrow: 1, paddingBottom: 40 },

  heroBanner: {
    backgroundColor: '#7b1c1c', paddingTop: 52, paddingBottom: 0,
    alignItems: 'center', overflow: 'hidden',
    borderBottomLeftRadius: 36, borderBottomRightRadius: 36,
  },
  heroPattern: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'space-around', alignItems: 'center',
  },
  patternChar: { color: '#fff', fontFamily: 'serif' },

  topBand: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, width: '100%',
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  bandDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#ffd700', opacity: 0.6 },

  emblemRing: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 2, borderColor: 'rgba(255,215,0,0.5)',
    justifyContent: 'center', alignItems: 'center',
    marginTop: 24, marginBottom: 16,
  },
  emblemInner: {
    width: 76, height: 76, borderRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center', alignItems: 'center',
  },
  emblemEmoji: { fontSize: 44 },

  heroTitle: { fontSize: 30, fontWeight: '800', color: '#ffd700', letterSpacing: 2, fontFamily: 'serif', marginBottom: 4 },
  heroSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.7)', letterSpacing: 3, textTransform: 'uppercase' },
  heroTagline: { fontSize: 13, color: 'rgba(255,215,0,0.75)', letterSpacing: 1, marginTop: 6, marginBottom: 18, fontStyle: 'italic' },

  card: {
    backgroundColor: '#fff', marginHorizontal: 20, marginTop: -20,
    borderRadius: 24, padding: 24,
    shadowColor: '#7b1c1c', shadowOpacity: 0.12, shadowRadius: 16, elevation: 8,
    borderWidth: 1, borderColor: 'rgba(192,160,96,0.2)',
  },
  cardAccent: {
    alignSelf: 'center', backgroundColor: '#fdf6e3',
    borderWidth: 1.5, borderColor: '#e8d5b0', borderRadius: 20,
    paddingHorizontal: 20, paddingVertical: 6, marginBottom: 22,
  },
  cardAccentText: { color: '#a78845', fontSize: 13, fontWeight: '700', letterSpacing: 2 },

  inputWrapper: { marginBottom: 16 },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: '#6b4c1e', marginBottom: 7, letterSpacing: 0.6, textTransform: 'uppercase' },
  required: { color: '#c0392b', fontSize: 13 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fdf6e3', borderWidth: 1.5,
    borderColor: '#e8d5b0', borderRadius: 14, minHeight: 52,
  },
  inputBoxFocused: { borderColor: '#c0392b', borderWidth: 2, backgroundColor: '#fff8f8' },
  inputIconWrap: { width: 46, alignItems: 'center', justifyContent: 'center' },
  inputText: { flex: 1, fontSize: 14, color: '#2c1a0e', paddingVertical: 14, paddingRight: 12 },

  forgotRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: -4, marginBottom: 4 },
  forgotText: { color: '#a78845', fontSize: 12, fontWeight: '600' },

  ornamentRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 18, paddingHorizontal: 4 },
  ornamentLine: { flex: 1, height: 1, backgroundColor: '#e8d5b0' },
  ornamentDiamond: { color: '#d4aa70', fontSize: 16, marginHorizontal: 10 },

  loginBtn: {
    borderRadius: 16, overflow: 'hidden',
    elevation: 6, shadowColor: '#7b1c1c', shadowOpacity: 0.3, shadowRadius: 10,
    backgroundColor: '#7b1c1c',
  },
  loginBtnDisabled: { opacity: 0.7 },
  loginBtnInner: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    paddingVertical: 18, backgroundColor: '#7b1c1c',
  },
  loginBtnShine: {
    position: 'absolute', top: 0, left: 0, right: 0, height: '50%',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderTopLeftRadius: 16, borderTopRightRadius: 16,
  },
  loginBtnText: { color: '#ffd700', fontSize: 16, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase', fontFamily: 'serif' },

  registerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  registerNote: { color: '#a78845', fontSize: 16 },
  registerLink: { color: '#7b1c1c', fontSize: 16, fontWeight: '700', textDecorationLine: 'underline' },

  footer: { alignItems: 'center', paddingTop: 28, paddingBottom: 8 },
  footerText: { color: 'rgba(167,136,69,0.5)', fontSize: 16, letterSpacing: 8 },
  footerSub: { color: '#c0a060', fontSize: 11, letterSpacing: 1.5, marginTop: 6, textTransform: 'uppercase' },
});
