import 'react-native-gesture-handler';
import React, { useEffect, useState, useCallback } from 'react';
import {View, Text, StyleSheet, Image, TouchableOpacity} from 'react-native';
import CustomAlert, { AlertType, AlertButton } from '@/components/CustomAlert';
import { buildImgUrl } from '@/src/utils/imageUtils';
import { GestureHandlerRootView, ScrollView } from 'react-native-gesture-handler';
import {createDrawerNavigator,DrawerContentScrollView,} from '@react-navigation/drawer';
import { FontAwesome6 } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import HomeScreen from '../screens/HomeScreen';
import RegisterScreen from '../screens/RegistrationScreen';
import Familyscreen from '../screens/FamilyScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import ApprovalScreen from '../screens/ApprovalScreen';
import { router } from 'expo-router';
import SamajMasterScreen from '../screens/SamajMasterScreen';
import SamajMasterEditScreen from '../screens/SamajMasterEditScreen';
import EventScreen from '../screens/EventScreen';

const Drawer = createDrawerNavigator();

const MENU_ITEMS = [
  { icon: 'house',             label: 'Home',              route: 'Home',         color: '#7b1c1c', roles: null         },
  { icon: 'tree',              label: 'Add Family Member', route: 'Family',       color: '#15803d', roles: null         },
  { icon: 'calendar-days',     label: 'Events',            route: 'Events',       color: '#0f766e', roles: null         },
  { icon: 'building-columns',  label: 'Samaj Master',      route: 'Samaj',        color: '#9333ea', roles: ['superadmin'] },
  { icon: 'building-columns',  label: 'Edit Samaj',        route: 'SamajEdit',    color: '#9333ea', roles: ['superadmin', 'admin'] },
  { icon: 'user-check',        label: 'Approvals',         route: 'Approval',     color: '#1d4ed8', roles: ['superadmin', 'admin'] },
];

export default function DrawerNavigator() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Drawer.Navigator
        screenOptions={{ headerShown: false, drawerStyle: { width: '80%' } }}
        drawerContent={(props) => <CustomDrawer {...props} />}
      >
        <Drawer.Screen name="Home"        component={HomeScreen} />
        <Drawer.Screen name="Signup"      component={RegisterScreen} initialParams={{ inner: false }} />
        <Drawer.Screen name="Family"      component={Familyscreen} />
        <Drawer.Screen name="EditProfile" component={EditProfileScreen} />
        <Drawer.Screen name="Approval"      component={ApprovalScreen} />
        <Drawer.Screen name="Samaj"         component={SamajMasterScreen} />
        <Drawer.Screen name="SamajEdit"     component={SamajMasterEditScreen} />
        <Drawer.Screen name="Events"        component={EventScreen} />

      </Drawer.Navigator>
    </GestureHandlerRootView>
  );
}


function CustomDrawer(props: any) {
  const { navigation, state } = props;
  const activeRoute = state?.routeNames?.[state?.index] ?? 'Home';

  const [user, setUser] = useState<{
     Id?: string;  
  SamajId?: string;

  FullName?: string;
  MobileNo?: string;
  Email?: string;
  Dob?: string;
  Gender?: string;
  MartialStatus?: string;
  Profession?: string;
  City?: string;
  State?: string;
  Address?: string;
  Education?: string;

  CreatedBy?: string;
  CreatedOn?: string;   
  UpdatedBy?: string;
  UpdatedOn?: string;

  Status?: number;
  Image?: string;
  ApvBy?: string;
  ApvOn?: string;
  RoleId?: string;
  Password?: string;
  UserName?: string;
  RoleName?: string;
  SamajName?: string;
  }>({});

  const [alertCfg, setAlertCfg] = useState<{
    visible: boolean; type: AlertType; title: string; message: string;
    buttons?: AlertButton[];
  }>({ visible: false, type: 'info', title: '', message: '' });

  const showAlert = useCallback((
    type: AlertType, title: string, message: string, buttons?: AlertButton[]
  ) => setAlertCfg({ visible: true, type, title, message, buttons }), []);

  const hideAlert = useCallback(() =>
    setAlertCfg(prev => ({ ...prev, visible: false })), []);

  const loadUser = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem('samaj_user');
      if (stored) 
        setUser(JSON.parse(stored));
    } catch {
      
    }
  }, []);

  useEffect(() => {
    loadUser();
    const unsub = navigation.addListener('state', loadUser);
    return unsub;
  }, []);

  const handleLogout = () => {
    showAlert('warning', 'Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout', style: 'destructive',
        onPress: async () => {
          await AsyncStorage.removeItem('samaj_user');
          router.replace('/(tabs)');
        },
      },
    ]);
  };

  const displayName  = user.FullName || user.UserName || 'Member';
  const displayEmail = user.Email    || '';
  const displayRole  = user.RoleName || 'Member';
  const displaySamaj = user.SamajName || 'समाज पोर्टल';
  const initial      = displayName.charAt(0).toUpperCase();

  const profileImageUrl = buildImgUrl(user.Image);

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={{ flex: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <ScrollView>
        <View style={styles.header}>
          <View style={styles.headerPattern}>
            {[...Array(5)].map((_, i) => (
              <Text
                key={i}
                style={[styles.patternChar, { opacity: 0.07 + i * 0.012, fontSize: 22 + i * 5 }]}
              >
                ॐ
              </Text>
            ))}
          </View>

          <View style={styles.goldBand}>
            {[...Array(16)].map((_, i) => <View key={i} style={styles.bandDot} />)}
          </View>

          <View style={styles.avatarOuter}>
            <View style={styles.avatarMid}>
             {profileImageUrl ? (
  <Image
    source={{ uri: profileImageUrl }}
    style={styles.avatarImg}
    resizeMode="cover"
  />
) : (
  <View style={styles.avatarFallback}>
    <Text style={styles.avatarInitial}>{initial}</Text>
  </View>
)}
            </View>
            <View style={styles.avatarOnline} />
          </View>

          <Text style={styles.userName}>{displayName}</Text>
          {displayEmail ? <Text style={styles.userEmail}>{displayEmail}</Text> : null}

          <View style={styles.roleBadge}>
            <FontAwesome6 name="shield-halved" size={10} color="#ffd700" />
            <Text style={styles.roleText}>{displayRole}</Text>
          </View>

          <Text style={styles.samajName}>{displaySamaj}</Text>

          <View style={[styles.goldBand, { marginBottom: 0 }]}>
            {[...Array(16)].map((_, i) => <View key={i} style={styles.bandDot} />)}
          </View>
        </View>

        <View style={styles.ornamentRow}>
          <View style={styles.ornamentLine} />
          <Text style={styles.ornamentChar}>❈</Text>
          <View style={styles.ornamentLine} />
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.menuGroupLabel}>MAIN MENU</Text>
          {MENU_ITEMS.filter(item => !item.roles || item.roles.includes(user.RoleName?.toLowerCase() ?? '')).map((item) => {
            const isActive = activeRoute === item.route;
            return (
              <TouchableOpacity
                key={item.route}
                style={[styles.menuItem, isActive && styles.menuItemActive]}
                onPress={() => navigation.navigate(item.route)}
                activeOpacity={0.75}
              >
                {isActive && <View style={styles.activeBar} />}
                <View style={[
                  styles.menuIconWrap,
                  { backgroundColor: isActive ? item.color : item.color + '18' },
                ]}>
                  <FontAwesome6
                    name={item.icon} size={14}
                    color={isActive ? '#fff' : item.color}
                  />
                </View>
                <Text style={[styles.menuLabel, isActive && { color: item.color, fontWeight: '800' }]}>
                  {item.label}
                </Text>
                {isActive && (
                  <FontAwesome6 name="chevron-right" size={10} color={item.color} style={{ marginLeft: 'auto' }} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.menuGroupLabel}>ACCOUNT</Text>

          <TouchableOpacity style={styles.menuItem} activeOpacity={0.75}
            onPress={() => navigation.navigate('EditProfile')}>
            <View style={[styles.menuIconWrap, { backgroundColor: '#55555518' }]}>
              <FontAwesome6 name="user-pen" size={14} color="#555" />
            </View>
            <Text style={styles.menuLabel}>Edit Profile</Text>
          </TouchableOpacity>

          
        </View>

        <View style={{ flex: 1, minHeight: 20 }} />

        <View style={styles.footer}>
          <View style={styles.versionRow}>
            <Text style={styles.versionText}>🪷 समाज पोर्टल  v1.0</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
            <View style={styles.logoutIcon}>
              <FontAwesome6 name="right-from-bracket" size={14} color="#c0392b" />
            </View>
            <Text style={styles.logoutText}>Logout</Text>
            <FontAwesome6 name="chevron-right" size={10} color="#c0392b" style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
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
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#7b1c1c',
    paddingBottom: 0,
    alignItems: 'center',
    overflow: 'hidden',
  },
  headerPattern: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'space-around', alignItems: 'center',
  },
  patternChar: { color: '#fff', fontFamily: 'serif' },
  goldBand: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 4, paddingVertical: 7, backgroundColor: 'rgba(0,0,0,0.18)', width: '100%',
  },
  bandDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#ffd700', opacity: 0.65 },
  avatarOuter: {
    width: 92, height: 92, borderRadius: 46,
    backgroundColor: 'rgba(255,215,0,0.25)',
    justifyContent: 'center', alignItems: 'center',
    marginTop: 22, marginBottom: 0,
    borderWidth: 2, borderColor: 'rgba(255,215,0,0.5)',
    position: 'relative',
  },
  avatarMid: {
    width: 78, height: 78, borderRadius: 39,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: 'rgba(255,215,0,0.6)',
    overflow: 'hidden',
  },
  avatarImg: { width: 78, height: 78, borderRadius: 39 },
  avatarFallback: {
    width: 78, height: 78, borderRadius: 39,
    backgroundColor: 'rgba(255,215,0,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarInitial: { fontSize: 32, fontWeight: '800', color: '#ffd700', fontFamily: 'serif' },
  avatarOnline: {
    position: 'absolute', bottom: 6, right: 6,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: '#22c55e', borderWidth: 2.5, borderColor: '#7b1c1c',
  },
  userName:  { color: '#fff', fontSize: 18, fontWeight: '800', fontFamily: 'serif', marginTop: 12 },
  userEmail: { color: 'rgba(255,255,255,0.65)', fontSize: 11, marginTop: 3, letterSpacing: 0.3 },
  roleBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,215,0,0.18)', borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 4, marginTop: 8,
    borderWidth: 1, borderColor: 'rgba(255,215,0,0.3)',
  },
  roleText: { color: '#ffd700', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  samajName: {
    color: 'rgba(255,255,255,0.45)', fontSize: 10,
    letterSpacing: 2, textTransform: 'uppercase',
    marginTop: 6, marginBottom: 16,
  },
  ornamentRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  ornamentLine: { flex: 1, height: 1, backgroundColor: '#e8d5b0' },
  ornamentChar: { color: '#d4aa70', fontSize: 13, marginHorizontal: 8 },
  menuSection: { paddingHorizontal: 12, marginBottom: 6 },
  menuGroupLabel: {
    fontSize: 9, fontWeight: '800', color: '#c0a060',
    letterSpacing: 1.5, paddingHorizontal: 10,
    paddingBottom: 8, paddingTop: 4,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 11, paddingHorizontal: 10,
    borderRadius: 12, marginBottom: 3,
    position: 'relative', overflow: 'hidden',
  },
  menuItemActive: { backgroundColor: '#fdf6e3' },
  activeBar: {
    position: 'absolute', left: 0, top: 8, bottom: 8,
    width: 3, borderRadius: 2, backgroundColor: '#7b1c1c',
  },
  menuIconWrap: {
    width: 34, height: 34, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  menuLabel: { fontSize: 13, color: '#3d2008', fontWeight: '600' },
  footer: {
    paddingHorizontal: 14, paddingBottom: 28, paddingTop: 8,
    borderTopWidth: 1, borderColor: '#f0e0c0',
  },
  versionRow: { alignItems: 'center', paddingVertical: 8, marginBottom: 6 },
  versionText: { fontSize: 10, color: '#c0a060', letterSpacing: 1 },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff0f0', borderRadius: 12,
    paddingVertical: 12, paddingHorizontal: 14,
    borderWidth: 1.5, borderColor: 'rgba(192,57,43,0.2)',
  },
  logoutIcon: {
    width: 32, height: 32, borderRadius: 9,
    backgroundColor: 'rgba(192,57,43,0.1)',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  logoutText: { fontSize: 13, fontWeight: '700', color: '#c0392b' },
});
