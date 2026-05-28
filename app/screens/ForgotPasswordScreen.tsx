import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform,
  RefreshControl, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import { FontAwesome6 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ForgetPasswordAPI, SamajUserAPI } from '@/src/services/API';
import { SamajUserM } from '@/types/SamajUserM';
import CustomAlert, { AlertButton, AlertType } from '@/components/CustomAlert';

// ── Helpers ───────────────────────────────────────────────────────────────────
function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain || !local) return email;
  const show   = Math.min(2, local.length);
  const hidden = '*'.repeat(Math.max(local.length - show, 3));
  return `${local.slice(0, show)}${hidden}@${domain}`;
}

// ── Step indicator ────────────────────────────────────────────────────────────
const STEPS = ['Find Account', 'Verify Code', 'New Password'];

function StepBar({ current }: { current: number }) {
  return (
    <View style={styles.stepBar}>
      {STEPS.map((label, i) => (
        <React.Fragment key={i}>
          <View style={styles.stepItem}>
            <View style={[styles.stepCircle, i <= current && styles.stepCircleActive]}>
              {i < current
                ? <FontAwesome6 name="check" size={10} color="#fff" />
                : <Text style={[styles.stepNum, i === current && styles.stepNumActive]}>{i + 1}</Text>
              }
            </View>
            <Text style={[styles.stepLabel, i === current && styles.stepLabelActive]}>{label}</Text>
          </View>
          {i < STEPS.length - 1 && (
            <View style={[styles.stepLine, i < current && styles.stepLineActive]} />
          )}
        </React.Fragment>
      ))}
    </View>
  );
}

// ── OTP boxes ─────────────────────────────────────────────────────────────────
function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs   = useRef<(TextInput | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');

  const handleKey = (idx: number, key: string) => {
    if (key === 'Backspace') {
      const next = [...digits];
      if (next[idx]) {
        next[idx] = '';
      } else if (idx > 0) {
        next[idx - 1] = '';
        refs.current[idx - 1]?.focus();
      }
      onChange(next.join(''));
    }
  };

  const handleChange = (idx: number, text: string) => {
    const char = text.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx]  = char;
    onChange(next.join(''));
    if (char && idx < 5) refs.current[idx + 1]?.focus();
  };

  return (
    <View style={styles.otpRow}>
      {digits.map((d, i) => (
        <TextInput
          key={i}
          ref={r => { refs.current[i] = r; }}
          style={[styles.otpBox, !!d && styles.otpBoxFilled]}
          value={d}
          maxLength={1}
          keyboardType="number-pad"
          onChangeText={t => handleChange(i, t)}
          onKeyPress={({ nativeEvent }) => handleKey(i, nativeEvent.key)}
          selectTextOnFocus
        />
      ))}
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function ForgotPasswordScreen() {
  const router = useRouter();

  const [step,       setStep]       = useState(0);
  const [loading,    setLoading]    = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Step 0 — find account
  const [username,   setUsername]   = useState('');
  const [foundUser,  setFoundUser]  = useState<SamajUserM | null>(null);
  const [foundEmail, setFoundEmail] = useState('');   // actual email (for sending OTP)

  // Step 1 — OTP
  const [serverOtp,   setServerOtp]   = useState('');
  const [otp,         setOtp]         = useState('');
  const [resending,   setResending]   = useState(false);
  const [cooldown,    setCooldown]    = useState(0);
  const [otpTimeLeft, setOtpTimeLeft] = useState(0);   // 0–120 seconds
  const [otpExpired,  setOtpExpired]  = useState(false);
  const otpTimerRef  = useRef<ReturnType<typeof setInterval> | null>(null);

  // Clear OTP timer on unmount
  useEffect(() => () => { if (otpTimerRef.current) clearInterval(otpTimerRef.current); }, []);

  // Step 2 — new password
  const [password,  setPassword]  = useState('');
  const [confirm,   setConfirm]   = useState('');
  const [showPass,  setShowPass]  = useState(false);
  const [showConf,  setShowConf]  = useState(false);

  const [alertCfg, setAlertCfg] = useState<{
    visible: boolean; type: AlertType; title: string; message: string;
    buttons?: AlertButton[];
  }>({ visible: false, type: 'info', title: '', message: '' });

  const showAlert = useCallback((
    type: AlertType, title: string, message: string, buttons?: AlertButton[]
  ) => setAlertCfg({ visible: true, type, title, message, buttons }), []);
  const hideAlert = useCallback(() =>
    setAlertCfg(prev => ({ ...prev, visible: false })), []);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const formatOtpTime = (secs: number) =>
    `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

  // ── Pull-to-refresh — resets everything back to step 0 ──────────────────
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Clear OTP timer
    if (otpTimerRef.current) clearInterval(otpTimerRef.current);
    // Reset all state
    setStep(0);
    setUsername('');
    setFoundUser(null);
    setFoundEmail('');
    setServerOtp('');
    setOtp('');
    setCooldown(0);
    setOtpTimeLeft(0);
    setOtpExpired(false);
    setPassword('');
    setConfirm('');
    setLoading(false);
    setRefreshing(false);
  }, []);

  // 30-second resend cooldown
  const startCooldown = (secs = 30) => {
    setCooldown(secs);
    const id = setInterval(() => {
      setCooldown(prev => { if (prev <= 1) { clearInterval(id); return 0; } return prev - 1; });
    }, 1000);
  };

  // 2-minute OTP validity timer
  const startOtpTimer = () => {
    if (otpTimerRef.current) clearInterval(otpTimerRef.current);
    setOtpExpired(false);
    setOtpTimeLeft(120);
    otpTimerRef.current = setInterval(() => {
      setOtpTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(otpTimerRef.current!);
          setOtpExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // ── Step 0a: search by username ───────────────────────────────────────────
  const handleFindAccount = async () => {
    if (!username.trim()) {
      showAlert('warning', 'Required', 'Please enter your username.'); return;
    }
    setLoading(true);
    try {
      const result   = await SamajUserAPI.getusername(username.trim());
      const user     = Array.isArray(result) ? result[0] : result as SamajUserM | null;

      if (!user || !user.UserName) {
        showAlert('error', 'Not Found',
          'No account found with that username. Please check and try again.');
        return;
      }
      if (!user.Email) {
        showAlert('error', 'No Email',
          'This account has no email address on file. Please contact your Samaj administrator.');
        return;
      }
      setFoundUser(user);
      setFoundEmail(user.Email);
    } catch (err: any) {
      showAlert('error', 'Error',
        err?.response?.data?.message || err?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 0b: user confirms email → send OTP ──────────────────────────────
  const handleSendOtp = async () => {
    if (!foundEmail) return;
    setLoading(true);
    try {
      const code = await ForgetPasswordAPI.sendOtp(foundEmail);
      setServerOtp(String(code));
      setOtp('');
      startCooldown();
      startOtpTimer();
      setStep(1);
    } catch (err: any) {
      showAlert('error', 'Error',
        err?.response?.data?.message || err?.message || 'Could not send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 1: verify OTP ────────────────────────────────────────────────────
  const handleVerifyOtp = () => {
    if (otpExpired) {
      showAlert('warning', 'Code Expired', 'Your verification code has expired. Please request a new one.'); return;
    }
    if (otp.length < 6) {
      showAlert('warning', 'Incomplete', 'Please enter the 6-digit code sent to your email.'); return;
    }
    if (otp !== String(serverOtp)) {
      showAlert('error', 'Wrong Code', 'The code you entered is incorrect. Please try again.'); return;
    }
    if (otpTimerRef.current) clearInterval(otpTimerRef.current);
    setStep(2);
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || !foundEmail) return;
    setResending(true);
    try {
      const code = await ForgetPasswordAPI.sendOtp(foundEmail);
      setServerOtp(String(code));
      setOtp('');
      startCooldown();
      startOtpTimer();
      showAlert('success', 'Code Sent', 'A new verification code has been sent to your email.');
    } catch {
      showAlert('error', 'Error', 'Could not resend code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  // ── Step 2: reset password ────────────────────────────────────────────────
  const handleResetPassword = async () => {
    if (!password.trim()) {
      showAlert('warning', 'Required', 'Please enter a new password.'); return;
    }
    if (password.length < 6) {
      showAlert('warning', 'Too Short', 'Password must be at least 6 characters.'); return;
    }
    if (password !== confirm) {
      showAlert('error', 'Mismatch', 'Passwords do not match. Please try again.'); return;
    }
    if (!foundUser?.Id || !foundUser?.UserName) {
      showAlert('error', 'Error', 'User information missing. Please restart the process.'); return;
    }
    setLoading(true);
    try {
      await ForgetPasswordAPI.resetPassword({
        Id:       foundUser.Id,
        UserName: foundUser.UserName,
        Password: password,
      });
      showAlert('success', 'Password Reset!',
        'Your password has been changed successfully. Please log in with your new password.',
        [{ text: 'Go to Login', style: 'default', onPress: () => router.back() }]);
    } catch (err: any) {
      showAlert('error', 'Error',
        err?.response?.data?.message || err?.message || 'Could not reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#fdf6e3' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#7b1c1c"
            colors={['#7b1c1c']}
          />
        }
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={styles.headerPattern}>
            {[...Array(6)].map((_, i) => (
              <Text key={i} style={[styles.patternChar, { opacity: 0.06 + i * 0.015, fontSize: 22 + i * 5 }]}>ॐ</Text>
            ))}
          </View>
          <View style={styles.topBand}>
            {[...Array(12)].map((_, i) => <View key={i} style={styles.bandDot} />)}
          </View>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
            <FontAwesome6 name="arrow-left" size={16} color="#ffd700" />
          </TouchableOpacity>
          <View style={styles.emblemRing}>
            <View style={styles.emblemInner}>
              <Text style={styles.emblemEmoji}>🔐</Text>
            </View>
          </View>
          <Text style={styles.headerTitle}>Forgot Password?</Text>
          <Text style={styles.headerSub}>We'll help you reset it</Text>
          <View style={[styles.topBand, { marginTop: 16, marginBottom: 0 }]}>
            {[...Array(12)].map((_, i) => <View key={i} style={styles.bandDot} />)}
          </View>
        </View>

        {/* ── Card ── */}
        <View style={styles.card}>
          <StepBar current={step} />

          {/* ─── STEP 0: Find Account ─── */}
          {step === 0 && (
            <View>
              <Text style={styles.stepTitle}>Find Your Account</Text>
              <Text style={styles.stepDesc}>
                Enter your username and we'll find your account and show you the email address on file.
              </Text>

              {/* Username input */}
              <View style={styles.inputWrap}>
                <Text style={styles.fieldLabel}>Username <Text style={styles.required}>*</Text></Text>
                <View style={styles.inputBox}>
                  <View style={styles.inputIcon}>
                    <FontAwesome6 name="user" size={14} color="#a78845" />
                  </View>
                  <TextInput
                    style={styles.inputText}
                    placeholder="Enter your username"
                    placeholderTextColor="#b8a882"
                    value={username}
                    onChangeText={v => { setUsername(v); setFoundUser(null); setFoundEmail(''); }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                    onSubmitEditing={handleFindAccount}
                  />
                  {username.length > 0 && (
                    <TouchableOpacity onPress={() => { setUsername(''); setFoundUser(null); setFoundEmail(''); }} style={{ paddingHorizontal: 12 }}>
                      <FontAwesome6 name="xmark" size={12} color="#b8a882" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Find button — shown only when no user found yet */}
              {!foundUser && (
                <TouchableOpacity
                  style={[styles.primaryBtn, loading && styles.btnDisabled]}
                  onPress={handleFindAccount}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading
                    ? <ActivityIndicator color="#ffd700" size="small" />
                    : <>
                        <FontAwesome6 name="magnifying-glass" size={14} color="#ffd700" style={{ marginRight: 8 }} />
                        <Text style={styles.primaryBtnText}>Search Account</Text>
                      </>
                  }
                </TouchableOpacity>
              )}

              {/* ── Email suggestion chip (Facebook-style) ── */}
              {foundUser && foundEmail ? (
                <View>
                  {/* Divider */}
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>Account found</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <Text style={styles.chooseLabel}>
                    How do you want to receive the verification code?
                  </Text>

                  {/* Email option chip */}
                  <TouchableOpacity style={styles.emailChip} activeOpacity={0.85}>
                    <View style={styles.emailChipIcon}>
                      <FontAwesome6 name="envelope" size={18} color="#7b1c1c" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.emailChipLabel}>Send code to email</Text>
                      <Text style={styles.emailChipMasked}>{maskEmail(foundEmail)}</Text>
                    </View>
                    <View style={styles.emailChipCheck}>
                      <FontAwesome6 name="circle-check" size={20} color="#7b1c1c" />
                    </View>
                  </TouchableOpacity>

                  {/* Account info */}
                  <View style={styles.accountRow}>
                    <FontAwesome6 name="circle-user" size={16} color="#a78845" />
                    <Text style={styles.accountRowText}>
                      {foundUser.FullName
                        ? `${foundUser.FullName}  ·  @${foundUser.UserName}`
                        : `@${foundUser.UserName}`}
                    </Text>
                  </View>

                  {/* Continue button */}
                  <TouchableOpacity
                    style={[styles.primaryBtn, loading && styles.btnDisabled, { marginTop: 16 }]}
                    onPress={handleSendOtp}
                    disabled={loading}
                    activeOpacity={0.85}
                  >
                    {loading
                      ? <ActivityIndicator color="#ffd700" size="small" />
                      : <>
                          <FontAwesome6 name="paper-plane" size={14} color="#ffd700" style={{ marginRight: 8 }} />
                          <Text style={styles.primaryBtnText}>Send Verification Code</Text>
                        </>
                    }
                  </TouchableOpacity>

                  {/* Not you? */}
                  <TouchableOpacity
                    style={styles.notYouBtn}
                    onPress={() => { setFoundUser(null); setFoundEmail(''); setUsername(''); }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.notYouText}>Not your account? Try again</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {/* Cancel */}
              {!foundUser && (
                <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()} activeOpacity={0.7}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* ─── STEP 1: Verify OTP ─── */}
          {step === 1 && (
            <View>
              <Text style={styles.stepTitle}>Enter Security Code</Text>
              <Text style={styles.stepDesc}>
                We sent a 6-digit code to{' '}
                <Text style={styles.emailHighlight}>{maskEmail(foundEmail)}</Text>.
                {'\n'}Check your inbox and enter the code below.
              </Text>

              {/* ── Countdown / expired banner ── */}
              {otpExpired ? (
                <View style={styles.expiredBanner}>
                  <FontAwesome6 name="clock" size={14} color="#c0392b" />
                  <Text style={styles.expiredText}>Code expired — please request a new one</Text>
                </View>
              ) : (
                <View style={[
                  styles.countdownBanner,
                  otpTimeLeft <= 30 && styles.countdownBannerWarn,
                ]}>
                  <FontAwesome6
                    name="hourglass-half"
                    size={13}
                    color={otpTimeLeft <= 30 ? '#c0392b' : '#1a6b3c'}
                  />
                  <Text style={[
                    styles.countdownText,
                    otpTimeLeft <= 30 && styles.countdownTextWarn,
                  ]}>
                    Code expires in{' '}
                    <Text style={styles.countdownTimer}>{formatOtpTime(otpTimeLeft)}</Text>
                  </Text>
                </View>
              )}

              <OtpInput value={otp} onChange={setOtp} />

              <TouchableOpacity
                style={[styles.primaryBtn, (otp.length < 6 || otpExpired) && styles.btnDisabled]}
                onPress={handleVerifyOtp}
                disabled={otp.length < 6 || otpExpired}
                activeOpacity={0.85}
              >
                <FontAwesome6 name="shield-halved" size={14} color="#ffd700" style={{ marginRight: 8 }} />
                <Text style={styles.primaryBtnText}>Verify Code</Text>
              </TouchableOpacity>

              <View style={styles.resendRow}>
                <Text style={styles.resendLabel}>Didn't receive the code? </Text>
                <TouchableOpacity onPress={handleResendOtp} disabled={cooldown > 0 || resending} activeOpacity={0.7}>
                  {resending
                    ? <ActivityIndicator size="small" color="#7b1c1c" />
                    : <Text style={[styles.resendLink, cooldown > 0 && styles.resendLinkDisabled]}>
                        {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}
                      </Text>
                  }
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.cancelBtn} onPress={() => setStep(0)} activeOpacity={0.7}>
                <FontAwesome6 name="arrow-left" size={11} color="#7b5533" style={{ marginRight: 5 }} />
                <Text style={styles.cancelBtnText}>Back</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ─── STEP 2: New Password ─── */}
          {step === 2 && (
            <View>
              <Text style={styles.stepTitle}>Create New Password</Text>
              <Text style={styles.stepDesc}>
                Your identity has been verified. Please choose a strong new password for your account.
              </Text>

              <View style={styles.inputWrap}>
                <Text style={styles.fieldLabel}>New Password <Text style={styles.required}>*</Text></Text>
                <View style={styles.inputBox}>
                  <View style={styles.inputIcon}>
                    <FontAwesome6 name="lock" size={14} color="#a78845" />
                  </View>
                  <TextInput
                    style={styles.inputText}
                    placeholder="Enter new password"
                    placeholderTextColor="#b8a882"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPass}
                    returnKeyType="next"
                  />
                  <TouchableOpacity onPress={() => setShowPass(s => !s)} style={{ paddingHorizontal: 12 }}>
                    <FontAwesome6 name={showPass ? 'eye' : 'eye-slash'} size={14} color="#a78845" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.inputWrap}>
                <Text style={styles.fieldLabel}>Confirm Password <Text style={styles.required}>*</Text></Text>
                <View style={[styles.inputBox, !!(confirm && password && confirm !== password) && styles.inputBoxError]}>
                  <View style={styles.inputIcon}>
                    <FontAwesome6 name="lock" size={14}
                      color={confirm && password && confirm !== password ? '#c0392b' : '#a78845'} />
                  </View>
                  <TextInput
                    style={styles.inputText}
                    placeholder="Re-enter new password"
                    placeholderTextColor="#b8a882"
                    value={confirm}
                    onChangeText={setConfirm}
                    secureTextEntry={!showConf}
                    returnKeyType="done"
                    onSubmitEditing={handleResetPassword}
                  />
                  <TouchableOpacity onPress={() => setShowConf(s => !s)} style={{ paddingHorizontal: 12 }}>
                    <FontAwesome6 name={showConf ? 'eye' : 'eye-slash'} size={14} color="#a78845" />
                  </TouchableOpacity>
                </View>
                {!!(confirm && password && confirm !== password) && (
                  <View style={styles.errorRow}>
                    <FontAwesome6 name="circle-exclamation" size={11} color="#c0392b" />
                    <Text style={styles.errorText}>Passwords do not match</Text>
                  </View>
                )}
              </View>

              {/* Strength bar */}
              {password.length > 0 && (
                <View style={styles.strengthRow}>
                  {[1, 2, 3, 4].map(i => (
                    <View key={i} style={[
                      styles.strengthBar,
                      password.length >= i * 3 && {
                        backgroundColor: password.length < 6 ? '#e74c3c'
                          : password.length < 10 ? '#f39c12' : '#1a6b3c',
                      },
                    ]} />
                  ))}
                  <Text style={styles.strengthLabel}>
                    {password.length < 6 ? 'Weak' : password.length < 10 ? 'Fair' : 'Strong'}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.primaryBtn, loading && styles.btnDisabled]}
                onPress={handleResetPassword}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading
                  ? <ActivityIndicator color="#ffd700" size="small" />
                  : <>
                      <FontAwesome6 name="floppy-disk" size={14} color="#ffd700" style={{ marginRight: 8 }} />
                      <Text style={styles.primaryBtnText}>Reset Password</Text>
                    </>
                }
              </TouchableOpacity>
            </View>
          )}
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

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: 40 },

  header: {
    backgroundColor: '#7b1c1c', paddingTop: 48, paddingBottom: 0,
    alignItems: 'center', overflow: 'hidden',
    borderBottomLeftRadius: 36, borderBottomRightRadius: 36,
  },
  headerPattern: {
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
  backBtn: {
    position: 'absolute', top: 56, left: 18,
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  emblemRing: {
    width: 86, height: 86, borderRadius: 43,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 2, borderColor: 'rgba(255,215,0,0.5)',
    justifyContent: 'center', alignItems: 'center',
    marginTop: 20, marginBottom: 12,
  },
  emblemInner: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center', alignItems: 'center',
  },
  emblemEmoji:  { fontSize: 36 },
  headerTitle:  { fontSize: 24, fontWeight: '800', color: '#ffd700', letterSpacing: 1.5, fontFamily: 'serif', marginBottom: 4 },
  headerSub:    { fontSize: 12, color: 'rgba(255,215,0,0.7)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 16 },

  card: {
    backgroundColor: '#fff', marginHorizontal: 20, marginTop: -20,
    borderRadius: 24, padding: 24,
    shadowColor: '#7b1c1c', shadowOpacity: 0.12, shadowRadius: 16, elevation: 8,
    borderWidth: 1, borderColor: 'rgba(192,160,96,0.2)',
  },

  // Step bar
  stepBar:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  stepItem:      { alignItems: 'center', gap: 6 },
  stepCircle:    { width: 28, height: 28, borderRadius: 14, backgroundColor: '#f0e8d0', borderWidth: 1.5, borderColor: '#e0cba0', justifyContent: 'center', alignItems: 'center' },
  stepCircleActive: { backgroundColor: '#7b1c1c', borderColor: '#7b1c1c' },
  stepNum:       { fontSize: 12, fontWeight: '700', color: '#a78845' },
  stepNumActive: { color: '#fff' },
  stepLabel:       { fontSize: 10, fontWeight: '600', color: '#c0a060', textAlign: 'center', maxWidth: 64 },
  stepLabelActive: { color: '#7b1c1c', fontWeight: '800' },
  stepLine:       { flex: 1, height: 1.5, backgroundColor: '#e0cba0', marginBottom: 18, marginHorizontal: 4 },
  stepLineActive: { backgroundColor: '#7b1c1c' },

  stepTitle: { fontSize: 19, fontWeight: '800', color: '#2c1a0e', fontFamily: 'serif', marginBottom: 8 },
  stepDesc:  { fontSize: 13, color: '#7b5533', lineHeight: 19, marginBottom: 22 },
  emailHighlight: { fontWeight: '700', color: '#7b1c1c' },

  // Input
  inputWrap:  { marginBottom: 16 },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: '#6b4c1e', marginBottom: 7, letterSpacing: 0.6, textTransform: 'uppercase' },
  required:   { color: '#c0392b', fontSize: 13 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fdf6e3', borderWidth: 1.5,
    borderColor: '#e8d5b0', borderRadius: 14, minHeight: 52,
  },
  inputBoxError: { borderColor: '#c0392b', backgroundColor: '#fff8f8' },
  inputIcon:  { width: 46, alignItems: 'center', justifyContent: 'center' },
  inputText:  { flex: 1, fontSize: 14, color: '#2c1a0e', paddingVertical: 14, paddingRight: 12 },

  errorRow:  { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  errorText: { fontSize: 11, color: '#c0392b', fontWeight: '600' },

  // Divider
  dividerRow:  { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#e8d5b0' },
  dividerText: { fontSize: 11, fontWeight: '700', color: '#a78845', textTransform: 'uppercase', letterSpacing: 0.5 },

  chooseLabel: { fontSize: 13, color: '#7b5533', marginBottom: 12, fontWeight: '500' },

  // Email chip (Facebook-style)
  emailChip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff8f0', borderRadius: 14,
    padding: 14, marginBottom: 10,
    borderWidth: 2, borderColor: '#7b1c1c',
  },
  emailChipIcon: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#f5ead0',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  emailChipLabel:  { fontSize: 11, color: '#a78845', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 3 },
  emailChipMasked: { fontSize: 15, fontWeight: '800', color: '#2c1a0e', letterSpacing: 0.3 },
  emailChipCheck:  { marginLeft: 8 },

  accountRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fdf6e3', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: '#e8d5b0',
  },
  accountRowText: { fontSize: 13, color: '#7b5533', fontWeight: '600' },

  notYouBtn:  { alignItems: 'center', paddingVertical: 12, marginTop: 6 },
  notYouText: { fontSize: 13, color: '#7b1c1c', fontWeight: '700', textDecorationLine: 'underline' },

  // OTP
  // Countdown / expired
  countdownBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#f0fdf4', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10, marginBottom: 14,
    borderWidth: 1, borderColor: '#bbf7d0',
  },
  countdownBannerWarn: { backgroundColor: '#fff8f0', borderColor: '#fecaca' },
  countdownText:     { fontSize: 13, color: '#1a6b3c', fontWeight: '600', flex: 1 },
  countdownTextWarn: { color: '#c0392b' },
  countdownTimer:    { fontWeight: '800', fontFamily: 'monospace' },

  expiredBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff0f0', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10, marginBottom: 14,
    borderWidth: 1, borderColor: '#fecaca',
  },
  expiredText: { fontSize: 13, color: '#c0392b', fontWeight: '700', flex: 1 },

  otpRow:      { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 24, marginTop: 8 },
  otpBox: {
    width: 40, height: 46, borderRadius: 10,
    backgroundColor: '#fdf6e3', borderWidth: 1.5, borderColor: '#e0cba0',
    textAlign: 'center', fontSize: 18, fontWeight: '800', color: '#2c1a0e',
  },
  otpBoxFilled: { borderColor: '#7b1c1c', backgroundColor: '#fff8f0' },

  resendRow:          { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 12, marginBottom: 4 },
  resendLabel:        { fontSize: 13, color: '#7b5533' },
  resendLink:         { fontSize: 13, fontWeight: '700', color: '#7b1c1c', textDecorationLine: 'underline' },
  resendLinkDisabled: { color: '#c0a060', textDecorationLine: 'none' },

  // Password strength
  strengthRow:   { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 16 },
  strengthBar:   { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#e8d5b0' },
  strengthLabel: { fontSize: 11, color: '#a78845', fontWeight: '700', marginLeft: 4, width: 40 },

  // Buttons
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#7b1c1c', borderRadius: 16, paddingVertical: 16, marginTop: 8,
    borderWidth: 1.5, borderColor: 'rgba(255,215,0,0.25)',
    elevation: 4, shadowColor: '#7b1c1c', shadowOpacity: 0.25, shadowRadius: 8,
  },
  btnDisabled:    { opacity: 0.5 },
  primaryBtnText: { color: '#ffd700', fontSize: 15, fontWeight: '800', letterSpacing: 0.8 },

  cancelBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginTop: 14, paddingVertical: 12,
    backgroundColor: '#fdf6e3', borderRadius: 14,
    borderWidth: 1.5, borderColor: '#e8d5b0',
  },
  cancelBtnText: { color: '#7b5533', fontSize: 14, fontWeight: '700' },

  footer:    { alignItems: 'center', paddingTop: 28, paddingBottom: 8 },
  footerText:{ color: 'rgba(167,136,69,0.5)', fontSize: 16, letterSpacing: 8 },
  footerSub: { color: '#c0a060', fontSize: 11, letterSpacing: 1.5, marginTop: 6, textTransform: 'uppercase' },
});
