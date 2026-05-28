import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';

const { width } = Dimensions.get('window');

const LOGO_SIZE = 140;
const PETAL_COUNT = 8;
const PETAL_W = 28;
const PETAL_H = 56;
const PETAL_DIST = 36;

function getPetalStyle(index: number) {
  const angle = (index * 360) / PETAL_COUNT;
  const rad = (angle * Math.PI) / 180;
  const cx = LOGO_SIZE / 2 + PETAL_DIST * Math.sin(rad) - PETAL_W / 2;
  const cy = LOGO_SIZE / 2 - PETAL_DIST * Math.cos(rad) - PETAL_H / 2;
  return {
    position: 'absolute' as const,
    width: PETAL_W,
    height: PETAL_H,
    borderRadius: PETAL_W / 2,
    backgroundColor: 'rgba(255,215,0,0.7)',
    top: cy,
    left: cx,
    transform: [{ rotate: `${angle}deg` }],
  };
}

interface Props {
  onFinish: () => void;
}

export default function AnimatedSplash({ onFinish }: Props) {
  const logoScale    = useRef(new Animated.Value(0.25)).current;
  const logoOpacity  = useRef(new Animated.Value(0)).current;
  const ring1Scale   = useRef(new Animated.Value(0)).current;
  const ring2Scale   = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleY       = useRef(new Animated.Value(24)).current;
  const tagOpacity   = useRef(new Animated.Value(0)).current;
  const dotsOpacity  = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, tension: 55, friction: 7, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(ring1Scale,  { toValue: 1, duration: 700, delay: 150, useNativeDriver: true }),
        Animated.timing(ring2Scale,  { toValue: 1, duration: 850, delay: 300, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(titleOpacity, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(titleY,       { toValue: 0,  duration: 450, useNativeDriver: true }),
      ]),
      Animated.timing(tagOpacity,   { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.timing(dotsOpacity,  { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.delay(600),
      Animated.timing(screenOpacity, { toValue: 0, duration: 450, useNativeDriver: true }),
    ]).start(() => onFinish());
  }, []);

  return (
    <Animated.View style={[styles.root, { opacity: screenOpacity }]} pointerEvents="none">
      <LinearGradient
        colors={['#4a0a0a', '#7b1c1c', '#a02020']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={styles.gradient}
      >
        {/* Subtle OM watermark pattern */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {([
            { top: '5%',  left: '3%',  size: 48, op: 0.045 },
            { top: '12%', left: '72%', size: 64, op: 0.05  },
            { top: '28%', left: '85%', size: 40, op: 0.04  },
            { top: '55%', left: '5%',  size: 72, op: 0.045 },
            { top: '70%', left: '78%', size: 56, op: 0.04  },
            { top: '82%', left: '20%', size: 44, op: 0.05  },
          ] as const).map((p, i) => (
            <Text
              key={i}
              style={{
                position: 'absolute',
                top: p.top,
                left: p.left,
                fontSize: p.size,
                color: '#ffd700',
                opacity: p.op,
                fontFamily: 'serif',
              }}
            >
              ॐ
            </Text>
          ))}
        </View>

        {/* Center content */}
        <View style={styles.center}>
          {/* Expanding rings */}
          <Animated.View style={[styles.ring2, { transform: [{ scale: ring2Scale }], opacity: ring2Scale }]} />
          <Animated.View style={[styles.ring1, { transform: [{ scale: ring1Scale }], opacity: ring1Scale }]} />

          {/* Lotus logo */}
          <Animated.View style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}>
            <View style={styles.logoCircle}>
              {Array.from({ length: PETAL_COUNT }, (_, i) => (
                <View key={i} style={getPetalStyle(i)} />
              ))}
              {/* Center ring */}
              <View style={styles.centerRing}>
                <View style={styles.centerDot} />
              </View>
            </View>
          </Animated.View>

          {/* App title */}
          <Animated.View style={{ opacity: titleOpacity, transform: [{ translateY: titleY }], alignItems: 'center', marginTop: 28 }}>
            <Text style={styles.titleHindi}>सामाजिक</Text>
            <View style={styles.titleDivider} />
            <Text style={styles.titleEng}>SAMAJ  APP</Text>
          </Animated.View>

          {/* Tagline */}
          <Animated.Text style={[styles.tagline, { opacity: tagOpacity }]}>
            समाज का डिजिटल सेतु
          </Animated.Text>

          {/* Dot loader */}
          <Animated.View style={[styles.dotsRow, { opacity: dotsOpacity }]}>
            {[0, 1, 2].map(i => <View key={i} style={styles.dot} />)}
          </Animated.View>
        </View>

        {/* Bottom brand strip */}
        <Animated.View style={[styles.bottomStrip, { opacity: dotsOpacity }]}>
          <View style={styles.stripLine} />
          <Text style={styles.stripText}>✦  Powered by AON Group  ✦</Text>
          <View style={styles.stripLine} />
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}

const RING1 = LOGO_SIZE + 44;
const RING2 = LOGO_SIZE + 86;

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  gradient: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 36,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ring1: {
    position: 'absolute',
    width: RING1,
    height: RING1,
    borderRadius: RING1 / 2,
    borderWidth: 1.5,
    borderColor: 'rgba(255,215,0,0.35)',
  },
  ring2: {
    position: 'absolute',
    width: RING2,
    height: RING2,
    borderRadius: RING2 / 2,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.18)',
  },
  logoCircle: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    borderWidth: 2.5,
    borderColor: '#ffd700',
    backgroundColor: 'rgba(255,215,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerRing: {
    width: LOGO_SIZE * 0.46,
    height: LOGO_SIZE * 0.46,
    borderRadius: LOGO_SIZE * 0.23,
    backgroundColor: '#ffd700',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
    elevation: 2,
  },
  centerDot: {
    width: LOGO_SIZE * 0.2,
    height: LOGO_SIZE * 0.2,
    borderRadius: LOGO_SIZE * 0.1,
    backgroundColor: '#7b1c1c',
  },
  titleHindi: {
    fontSize: 42,
    fontWeight: '800',
    color: '#ffd700',
    fontFamily: 'serif',
    letterSpacing: 4,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  titleDivider: {
    width: width * 0.22,
    height: 1.5,
    backgroundColor: 'rgba(255,215,0,0.45)',
    marginVertical: 7,
    borderRadius: 1,
  },
  titleEng: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(255,215,0,0.75)',
    letterSpacing: 6,
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.55)',
    marginTop: 14,
    letterSpacing: 2,
    fontFamily: 'serif',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 36,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: 'rgba(255,215,0,0.55)',
  },
  bottomStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 32,
  },
  stripLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,215,0,0.25)',
  },
  stripText: {
    fontSize: 10,
    color: 'rgba(255,215,0,0.45)',
    letterSpacing: 1.5,
  },
});
