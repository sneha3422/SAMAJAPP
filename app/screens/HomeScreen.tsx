import { EventAPI, SamajFamilyAPI, SamajMasterAPI, SamajUserAPI } from '@/src/services/API';
import { buildImgUrl } from '@/src/utils/imageUtils';
import { EventM } from '@/types/EventM';
import { FontAwesome6 } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {ActivityIndicator,Dimensions,Image,KeyboardAvoidingView,Modal,Platform,RefreshControl,ScrollView,StatusBar,StyleSheet,Text,TouchableOpacity,View,} from 'react-native';

const { width } = Dimensions.get('window');

const RELATION_ORDER: Record<string, number> = {
  GrandFather: 0, GrandMother: 1,
  Father: 2, Mother: 3,
  Brother: 4, Bhabhi: 5,
  Sister: 6, Jiju: 7,
  Husband: 8, Wife: 9,
  Son: 10, Bahu: 11,
  Daughter: 12, Damad: 13,
  GrandSon: 14, GrandDaughter: 15,
  Nephew: 16, Niece: 17,
};

const RELATION_COLOR: Record<string, string> = {
  GrandFather: '#5b21b6', GrandMother: '#7c3aed',
  Father: '#991b1b',      Mother: '#be123c',
  Brother: '#15803d',     Bhabhi: '#16a34a',
  Sister: '#0f766e',      Jiju: '#0d9488',
  Husband: '#1d4ed8',     Wife: '#2563eb',
  Son: '#b45309',         Bahu: '#d97706',
  Daughter: '#c2410c',    Damad: '#ea580c',
  GrandSon: '#0369a1',    GrandDaughter: '#0284c7',
  Nephew: '#64748b',      Niece: '#475569',
};

interface QuickAction {
  icon: string; label: string; sublabel: string;
  color: string; bg: string; onPress: () => void;
}
interface StatCard {
  icon: string; value: string; label: string; color: string;
}

const OrnamentDivider = () => (
  <View style={styles.ornamentRow}>
    <View style={styles.ornamentLine} />
    <Text style={styles.ornamentDiamond}>❖</Text>
    <View style={styles.ornamentLine} />
  </View>
);

const SectionHeader = ({ icon, title }: { icon: string; title: string }) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionIconWrap}>
      <FontAwesome6 name={icon} size={13} color="#fff" />
    </View>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionLine} />
  </View>
);

const StatCard = ({ icon, value, label, color }: StatCard) => (
  <View style={[styles.statCard, { borderTopColor: color }]}>
    <View style={[styles.statIconWrap, { backgroundColor: color + '18' }]}>
      <FontAwesome6 name={icon} size={18} color={color} />
    </View>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);


const QuickActionCard = ({ icon, label, sublabel, color, bg, onPress }: QuickAction) => (
  <TouchableOpacity style={[styles.actionCard, { backgroundColor: bg }]} onPress={onPress} activeOpacity={0.8}>
    <View style={[styles.actionIconWrap, { backgroundColor: color }]}>
      <FontAwesome6 name={icon} size={20} color="#fff" />
    </View>
    <Text style={styles.actionLabel}>{label}</Text>
    <Text style={styles.actionSub}>{sublabel}</Text>
    <View style={[styles.actionArrow, { backgroundColor: color + '22' }]}>
      <FontAwesome6 name="chevron-right" size={10} color={color} />
    </View>
  </TouchableOpacity>
);

const PROF_META: Record<string, { icon: string; color: string }> = {
  'Doctor':              { icon: 'user-doctor',         color: '#0e7490' },
  'Engineer':            { icon: 'screwdriver-wrench',  color: '#1a6b3c' },
  'CA':                  { icon: 'calculator',          color: '#7b1c1c' },
  'Government Employee': { icon: 'building-columns',    color: '#1d4ed8' },
  'Teacher':             { icon: 'chalkboard-user',     color: '#9333ea' },
  'Business':            { icon: 'briefcase',           color: '#b5830a' },
  'Job':                 { icon: 'id-card',             color: '#0f766e' },
  'Student':             { icon: 'graduation-cap',      color: '#7c3aed' },
  'Self-Employed':       { icon: 'store',               color: '#c2410c' },
  'Homemaker':           { icon: 'house-chimney-heart', color: '#be185d' },
  'Artist':              { icon: 'palette',             color: '#d97706' },
  'Retired':             { icon: 'person-cane',         color: '#64748b' },
  'Other':               { icon: 'ellipsis',            color: '#6b7280' },
};
const getProfMeta = (p: string) => PROF_META[p] ?? { icon: 'briefcase', color: '#6b7280' };

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export default function HomeScreen({ navigation }: any) {
  const [userName, setUserName]     = useState('Member');
  const [userRole, setUserRole]     = useState('');
  const [userImage, setUserImage]   = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);

  const [totalMembers, setTotalMembers] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [newCount, setNewCount]         = useState(0);
  const [birthdays, setBirthdays]       = useState<any[]>([]);

  const [samajName, setSamajName]           = useState('');
  const [adhyaksh, setAdhyaksh]             = useState('');
  const [kosaAdhyaksh, setKosaAdhyaksh]     = useState('');
  const [sachiv, setSachiv]                 = useState('');
  const [notifCount, setNotifCount]         = useState(0);
  const [professionStats, setProfessionStats] = useState<{ profession: string; count: number; members: any[] }[]>([]);
  const [selectedProf, setSelectedProf]       = useState<{ profession: string; members: any[] } | null>(null);

  const [myFamily, setMyFamily]                         = useState<any[]>([]);
  const [selectedFamilyMember, setSelectedFamilyMember] = useState<any | null>(null);
  const [upcomingEvents, setUpcomingEvents]             = useState<EventM[]>([]);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'शुभ प्रभात';
    if (h < 17) return 'शुभ अपराह्न';
    return 'शुभ संध्या';
  })();

  const loadAll = useCallback(async () => {
    let rawAdhyaksh = '', rawKosaAdhyaksh = '', rawSachiv = '';
    try {
      const stored = await AsyncStorage.getItem('samaj_user');
      const user   = stored ? JSON.parse(stored) : null;
      if (user) {
        setUserName(user.FullName || user.UserName || 'Member');
        setUserRole(user.RoleName || '');
        setUserImage(buildImgUrl(user.Image));
      }

      const sid: string = user?.SamajId ?? '';
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      if (sid) {
        try {
          const allSamajs = await SamajMasterAPI.getAll();
          const rec = Array.isArray(allSamajs)
            ? allSamajs.find((s: any) => String(s.Id) === String(sid))
            : null;
          if (rec) {
            setSamajName(rec.SamajName ?? '');
            rawAdhyaksh     = rec.Adhyaksh     ?? '';
            rawKosaAdhyaksh = rec.KosaAdhyaksh ?? '';
            rawSachiv       = rec.Sachiv       ?? '';
          }
        } catch {}

        try {
          const apvData = await SamajUserAPI.getApv(sid);
          const apvCount = Array.isArray(apvData) ? apvData.length : 0;
          setNotifCount(apvCount);
          setPendingCount(apvCount);
        } catch {}
      }

      const allUsers = await SamajUserAPI.getAll();

      const samajUsers = Array.isArray(allUsers)
        ? allUsers.filter((u: any) => String(u.SamajId).toLowerCase() === String(sid).toLowerCase())
        : [];

      const findName = (stored: string) => {
        if (!stored) return '';
        const lo = stored.toLowerCase();
        const match = samajUsers.find((u: any) =>
          (u.Id         && String(u.Id).toLowerCase()       === lo) ||
          (u.UserName   && String(u.UserName).toLowerCase() === lo)
        );
        return match ? (match.FullName || match.UserName || stored) : stored;
      };
      setAdhyaksh(findName(rawAdhyaksh));
      setKosaAdhyaksh(findName(rawKosaAdhyaksh));
      setSachiv(findName(rawSachiv));

      const recent = samajUsers.filter((u: any) => {
        if (!u.CreatedOn) return false;
        return new Date(u.CreatedOn) >= thirtyDaysAgo;
      });

      setTotalMembers(samajUsers.length);
      setNewCount(recent.length);

      const profMap: Record<string, any[]> = {};
      samajUsers.forEach((u: any) => {
        const p = u.Profession?.trim() || 'Other';
        if (!profMap[p]) profMap[p] = [];
        profMap[p].push(u);
      });
      setProfessionStats(
        Object.entries(profMap)
          .map(([profession, members]) => ({ profession, count: members.length, members }))
          .sort((a, b) => b.count - a.count)
      );

      const currentMonth = new Date().getMonth();
      const currentDay   = new Date().getDate();
      const bdayMembers  = samajUsers
        .filter((u: any) => {
          const dob = u.DOB || u.DateOfBirth || u.Dob;
          if (!dob) return false;
          const d = new Date(dob);
          return !isNaN(d.getTime()) && d.getMonth() === currentMonth && d.getDate() >= currentDay;
        })
        .sort((a: any, b: any) => {
          const da = new Date(a.DOB || a.DateOfBirth || a.Dob).getDate();
          const db = new Date(b.DOB || b.DateOfBirth || b.Dob).getDate();
          return da - db;
        });
      setBirthdays(bdayMembers);

      const uid: string = user?.Id ?? user?.UserId ?? '';
      if (uid) {
        try {
          const allFamily = await SamajFamilyAPI.getAll();
          setMyFamily(
            Array.isArray(allFamily)
              ? allFamily
                  .filter((f: any) => String(f.UserId).toLowerCase() === uid.toLowerCase())
                  .sort((a: any, b: any) =>
                    (RELATION_ORDER[a.Relation] ?? 99) - (RELATION_ORDER[b.Relation] ?? 99)
                  )
              : []
          );
        } catch { setMyFamily([]); }
      }

      try {
        const allEvents = await EventAPI.getAll();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcoming = Array.isArray(allEvents)
          ? allEvents
              .filter((e: EventM) => {
                if (e.DelFlag) return false;
                if (sid && String(e.SamajId ?? '').toLowerCase() !== sid.toLowerCase()) return false;
                if (!e.EventDate) return true;
                return new Date(e.EventDate as string) >= today;
              })
              .sort((a: EventM, b: EventM) => {
                const da = a.EventDate ? new Date(a.EventDate as string).getTime() : 0;
                const db = b.EventDate ? new Date(b.EventDate as string).getTime() : 0;
                return da - db;
              })
              .slice(0, 3)
          : [];
        setUpcomingEvents(upcoming);
      } catch { setUpcomingEvents([]); }
    } catch {}
    finally { setStatsLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => {
    setStatsLoading(true);
    loadAll();
  }, [loadAll]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }, [loadAll]);

  const isSuperAdmin = userRole.toLowerCase() === 'superadmin';
  const isAdmin      = userRole.toLowerCase() === 'admin';

  const quickActions: QuickAction[] = [
    ...(isSuperAdmin ? [{ icon: 'user-plus', label: 'Register', sublabel: 'Add new member', color: '#7b1c1c', bg: '#fff8f5', onPress: () => navigation.navigate('Signup', { inner: true }) }] : []),
    { icon: 'user-check',    label: 'Approvals', sublabel: 'Pending requests',   color: '#b5830a', bg: '#fffbf0', onPress: () => navigation.navigate('Approval') },
    ...((isAdmin || isSuperAdmin) ? [{ icon: 'calendar-plus', label: 'Add Event', sublabel: 'Create samaj event', color: '#1a6b3c', bg: '#f0fff8', onPress: () => navigation.navigate('Events') }] : []),
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#fdf6e3' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor="#7b1c1c" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7b1c1c" colors={['#7b1c1c']} />
        }
      >

        <View style={styles.heroBanner}>
          <View style={styles.heroPattern}>
            {[...Array(6)].map((_, i) => (
              <Text key={i} style={[styles.patternChar, { opacity: 0.07 + i * 0.015, fontSize: 28 + i * 6 }]}>ॐ</Text>
            ))}
          </View>

          <View style={styles.goldBand}>
            {[...Array(14)].map((_, i) => <View key={i} style={styles.bandDot} />)}
          </View>

          <View style={styles.navRow}>
            <TouchableOpacity style={styles.navBtn} onPress={() => navigation.openDrawer()} activeOpacity={0.7}>
              <FontAwesome6 name="bars" size={18} color="#ffd700" />
            </TouchableOpacity>

            <View style={styles.navCenter}>
              <Text style={styles.navLogo}>🪷</Text>
              <Text style={styles.navTitle}>सामाजिक ऐप</Text>
            </View>

              </View>

          <View style={styles.greetingRow}>
            <TouchableOpacity style={styles.heroAvatar} onPress={() => navigation.openDrawer()} activeOpacity={0.85}>
              {userImage
                ? <Image source={{ uri: userImage }} style={styles.heroAvatarImg} />
                : <View style={styles.heroAvatarFallback}>
                    <Text style={styles.heroAvatarInitial}>
                      {userName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
              }
              <View style={styles.heroAvatarOnline} />
            </TouchableOpacity>

            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.greetingText}>{greeting} 🙏</Text>
              <Text style={styles.greetingName}>{userName}</Text>
              {userRole ? <Text style={styles.greetingRole}>{userRole}</Text> : null}
            </View>
          </View>

          <View style={[styles.goldBand, { marginTop: 20 }]}>
            {[...Array(14)].map((_, i) => <View key={i} style={styles.bandDot} />)}
          </View>
        </View>

        <View style={styles.statsRow}>
          {statsLoading
            ? <ActivityIndicator color="#7b1c1c" style={{ flex: 1, paddingVertical: 18 }} />
            : <>
                <StatCard icon="users"        value={String(totalMembers)} label="Members"  color="#7b1c1c" />
                <StatCard icon="hourglass-half" value={String(pendingCount)} label="Pending"  color="#b5830a" />
                <StatCard icon="user-plus"    value={String(newCount)}     label="New (30d)" color="#1a6b3c" />
              </>
          }
        </View>

        {(adhyaksh || kosaAdhyaksh || sachiv) ? (
          <View style={styles.sectionCard}>
            <SectionHeader icon="users-gear" title="समाज परिषद" />
            {adhyaksh ? (
              <View style={styles.committeeRow}>
                <View style={[styles.committeeIcon, { backgroundColor: '#7b1c1c18' }]}>
                  <FontAwesome6 name="crown" size={14} color="#7b1c1c" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.committeeRole}>अध्यक्ष</Text>
                  <Text style={styles.committeeName}>{adhyaksh}</Text>
                </View>
              </View>
            ) : null}
            {kosaAdhyaksh ? (
              <View style={styles.committeeRow}>
                <View style={[styles.committeeIcon, { backgroundColor: '#b5830a18' }]}>
                  <FontAwesome6 name="coins" size={14} color="#b5830a" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.committeeRole}>कोषाध्यक्ष</Text>
                  <Text style={styles.committeeName}>{kosaAdhyaksh}</Text>
                </View>
              </View>
            ) : null}
            {sachiv ? (
              <View style={[styles.committeeRow, { borderBottomWidth: 0 }]}>
                <View style={[styles.committeeIcon, { backgroundColor: '#1a6b3c18' }]}>
                  <FontAwesome6 name="pen-to-square" size={14} color="#1a6b3c" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.committeeRole}>सचिव</Text>
                  <Text style={styles.committeeName}>{sachiv}</Text>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

       

        {userRole.toLowerCase() !== 'user' && (
          <View style={styles.sectionCard}>
            <SectionHeader icon="bolt" title="Quick Actions" />
            <View style={styles.actionsGrid}>
              {quickActions.map((a, i) => <QuickActionCard key={i} {...a} />)}
            </View>
          </View>
        )}

        {professionStats.length > 0 && (
          <View style={styles.sectionCard}>
            <SectionHeader icon="chart-pie" title="Profession Breakdown" />
            <View style={styles.profGrid}>
              {professionStats.map(({ profession, count, members }) => {
                const { icon, color } = getProfMeta(profession);
                return (
                  <TouchableOpacity
                    key={profession}
                    style={[styles.profCard, { borderLeftColor: color }]}
                    onPress={() => setSelectedProf({ profession, members })}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.profIconWrap, { backgroundColor: color + '18' }]}>
                      <FontAwesome6 name={icon} size={18} color={color} />
                    </View>
                    <Text style={[styles.profCount, { color }]}>{count}</Text>
                    <Text style={styles.profLabel} numberOfLines={2}>{profession}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        <OrnamentDivider />

        <View style={styles.sectionCard}>
          <SectionHeader icon="cake-candles" title={`Birthdays — ${MONTH_NAMES[new Date().getMonth()]}`} />
          {statsLoading ? (
            <ActivityIndicator color="#7b1c1c" style={{ paddingVertical: 18 }} />
          ) : birthdays.length === 0 ? (
            <View style={styles.emptyBday}>
              <Text style={styles.emptyBdayEmoji}>🎂</Text>
              <Text style={styles.emptyBdayText}>No birthdays this month</Text>
            </View>
          ) : (
            birthdays.map((u: any, i: number) => {
              const dob     = new Date(u.DOB || u.DateOfBirth || u.Dob);
              const day     = dob.getDate();
              const isToday = day === new Date().getDate();
              const age     = new Date().getFullYear() - dob.getFullYear();

              if (isToday) {
                return (
                  <View key={u.Id || i} style={styles.bdayTodayCard}>
                    <View style={styles.bdayTodayGlow} />
                    <Text style={styles.bdayHappyText}>🎉 Happy Birthday! 🎉</Text>
                    <View style={styles.bdayTodayInner}>
                      <View style={[styles.bdayDateBadge, { backgroundColor: '#be185d', borderColor: '#be185d' }]}>
                        <Text style={[styles.bdayDay, { color: '#fff' }]}>{day}</Text>
                        <Text style={[styles.bdayMon, { color: '#ffd6e7' }]}>{MONTH_NAMES[dob.getMonth()].slice(0, 3).toUpperCase()}</Text>
                      </View>
                      {buildImgUrl(u.Image)
                        ? <Image source={{ uri: buildImgUrl(u.Image)! }} style={[styles.bdayAvatar, { width: 48, height: 48, borderRadius: 24, borderColor: '#be185d', borderWidth: 2.5 }]} />
                        : <View style={[styles.bdayAvatarFallback, { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(190,24,93,0.18)' }]}>
                            <Text style={[styles.bdayAvatarInitial, { fontSize: 20 }]}>
                              {(u.FullName || u.UserName || '?').charAt(0).toUpperCase()}
                            </Text>
                          </View>
                      }
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.bdayTodayName}>{u.FullName || u.UserName || 'Unknown'}</Text>
                        <Text style={styles.bdayMeta}>{age} years • {[u.City, u.State].filter(Boolean).join(', ') || '—'}</Text>
                      </View>
                      <Text style={{ fontSize: 26 }}>🎂</Text>
                    </View>
                  </View>
                );
              }

              return (
                <View key={u.Id || i} style={[styles.bdayRow, i === birthdays.length - 1 && { borderBottomWidth: 0 }]}>
                  <View style={styles.bdayDateBadge}>
                    <Text style={styles.bdayDay}>{day}</Text>
                    <Text style={styles.bdayMon}>{MONTH_NAMES[dob.getMonth()].slice(0, 3).toUpperCase()}</Text>
                  </View>
                  {buildImgUrl(u.Image)
                    ? <Image source={{ uri: buildImgUrl(u.Image)! }} style={styles.bdayAvatar} />
                    : <View style={styles.bdayAvatarFallback}>
                        <Text style={styles.bdayAvatarInitial}>
                          {(u.FullName || u.UserName || '?').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                  }
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.bdayName}>{u.FullName || u.UserName || 'Unknown'}</Text>
                    <Text style={styles.bdayMeta}>
                      {age} years • {[u.City, u.State].filter(Boolean).join(', ') || '—'}
                    </Text>
                  </View>
                  <Text style={styles.bdayCake}>🎂</Text>
                </View>
              );
            })
          )}
        </View>

        {myFamily.length > 0 && (
          <View style={styles.sectionCard}>
            <SectionHeader icon="people-roof" title="मेरा परिवार" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.familyScroll}
            >
              {myFamily.map((f: any, i: number) => {
                const color   = RELATION_COLOR[f.Relation] ?? '#7b1c1c';
                const imgUrl  = buildImgUrl(f.Image);
                const initial = (f.FullName || '?').charAt(0).toUpperCase();
                return (
                  <TouchableOpacity
                    key={f.Id || i}
                    style={styles.familyCard}
                    onPress={() => setSelectedFamilyMember(f)}
                    activeOpacity={0.82}
                  >
                    <View style={[styles.familyAvatarRing, { borderColor: color }]}>
                      {imgUrl
                        ? <Image source={{ uri: imgUrl }} style={styles.familyAvatarImg} resizeMode="cover" />
                        : <View style={[styles.familyAvatarFb, { backgroundColor: color + '22' }]}>
                            <Text style={[styles.familyAvatarInitial, { color }]}>{initial}</Text>
                          </View>
                      }
                    </View>
                    <View style={[styles.familyCardRelBadge, { backgroundColor: color + '18', borderColor: color + '50' }]}>
                      <Text style={[styles.familyCardRelText, { color }]} numberOfLines={1}>{f.Relation || '—'}</Text>
                    </View>
                    <Text style={styles.familyName} numberOfLines={2}>{f.FullName || 'Unknown'}</Text>
                    {f.Profession ? (
                      <Text style={styles.familyProf} numberOfLines={1}>{f.Profession}</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        <View style={styles.sectionCard}>
          <SectionHeader icon="calendar" title="आगामी आयोजन" />

          {statsLoading ? (
            <ActivityIndicator color="#7b1c1c" style={{ paddingVertical: 18 }} />
          ) : upcomingEvents.length === 0 ? (
            <View style={styles.emptyEvents}>
              <Text style={styles.emptyEventsEmoji}>📅</Text>
              <Text style={styles.emptyEventsText}>कोई आगामी आयोजन नहीं</Text>
            </View>
          ) : (
            upcomingEvents.map((ev, i) => {
              const evDate = ev.EventDate ? new Date(ev.EventDate as string) : null;
              const day  = evDate ? evDate.getDate() : null;
              const mon  = evDate ? evDate.toLocaleString('en-IN', { month: 'short' }).toUpperCase() : null;
              const location = ev.City || ev.VenuName || ev.Location || null;
              const timeStr  = ev.StartTime
                ? new Date(ev.StartTime as string).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
                : null;

              return (
                <TouchableOpacity
                  key={ev.Id || i}
                  style={[styles.eventRow, i === upcomingEvents.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => navigation.navigate('Events')}
                  activeOpacity={0.8}
                >
                  {/* Date badge */}
                  <View style={styles.eventDateBadge}>
                    <Text style={styles.eventDateDay}>{day ?? '—'}</Text>
                    <Text style={styles.eventDateMon}>{mon ?? ''}</Text>
                  </View>

                  {/* Content */}
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.eventRowTitle} numberOfLines={1}>{ev.EventTitle || '—'}</Text>
                    <Text style={styles.eventRowMeta} numberOfLines={1}>
                      {[ev.EventCategory, location, timeStr].filter(Boolean).join('  •  ')}
                    </Text>
                  </View>

                  <FontAwesome6 name="chevron-right" size={12} color="#d4aa70" />
                </TouchableOpacity>
              );
            })
          )}

          <TouchableOpacity
            style={styles.homeViewAllBtn}
            onPress={() => navigation.navigate('Events')}
            activeOpacity={0.8}
          >
            <Text style={styles.homeViewAllText}>सभी आयोजन देखें</Text>
            <FontAwesome6 name="arrow-right" size={11} color="#7b1c1c" />
          </TouchableOpacity>
        </View>

      </ScrollView>

      <Modal
        visible={!!selectedFamilyMember}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedFamilyMember(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />

            {/* Header */}
            <View style={styles.modalHeader}>
              {buildImgUrl(selectedFamilyMember?.Image)
                ? <Image source={{ uri: buildImgUrl(selectedFamilyMember?.Image)! }} style={styles.detailAvatar} />
                : <View style={styles.detailAvatarFallback}>
                    <Text style={styles.detailAvatarInitial}>
                      {(selectedFamilyMember?.FullName || '?').charAt(0).toUpperCase()}
                    </Text>
                  </View>
              }
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.modalTitle}>{selectedFamilyMember?.FullName || '—'}</Text>
                {selectedFamilyMember?.Relation ? (
                  <View style={styles.detailRelBadge}>
                    <Text style={styles.detailRelText}>{selectedFamilyMember.Relation}</Text>
                  </View>
                ) : null}
              </View>
              <TouchableOpacity onPress={() => setSelectedFamilyMember(null)} style={styles.modalClose}>
                <FontAwesome6 name="xmark" size={16} color="#7b1c1c" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: '75%' }}>
              {[
                { icon: 'venus-mars',      label: 'Gender',         value: selectedFamilyMember?.Gender },
                { icon: 'calendar',        label: 'Date of Birth',  value: selectedFamilyMember?.Dob ? new Date(selectedFamilyMember.Dob).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : null },
                { icon: 'ring',            label: 'Marital Status', value: selectedFamilyMember?.MartialStatus },
                { icon: 'briefcase',       label: 'Profession',     value: selectedFamilyMember?.Profession },
                { icon: 'graduation-cap',  label: 'Education',      value: selectedFamilyMember?.Education },
                { icon: 'phone',           label: 'Mobile',         value: selectedFamilyMember?.MobileNo },
                { icon: 'id-card',         label: 'Aadhar',         value: selectedFamilyMember?.MaskAadhar || selectedFamilyMember?.AadharNo },
              ].filter(r => r.value).map((row, i) => (
                <View key={i} style={styles.detailRow}>
                  <View style={styles.detailIconWrap}>
                    <FontAwesome6 name={row.icon} size={13} color="#7b1c1c" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailLabel}>{row.label}</Text>
                    <Text style={styles.detailValue}>{row.value}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!selectedProf}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedProf(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              {selectedProf && (() => {
                const { icon, color } = getProfMeta(selectedProf.profession);
                return (
                  <View style={[styles.modalIconWrap, { backgroundColor: color + '22' }]}>
                    <FontAwesome6 name={icon} size={22} color={color} />
                  </View>
                );
              })()}
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.modalTitle}>{selectedProf?.profession}</Text>
                <Text style={styles.modalSubtitle}>{selectedProf?.members.length} Members</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedProf(null)} style={styles.modalClose}>
                <FontAwesome6 name="xmark" size={16} color="#7b1c1c" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: '85%' }}>
              {selectedProf?.members.map((m: any, i: number) => (
                <View
                  key={m.Id || i}
                  style={[styles.memberRow, i === (selectedProf?.members.length ?? 0) - 1 && { borderBottomWidth: 0 }]}
                >
                  {buildImgUrl(m.Image)
                    ? <Image source={{ uri: buildImgUrl(m.Image)! }} style={styles.memberAvatar} />
                    : <View style={styles.memberAvatarFallback}>
                        <Text style={styles.memberAvatarInitial}>
                          {(m.FullName || m.UserName || '?').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                  }
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.memberName}>{m.FullName || m.UserName || 'Unknown'}</Text>
                    <Text style={styles.memberMeta}>
                      {[m.City, m.State].filter(Boolean).join(', ') || '—'}
                    </Text>
                    {m.Education ? <Text style={styles.memberEdu}>{m.Education}</Text> : null}
                  </View>
                  {m.MobileNo ? (
                    <Text style={styles.memberMobile}>{m.MobileNo}</Text>
                  ) : null}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  heroBanner: {
    backgroundColor: '#7b1c1c',
    paddingBottom: 0,
    overflow: 'hidden',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroPattern: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'space-around', alignItems: 'center',
  },
  patternChar: { fontFamily: 'serif' },
  goldBand: {
    flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: 5,
    paddingVertical: 8, backgroundColor: 'rgba(0,0,0,0.18)',
    width: '100%',
  },
  bandDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#ffd700', opacity: 0.7 },

  navRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 18, paddingTop: 50, paddingBottom: 10,
  },
  navBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  notifBadge: {
    position: 'absolute', top: 4, right: 4,
    minWidth: 16, height: 16, borderRadius: 8,
    backgroundColor: '#ff4444', borderWidth: 1.5, borderColor: '#7b1c1c',
    justifyContent: 'center', alignItems: 'center',
    zIndex: 1, paddingHorizontal: 3,
  },
  notifBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  navCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  navLogo: { fontSize: 20 },
  navTitle: { color: '#ffd700', fontSize: 17, fontWeight: '800', fontFamily: 'serif', letterSpacing: 1.5, marginRight: 100 },

  greetingRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 18 },
  heroAvatar: { position: 'relative' },
  heroAvatarImg: { width: 62, height: 62, borderRadius: 31, borderWidth: 2.5, borderColor: '#ffd700' },
  heroAvatarFallback: {
    width: 62, height: 62, borderRadius: 31,
    backgroundColor: 'rgba(255,215,0,0.2)',
    borderWidth: 2.5, borderColor: '#ffd700',
    justifyContent: 'center', alignItems: 'center',
  },
  heroAvatarInitial: { fontSize: 26, fontWeight: '800', color: '#ffd700', fontFamily: 'serif' },
  heroAvatarOnline: {
    position: 'absolute', bottom: 2, right: 2,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: '#22c55e', borderWidth: 2, borderColor: '#7b1c1c',
  },
  greetingText: { fontSize: 12, color: 'rgba(255,215,0,0.75)', letterSpacing: 0.5 },
  greetingName: { fontSize: 20, fontWeight: '800', color: '#fff', fontFamily: 'serif', marginTop: 2 },
  greetingRole: { fontSize: 11, color: 'rgba(255,255,255,0.6)', letterSpacing: 1, marginTop: 2, textTransform: 'uppercase' },

  statsRow: {
    flexDirection: 'row', paddingHorizontal: 14, paddingTop: 18,
    paddingBottom: 4, gap: 8,
  },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 14,
    padding: 12, alignItems: 'center',
    borderTopWidth: 3, borderLeftWidth: 0, borderRightWidth: 0, borderBottomWidth: 0,
    shadowColor: '#7b1c1c', shadowOpacity: 0.07, shadowRadius: 6, elevation: 3,
  },
  statIconWrap: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  statValue: { fontSize: 18, fontWeight: '800', fontFamily: 'serif' },
  statLabel: { fontSize: 10, color: '#9a8060', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.3, marginTop: 2 },

  sectionCard: {
    backgroundColor: '#fff', marginHorizontal: 14, marginTop: 14,
    borderRadius: 20, padding: 18,
    shadowColor: '#7b1c1c', shadowOpacity: 0.07, shadowRadius: 10, elevation: 3,
    borderWidth: 1, borderColor: 'rgba(0, 0, 0, 0.15)',
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  sectionIconWrap: {
    width: 26, height: 26, borderRadius: 7, backgroundColor: '#7b1c1c',
    justifyContent: 'center', alignItems: 'center', marginRight: 9,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#7b1c1c', letterSpacing: 0.8, textTransform: 'uppercase', marginRight: 10 },
  sectionLine: { flex: 1, height: 1.5, backgroundColor: '#f0e0c0' },

  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap:3 },
  actionCard: {
    width: (width - 28 - 36 - 10) / 3,
    borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: 'rgba(192,160,96,0.15)',
    position: 'relative', overflow: 'hidden',
  },
  actionIconWrap: {
    width: 40, height: 40, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', marginBottom: 8,
  },
  actionLabel: { fontSize: 12, fontWeight: '700', color: '#2c1a0e' },
  actionSub: { fontSize: 10, color: '#a08060', marginTop: 2, lineHeight: 13 },
  actionArrow: {
    position: 'absolute', bottom: 10, right: 10,
    width: 22, height: 22, borderRadius: 11,
    justifyContent: 'center', alignItems: 'center',
  },

  committeeRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 11, borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  committeeIcon: {
    width: 38, height: 38, borderRadius: 11,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  committeeRole: { fontSize: 10, color: '#a78845', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  committeeName: { fontSize: 15, fontWeight: '800', color: '#2c1a0e', fontFamily: 'serif', marginTop: 1 },

  emptyBday: { alignItems: 'center', paddingVertical: 24, gap: 6 },
  emptyBdayEmoji: { fontSize: 32 },
  emptyBdayText: { fontSize: 13, color: '#c0a060', fontWeight: '500' },
  bdayRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  bdayDateBadge: {
    width: 42, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#fff0f5', borderRadius: 10, paddingVertical: 5, marginRight: 10,
    borderWidth: 1, borderColor: '#f5c0d0',
  },
  bdayDay: { fontSize: 16, fontWeight: '800', color: '#be185d', fontFamily: 'serif' },
  bdayMon: { fontSize: 8, fontWeight: '700', color: '#be185d', letterSpacing: 0.5 },
  bdayAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: '#f5c0d0' },
  bdayAvatarFallback: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(190,24,93,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  bdayAvatarInitial: { fontSize: 16, fontWeight: '800', color: '#be185d', fontFamily: 'serif' },
  bdayName: { fontSize: 13, fontWeight: '700', color: '#2c1a0e' },
  bdayTodayBadge: {
    fontSize: 10, color: '#be185d', fontWeight: '700',
    backgroundColor: '#fff0f5', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
  },
  bdayMeta: { fontSize: 11, color: '#a08060', marginTop: 2 },
  bdayCake: { fontSize: 20 },

  bdayTodayCard: {
    backgroundColor: '#fff0f7', borderRadius: 16,
    padding: 14, marginBottom: 10,
    borderWidth: 1.5, borderColor: '#f5c0d0',
    overflow: 'hidden',
  },
  bdayTodayGlow: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 4,
    backgroundColor: '#be185d', borderTopLeftRadius: 16, borderTopRightRadius: 16,
  },
  bdayHappyText: {
    fontSize: 13, fontWeight: '800', color: '#be185d',
    textAlign: 'center', marginBottom: 10, letterSpacing: 0.5,
  },
  bdayTodayInner: { flexDirection: 'row', alignItems: 'center' },
  bdayTodayName: { fontSize: 14, fontWeight: '800', color: '#2c1a0e', fontFamily: 'serif' },

  // ── Home event rows (like मेरा परिवार) ────────────────────────────────────────
  emptyEvents: { alignItems: 'center', paddingVertical: 22, gap: 6 },
  emptyEventsEmoji: { fontSize: 32 },
  emptyEventsText: { fontSize: 13, color: '#c0a060', fontWeight: '500' },

  eventRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  eventDateBadge: {
    width: 46, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#fff5e6', borderRadius: 10, paddingVertical: 6,
    borderWidth: 1, borderColor: '#e8d5b0',
  },
  eventDateDay: { fontSize: 17, fontWeight: '800', color: '#7b1c1c', fontFamily: 'serif' },
  eventDateMon: { fontSize: 8, fontWeight: '700', color: '#b5830a', letterSpacing: 0.5 },
  eventRowTitle: { fontSize: 14, fontWeight: '700', color: '#2c1a0e' },
  eventRowMeta: { fontSize: 11, color: '#a08060', marginTop: 3 },

  // kept for any legacy references
  homeEventMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  homeEventMetaText: { fontSize: 10, color: '#7b5533', fontWeight: '600', maxWidth: width * 0.3 },

  homeViewAllBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    marginTop: 4, paddingVertical: 11,
    backgroundColor: '#fff5e6', borderRadius: 10,
    borderWidth: 1.5, borderColor: '#e8d5b0',
  },
  homeViewAllText: { fontSize: 12, color: '#7b1c1c', fontWeight: '800', letterSpacing: 0.3 },

  ornamentRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 6, paddingHorizontal: 14 },
  ornamentLine: { flex: 1, height: 1, backgroundColor: '#e8d5b0' },
  ornamentDiamond: { color: '#d4aa70', fontSize: 14, marginHorizontal: 10 },

  // Profession breakdown
  profGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  profCard: {
    width: (width - 28 - 36 - 8) / 3,
    backgroundColor: '#fdf6e3', borderRadius: 14,
    padding: 12, borderLeftWidth: 3,
    borderTopWidth: 0, borderRightWidth: 0, borderBottomWidth: 0,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  profIconWrap: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  profCount: { fontSize: 20, fontWeight: '800', fontFamily: 'serif' },
  profLabel: { fontSize: 10, color: '#6b4c1e', fontWeight: '600', marginTop: 2, lineHeight: 13 },

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 18, paddingBottom: 36, paddingTop: 12,
    maxHeight: '80%',
    borderTopWidth: 2, borderColor: '#d4aa70',
  },
  modalHandle: { width: 40, height: 4, backgroundColor: '#e8d5b0', borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  modalIconWrap: { width: 50, height: 50, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#2c1a0e', fontFamily: 'serif' },
  modalSubtitle: { fontSize: 12, color: '#a78845', marginTop: 2 },
  modalClose: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: '#fff0f0', justifyContent: 'center', alignItems: 'center',
  },

  // Family horizontal cards
  familyScroll: { paddingHorizontal: 4, paddingVertical: 8, gap: 12 },
  familyCard: {
    width: 100, alignItems: 'center',
    backgroundColor: '#fffdf7',
    borderRadius: 16,
    paddingVertical: 14, paddingHorizontal: 8,
    shadowColor: '#7b1c1c', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 6, elevation: 3,
    borderWidth: 1, borderColor: '#f0e0c0',
  },
  familyAvatarRing: {
    width: 62, height: 62, borderRadius: 31,
    borderWidth: 2.5, justifyContent: 'center', alignItems: 'center',
    marginBottom: 8,
  },
  familyAvatarImg: { width: 54, height: 54, borderRadius: 27 },
  familyAvatarFb: {
    width: 54, height: 54, borderRadius: 27,
    justifyContent: 'center', alignItems: 'center',
  },
  familyAvatarInitial: { fontSize: 22, fontWeight: '800', fontFamily: 'serif' },
  familyCardRelBadge: {
    borderRadius: 20, borderWidth: 1,
    paddingHorizontal: 8, paddingVertical: 2,
    marginBottom: 6,
  },
  familyCardRelText: { fontSize: 10, fontWeight: '700' },
  familyName: {
    fontSize: 12, fontWeight: '700', color: '#2c1a0e',
    textAlign: 'center', lineHeight: 16,
  },
  familyProf: { fontSize: 10, color: '#a08060', marginTop: 2, textAlign: 'center' },

  // Member rows inside modal
  memberRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  memberAvatar: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: '#d4aa70' },
  memberAvatarFallback: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: 'rgba(123,28,28,0.12)',
    justifyContent: 'center', alignItems: 'center',
  },
  memberAvatarInitial: { fontSize: 18, fontWeight: '800', color: '#7b1c1c', fontFamily: 'serif' },
  memberName: { fontSize: 14, fontWeight: '700', color: '#2c1a0e' },
  memberMeta: { fontSize: 11, color: '#a08060', marginTop: 2 },
  memberEdu: { fontSize: 10, color: '#9333ea', marginTop: 2, fontWeight: '600' },
  memberMobile: { fontSize: 11, color: '#1d4ed8', fontWeight: '600' },

  familyTreeHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 10, borderBottomWidth: 1, borderColor: '#f0e0c0', marginBottom: 4,
  },
  familyTreeTitle: { fontSize: 13, fontWeight: '700', color: '#7b1c1c', textTransform: 'uppercase', letterSpacing: 0.8 },
  familyRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  familyRelBadge: {
    minWidth: 72, backgroundColor: '#7b1c1c14', borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4, alignItems: 'center',
    borderWidth: 1, borderColor: '#e8d5b0',
  },
  familyRelText: { fontSize: 10, color: '#7b1c1c', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },

  detailAvatar: { width: 58, height: 58, borderRadius: 29, borderWidth: 2, borderColor: '#d4aa70' },
  detailAvatarFallback: {
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: 'rgba(123,28,28,0.12)', justifyContent: 'center', alignItems: 'center',
  },
  detailAvatarInitial: { fontSize: 22, fontWeight: '800', color: '#7b1c1c', fontFamily: 'serif' },
  detailRelBadge: {
    alignSelf: 'flex-start', marginTop: 4,
    backgroundColor: '#7b1c1c18', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 3,
    borderWidth: 1, borderColor: '#e8d5b0',
  },
  detailRelText: { fontSize: 11, color: '#7b1c1c', fontWeight: '700' },
  detailRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, borderBottomWidth: 1, borderColor: '#f5ead0',
  },
  detailIconWrap: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: '#7b1c1c14', justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  detailLabel: { fontSize: 10, color: '#a78845', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  detailValue: { fontSize: 14, color: '#2c1a0e', fontWeight: '600', marginTop: 2 },
});
