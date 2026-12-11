import { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, Image, ScrollView, Pressable, TextInput, Modal, AppState, StyleSheet, Animated, Easing, Dimensions, Share,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Defs, LinearGradient as SvgGrad, RadialGradient, Stop, Rect, Circle, Line } from 'react-native-svg';
import { useFonts, Orbitron_700Bold, Orbitron_900Black } from '@expo-google-fonts/orbitron';
import { Rajdhani_600SemiBold, Rajdhani_700Bold } from '@expo-google-fonts/rajdhani';
import { Pedometer } from 'expo-sensors';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { File, Paths } from 'expo-file-system';
import {
  GOAL_DAYS, STATS, keyOf, addDays, diffDays, levelInfo, rankOf, freshState, isValid, migrate, settle,
  toggleQuest, togglePenalty, addQuest, removeQuest, setHard, finishFocus, focusReward, restart,
  shownStreak, dayDone, MISS_PENALTY, PENALTY_QUEST_COST, FORMS, formIndex,
  completeQuest, recordSteps, reportScreen, addProof, completeEmergency, emergencyStatus, emergencyMinute,
  emergencyTask, workoutPlan, stepGoal, focusGoal, screenLimit, questDesc, SECONDS_PER_REP, REST_SECONDS,
  EMERGENCY_XP, EMERGENCY_MISS, EMERGENCY_WINDOW_MIN, SCREEN_REPORT_HOUR, CUSTOM_MAX_XP,
  settleBosses, weekOf, bossIndex, weekDamage, BOSS_HP, BOSS_WIN_XP, BOSS_LOSE_XP, unlockedEpisodes, setName,
  setTeam, ensureUid, claimGuildReward,
} from './logic';
import { EPISODES, CAST, heroLine, BOSSES } from './story';
import {
  isConfigured, client as guildClient, memberSnapshot, guildView, guildBossIndex, createGuild, joinGuild,
  makeUid, normCode, CODE_LEN, GUILD_WIN_XP,
} from './guild';

const KEY = 'ascend.v1';
const C = {
  bg: '#02040d', fg: '#dff4ff', dim: '#7f93c4', glow: '#38c8ff', glow2: '#8a6bff',
  gold: '#ffd166', bad: '#ff3b5c', good: '#3dffb0', deep: 'rgba(4,10,30,0.85)', line: 'rgba(56,200,255,0.35)',
};
const ORB = 'Orbitron_900Black', ORB7 = 'Orbitron_700Bold', RAJ = 'Rajdhani_700Bold', RAJ6 = 'Rajdhani_600SemiBold';
const CHAR_IMG = {
  E: require('./assets/chars/E.jpg'), D: require('./assets/chars/D.jpg'), C: require('./assets/chars/C.jpg'),
  B: require('./assets/chars/B.jpg'), A: require('./assets/chars/A.jpg'), S: require('./assets/chars/S.jpg'), SS: require('./assets/chars/SS.jpg'),
};
const BOSS_IMG = {
  b1: require('./assets/bosses/b1.jpg'), b2: require('./assets/bosses/b2.jpg'), b3: require('./assets/bosses/b3.jpg'),
  b4: require('./assets/bosses/b4.jpg'), b5: require('./assets/bosses/b5.jpg'), b6: require('./assets/bosses/b6.jpg'),
  b7: require('./assets/bosses/b7.jpg'), b8: require('./assets/bosses/b8.jpg'), b9: require('./assets/bosses/b9.jpg'),
  b10: require('./assets/bosses/b10.jpg'),
};
const STAT_EN = { str: 'STR', int: 'INT', wil: 'WIL', vit: 'VIT' };
const { width: SW, height: SH } = Dimensions.get('window');
const HERO_W = SW - 32, HERO_H = Math.round((SW - 32) * 1.25);
const today = () => keyOf(new Date());
const nowMinute = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const pad = (n) => (n < 10 ? '0' : '') + n;
const fmt = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
const tap = (kind = 'light') => {
  try {
    if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else if (kind === 'heavy') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch (e) {}
};
const glowText = (color = C.glow, r = 10) => ({ textShadowColor: color, textShadowRadius: r, textShadowOffset: { width: 0, height: 0 } });

/* ───────────── background: gradient, grid, drifting particles ───────────── */
function Backdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#071338', '#030820', '#02040d']} style={StyleSheet.absoluteFill} />
      <Svg width={SW} height={SH} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="halo" cx="50%" cy="8%" r="70%">
            <Stop offset="0" stopColor="#38c8ff" stopOpacity="0.28" />
            <Stop offset="1" stopColor="#38c8ff" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={SW} height={SH} fill="url(#halo)" />
        {Array.from({ length: Math.ceil(SW / 32) }).map((_, i) => (
          <Line key={'v' + i} x1={i * 32} y1="0" x2={i * 32} y2={SH} stroke="#38c8ff" strokeOpacity="0.05" strokeWidth="1" />
        ))}
        {Array.from({ length: Math.ceil(SH / 32) }).map((_, i) => (
          <Line key={'h' + i} x1="0" y1={i * 32} x2={SW} y2={i * 32} stroke="#38c8ff" strokeOpacity="0.05" strokeWidth="1" />
        ))}
      </Svg>
      {Array.from({ length: 22 }).map((_, i) => <Particle key={i} seed={i} />)}
    </View>
  );
}
function Particle({ seed }) {
  const v = useRef(new Animated.Value(0)).current;
  const cfg = useRef({
    x: Math.random() * SW, size: 2 + Math.random() * 3, dur: 9000 + Math.random() * 9000,
    color: seed % 4 === 0 ? C.glow2 : C.glow, start: Math.random(),
  }).current;
  useEffect(() => {
    v.setValue(cfg.start);
    const run = (from) => Animated.timing(v, { toValue: 1, duration: cfg.dur * (1 - from), easing: Easing.linear, useNativeDriver: true })
      .start(({ finished }) => { if (finished) { v.setValue(0); run(0); } });
    run(cfg.start);
    return () => v.stopAnimation();
  }, []);
  const ty = v.interpolate({ inputRange: [0, 1], outputRange: [SH + 20, -20] });
  const op = v.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 0.8, 0.8, 0] });
  return <Animated.View style={{ position: 'absolute', left: cfg.x, width: cfg.size, height: cfg.size, borderRadius: cfg.size,
    backgroundColor: cfg.color, opacity: op, transform: [{ translateY: ty }], shadowColor: cfg.color, shadowOpacity: 1, shadowRadius: 6 }} />;
}

/* ───────────── holographic system window ───────────── */
function Frame({ w, h, color = C.glow, cut = 14 }) {
  if (!w || !h) return null;
  const p = `M${cut},0.75 H${w - cut} L${w - 0.75},${cut} V${h - cut} L${w - cut},${h - 0.75} H${cut} L0.75,${h - cut} V${cut} Z`;
  const L = 22;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <SvgGrad id="fill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.16" />
          <Stop offset="0.25" stopColor="#0a1a44" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#030716" stopOpacity="0.78" />
        </SvgGrad>
      </Defs>
      <Path d={p} fill="url(#fill)" />
      <Path d={p} fill="none" stroke={color} strokeOpacity="0.18" strokeWidth="7" />
      <Path d={p} fill="none" stroke={color} strokeOpacity="0.85" strokeWidth="1.3" />
      {/* bright corner brackets */}
      <Path d={`M0.75,${cut + L} V${cut} L${cut},0.75 H${cut + L}`} fill="none" stroke={color} strokeWidth="3" />
      <Path d={`M${w - cut - L},${h - 0.75} H${w - cut} L${w - 0.75},${h - cut} V${h - cut - L}`} fill="none" stroke={color} strokeWidth="3" />
      {Array.from({ length: Math.floor(h / 4) }).map((_, i) => (
        <Line key={i} x1="2" y1={i * 4} x2={w - 2} y2={i * 4} stroke={color} strokeOpacity="0.035" strokeWidth="1" />
      ))}
    </Svg>
  );
}

function Win({ title, tag, color = C.glow, delay = 0, right, children, style }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, { toValue: 1, duration: 520, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, []);
  const scaleY = a.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0.015, 0.015, 1] });
  const scaleX = a.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0.2, 1, 1] });
  return (
    <Animated.View style={[{ opacity: a, transform: [{ scaleX }, { scaleY }] }, style]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <Frame w={size.w} h={size.h} color={color} />
      <View style={{ padding: 18 }}>
        {title ? (
          <View style={{ marginBottom: 12 }}>
            <View style={st.winHead}>
              <View style={[st.alertBox, { borderColor: color, shadowColor: color }]}><Text style={[st.alertMark, { color }, glowText(color, 8)]}>!</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={[st.winTitle, glowText(color, 12)]}>{title}</Text>
                {tag ? <Text style={[st.winTag, { color }]}>{tag}</Text> : null}
              </View>
              {right}
            </View>
            <LinearGradient colors={['transparent', color, 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.rule} />
          </View>
        ) : null}
        {children}
      </View>
    </Animated.View>
  );
}

/* ───────────── small pieces ───────────── */
function Bar({ pct, colors = ['#1d6bff', C.glow], h = 10 }) {
  const w = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(w, { toValue: Math.max(0, Math.min(1, pct)), duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [pct]);
  return (
    <View style={[st.bar, { height: h }]}>
      <Animated.View style={{ height: '100%', width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), shadowColor: colors[1], shadowOpacity: 1, shadowRadius: 8 }}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
      </Animated.View>
      {Array.from({ length: 9 }).map((_, i) => <View key={i} style={[st.tick, { left: `${(i + 1) * 10}%` }]} />)}
    </View>
  );
}

function Diamond({ on, bad }) {
  const s = useRef(new Animated.Value(1)).current;
  const prev = useRef(on);
  useEffect(() => {
    if (on && !prev.current) Animated.sequence([
      Animated.timing(s, { toValue: 1.45, duration: 120, useNativeDriver: true }),
      Animated.spring(s, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    prev.current = on;
  }, [on]);
  const col = bad ? C.bad : on ? C.good : C.dim;
  return (
    <Animated.View style={[st.diamond, { borderColor: col, backgroundColor: on ? col : 'transparent', shadowColor: col, shadowOpacity: on ? 1 : 0, transform: [{ scale: s }, { rotate: '45deg' }] }]}>
      {on ? <Text style={st.diamondMark}>✓</Text> : null}
    </Animated.View>
  );
}

function Btn({ label, onPress, ghost, small, danger, color = C.glow }) {
  const c = danger ? C.bad : color;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.btn, small && st.btnSmall, { borderColor: c, shadowColor: c, transform: [{ skewX: '-12deg' }] },
      !ghost && { backgroundColor: c }, pressed && { opacity: 0.7 }]}>
      <Text style={[st.btnText, { color: ghost ? c : '#02101c', transform: [{ skewX: '12deg' }] }, small && { fontSize: 14 }, ghost && glowText(c, 6)]}>{label}</Text>
    </Pressable>
  );
}

function Typer({ text, style }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0); let i = 0;
    const iv = setInterval(() => { i++; setN(i); if (i >= text.length) clearInterval(iv); }, 28);
    return () => clearInterval(iv);
  }, [text]);
  return <Text style={style}>{text.slice(0, n)}<Text style={{ color: C.glow }}>{n < text.length ? '▍' : ''}</Text></Text>;
}

/* ───────────── popup (system message / level up / penalty) ───────────── */
function SysPopup({ popup, onClose }) {
  const flash = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const color = popup?.kind === 'level' ? C.gold : popup?.kind === 'penalty' ? C.bad : C.glow;
  useEffect(() => {
    if (!popup) return;
    flash.setValue(popup.kind === 'level' ? 1 : popup.kind === 'penalty' ? 0.6 : 0.25);
    Animated.timing(flash, { toValue: 0, duration: 600, useNativeDriver: true }).start();
    ring.setValue(0);
    const loop = Animated.loop(Animated.timing(ring, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    const pl = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
    ]));
    loop.start(); pl.start();
    return () => { loop.stop(); pl.stop(); };
  }, [popup]);
  if (!popup) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <View style={st.dimBg}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: flash }]} />
        {popup.kind !== 'info' && [0, 0.5].map((off) => (
          <Animated.View key={off} pointerEvents="none" style={[st.ring, { borderColor: color,
            opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
            transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.3 + off * 0.3, 2.4 + off] }) }] }]} />
        ))}
        <Win title={popup.title} tag={popup.tag} color={color} style={{ width: '100%', maxWidth: 360 }}>
          <Animated.Text style={[st.big, { color, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }, glowText(color, 22)]}>{popup.big}</Animated.Text>
          {popup.bossImage ? (
            <View style={[st.popImgWrap, { borderColor: color, shadowColor: color }]}>
              <Image source={BOSS_IMG[popup.bossImage]} style={st.popImg} resizeMode="cover" />
            </View>
          ) : null}
          {popup.image ? (
            <View style={[st.popImgWrap, { borderColor: color, shadowColor: color }]}>
              <Image source={CHAR_IMG[popup.image]} style={st.popImg} resizeMode="cover" />
              <LinearGradient colors={['transparent', 'rgba(2,4,13,0.9)']} style={st.heroFade} />
              <Text style={[st.evolveTag, glowText(color, 14), { color }]}>【进化】{FORMS.find((f) => f.key === popup.image)?.name}</Text>
            </View>
          ) : null}
          <Typer text={popup.text} style={st.popText} />
          <View style={{ marginTop: 18, alignItems: 'center' }}><Btn label="确认" color={color} onPress={onClose} /></View>
        </Win>
      </View>
    </Modal>
  );
}

/* ───────────── focus overlay with ring ───────────── */
function FocusScreen({ focus, left, onGiveUp }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1400, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1400, useNativeDriver: true }),
    ]));
    l.start(); return () => l.stop();
  }, []);
  const R = 120, CIRC = 2 * Math.PI * R;
  const pct = focus ? left / (focus.min * 60) : 1;
  return (
    <View style={st.focusWrap}>
      <Backdrop />
      <Text style={[st.winTag, { color: C.glow, fontSize: 14 }]}>LOCK IN · 专注中</Text>
      <Animated.View style={{ marginVertical: 28, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }}>
        <Svg width={2 * R + 30} height={2 * R + 30}>
          <Circle cx={R + 15} cy={R + 15} r={R} stroke={C.glow} strokeOpacity="0.15" strokeWidth="10" fill="none" />
          <Circle cx={R + 15} cy={R + 15} r={R} stroke={C.glow} strokeWidth="4" fill="none" strokeLinecap="round"
            strokeDasharray={`${CIRC}`} strokeDashoffset={CIRC * (1 - pct)} transform={`rotate(-90 ${R + 15} ${R + 15})`} />
          <Circle cx={R + 15} cy={R + 15} r={R - 18} stroke={C.glow2} strokeOpacity="0.4" strokeWidth="1" strokeDasharray="4 8" fill="none" />
        </Svg>
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Text style={[st.focusTime, glowText(C.glow, 18)]}>{fmt(left)}</Text>
          <Text style={st.small}>+{focus ? focusReward(focus.min) : 0} XP · 意志 +1</Text>
        </View>
      </Animated.View>
      <Text style={[st.popText, { textAlign: 'center' }]}>别离开这个 App。离开就算失败。</Text>
      <View style={{ marginTop: 26 }}><Btn ghost danger label="放弃" onPress={onGiveUp} /></View>
    </View>
  );
}

/* ───────────── app ───────────── */
export default function App() {
  const [loaded] = useFonts({ Orbitron_700Bold, Orbitron_900Black, Rajdhani_600SemiBold, Rajdhani_700Bold });
  const [timeout, setTo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setTo(true), 4000); return () => clearTimeout(t); }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Backdrop />
        {loaded || timeout ? <Main /> : null}
      </View>
    </SafeAreaProvider>
  );
}

function Hero({ level, line }) {
  const fi = formIndex(level), f = FORMS[fi], next = FORMS[fi + 1];
  const breathe = useRef(new Animated.Value(0)).current;
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    enter.setValue(0);
    Animated.timing(enter, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [f.key]);
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([
      Animated.timing(breathe, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(breathe, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    l.start(); return () => l.stop();
  }, []);
  const auraColor = fi >= 5 ? C.glow2 : C.glow;
  return (
    <View style={st.hero}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: enter, transform: [
        { scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [1.02, 1.06] }) },
        { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
        <Image source={CHAR_IMG[f.key]} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: breathe.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.22] }) }]}>
        <LinearGradient colors={['transparent', auraColor]} start={{ x: 0.5, y: 0.3 }} end={{ x: 0.5, y: 1 }} style={{ flex: 1 }} />
      </Animated.View>
      <LinearGradient colors={['rgba(2,4,13,0.55)', 'transparent', 'transparent', 'rgba(2,4,13,0.97)']} locations={[0, 0.25, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <Frame w={HERO_W} h={HERO_H} color={auraColor} cut={18} />
      <View style={st.heroTop}>
        <Text style={[st.heroRank, glowText(auraColor, 18)]}>{f.key}</Text>
        <Text style={st.heroRankSub}>RANK</Text>
      </View>
      <View style={st.heroBottom}>
        <Text style={[st.winTag, { color: auraColor }]}>CURRENT FORM · 当前形态</Text>
        <Text style={[st.heroName, glowText(auraColor, 14)]}>{f.name}</Text>
        <Text style={st.small}>{next ? `LV ${next.min} 进化为「${next.key} · ${next.name}」　还差 ${next.min - level} 级` : '已达到最终形态'}</Text>
      </View>
      {line ? (
        <View style={st.bubble}>
          <Typer text={`「${line}」`} style={st.bubbleText} />
        </View>
      ) : null}
    </View>
  );
}

/* ───────────── guided workout (daily / emergency / penalty) ───────────── */
function WorkoutScreen({ session, onDone }) {
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState('set'); // set | rest
  const [since, setSince] = useState(Date.now());
  const [, setTick] = useState(0);
  useEffect(() => { const iv = setInterval(() => setTick((x) => x + 1), 200); return () => clearInterval(iv); }, []);
  const ex = session.plan[idx];
  const minSec = ex.key === 'plank' ? ex.reps : Math.ceil(ex.reps * SECONDS_PER_REP);
  const elapsed = (Date.now() - since) / 1000;
  const unlockIn = Math.max(0, Math.ceil(minSec - elapsed));
  const restLeft = Math.max(0, Math.ceil(REST_SECONDS - elapsed));
  useEffect(() => {
    if (phase === 'rest' && restLeft <= 0) { tap('heavy'); setIdx((i) => i + 1); setPhase('set'); setSince(Date.now()); }
  });
  const finishSet = () => {
    if (unlockIn > 0) return;
    tap('success');
    if (idx + 1 >= session.plan.length) { onDone(true); return; }
    setPhase('rest'); setSince(Date.now());
  };
  const color = session.kind === 'emergency' || session.kind === 'penalty' ? C.bad : C.glow;
  return (
    <View style={st.focusWrap}>
      <Backdrop />
      <Text style={[st.winTag, { color, fontSize: 14 }]}>{session.title}</Text>
      <Text style={[st.small, { marginTop: 6 }]}>第 {idx + 1} / {session.plan.length} 项 · 离开 App 就算失败</Text>
      {phase === 'set' ? (
        <View style={{ alignItems: 'center', marginVertical: 30 }}>
          <Text style={[st.heroName, { fontSize: 34 }, glowText(color, 16)]}>{ex.name}</Text>
          <Text style={[st.focusTime, { fontSize: 96 }, glowText(color, 22)]}>{ex.reps}</Text>
          <Text style={st.small}>{ex.key === 'plank' ? '秒' : '下'}</Text>
          <View style={{ marginTop: 30 }}>
            <Btn color={color} ghost={unlockIn > 0} label={unlockIn > 0 ? `进行中… ${unlockIn}s` : '完成这一组'} onPress={finishSet} />
          </View>
          <Text style={[st.small, { marginTop: 12 }]}>按钮会在 {minSec} 秒后解锁，认真做完再按</Text>
        </View>
      ) : (
        <View style={{ alignItems: 'center', marginVertical: 30 }}>
          <Text style={[st.winTag, { color: C.good }]}>REST · 休息</Text>
          <Text style={[st.focusTime, { fontSize: 80 }, glowText(C.good, 18)]}>{restLeft}</Text>
          <Text style={st.small}>下一项：{session.plan[idx + 1]?.name} {session.plan[idx + 1]?.reps}</Text>
        </View>
      )}
      <Btn ghost danger small label="放弃" onPress={() => onDone(false)} />
    </View>
  );
}

/* ───────────── short-video report ───────────── */
function ScreenReport({ limit, onSubmit, onClose }) {
  const [min, setMin] = useState('');
  const [shot, setShot] = useState(null);
  const pick = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.4 });
      if (!r.canceled && r.assets?.[0]) setShot(r.assets[0].uri);
    } catch (e) {}
  };
  const n = parseInt(min, 10);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.dimBg}>
        <Win title="【短视频封印】" tag="SCREEN TIME REPORT" color={C.glow2} style={{ width: '100%', maxWidth: 360 }}>
          <Text style={st.popText}>打开 iPhone「设置 → 屏幕使用时间 → 查看所有 App 与网站活动」，看今天 TikTok / 抖音 / IG / 小红书 一共用了几分钟。</Text>
          <Text style={[st.small, { textAlign: 'center', marginTop: 6 }]}>今天上限：<Text style={{ color: C.gold, fontFamily: ORB7 }}>{limit}</Text> 分钟。只能回报一次，超过就失败。</Text>
          <TextInput value={min} onChangeText={(v) => setMin(v.replace(/[^0-9]/g, '').slice(0, 4))} keyboardType="number-pad"
            placeholder="总共几分钟" placeholderTextColor={C.dim} style={[st.input, { marginTop: 14, textAlign: 'center', fontSize: 22 }]} />
          <View style={[st.rowC, { marginTop: 12 }]}>
            <Btn small ghost color={C.glow2} label={shot ? '✓ 已附截图' : '附上截图（证据）'} onPress={pick} />
          </View>
          <View style={[st.rowC, { marginTop: 14 }]}>
            <Btn ghost small color={C.dim} label="取消" onPress={onClose} />
            <Btn color={C.glow2} label="提交回报" onPress={() => { if (!Number.isNaN(n)) onSubmit(n, shot); }} />
          </View>
        </Win>
      </View>
    </Modal>
  );
}

/* ───────────── side effects: steps, camera, notifications ───────────── */
async function readStepsToday() {
  try {
    if (!(await Pedometer.isAvailableAsync())) return { ok: false, why: '这部手机读不到步数' };
    const p = await Pedometer.requestPermissionsAsync();
    if (!p.granted) return { ok: false, why: '请允许「动作与健身」权限：设置 → Expo Go → 动作与健身' };
    const now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const r = await Pedometer.getStepCountAsync(start, now);
    return { ok: true, steps: r.steps };
  } catch (e) { return { ok: false, why: '读取步数失败' }; }
}
async function takeProofPhoto(dayKey) {
  const p = await ImagePicker.requestCameraPermissionsAsync();
  if (!p.granted) return { ok: false, why: '请允许相机权限：设置 → Expo Go → 相机' };
  const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.5 });
  if (r.canceled || !r.assets?.[0]) return { ok: false };
  let uri = r.assets[0].uri;
  try { const dest = new File(Paths.document, `proof-${dayKey}-${Date.now()}.jpg`); await new File(uri).copy(dest); uri = dest.uri; } catch (e) {}
  return { ok: true, uri };
}
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
} catch (e) {}
async function scheduleReminders(state) {
  try {
    const perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    const now = new Date();
    for (let i = 0; i < 3; i++) {
      const day = addDays(keyOf(now), i), m = emergencyMinute(day, state.seed);
      const [y, mo, d] = day.split('-').map(Number);
      const at = new Date(y, mo - 1, d, Math.floor(m / 60), m % 60);
      if (at > now) await Notifications.scheduleNotificationAsync({
        content: { title: '【紧急任务】系统突击检查', body: `限时 ${EMERGENCY_WINDOW_MIN} 分钟！立刻打开 Ascend 完成，否则受到惩罚。` },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
      });
    }
    await Notifications.scheduleNotificationAsync({
      content: { title: '【短视频封印】', body: '回报今天短视频用了几分钟。' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 21, minute: 30 },
    });
  } catch (e) {}
}

/* ───────────── story reader (visual novel) ───────────── */
function StoryReader({ ep, index, name, form, onClose }) {
  const [i, setI] = useState(0);
  const line = ep.lines[i], who = CAST[line[0]];
  const fill = (x) => x.split('{name}').join(name);
  const next = () => { tap(); if (i + 1 >= ep.lines.length) onClose(); else setI(i + 1); };
  const showHero = line[0] === 'me' || line[0] === 'sys';
  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: C.bg }} onPress={next}>
        <Backdrop />
        <Image source={line[0] === 'shadow' ? BOSS_IMG.b10 : CHAR_IMG[form]} style={[StyleSheet.absoluteFill, { opacity: showHero || line[0] === 'shadow' ? 0.55 : 0.18 }]} resizeMode="cover" />
        <LinearGradient colors={['rgba(2,4,13,0.7)', 'transparent', 'rgba(2,4,13,0.98)']} locations={[0, 0.35, 0.75]} style={StyleSheet.absoluteFill} />
        <SafeAreaView style={{ flex: 1, justifyContent: 'space-between', padding: 18 }}>
          <View style={st.between}>
            <View>
              <Text style={[st.winTag, { color: C.glow2 }]}>CHAPTER {ep.ch} · EPISODE {index + 1}</Text>
              <Text style={[st.heroName, { fontSize: 24 }, glowText(C.glow2, 12)]}>{ep.title}</Text>
            </View>
            <Btn small ghost color={C.dim} label="跳过" onPress={onClose} />
          </View>
          <View style={[st.dialog, line[0] === 'sys' && { borderColor: C.glow, backgroundColor: 'rgba(8,30,60,0.92)' }]}>
            {who.name ? <Text style={[st.dialogName, { color: who.color }, glowText(who.color, 8)]}>{fill(who.name)}</Text> : null}
            <Typer key={i} text={fill(line[1])} style={[st.dialogText, line[0] === 'nar' && { color: C.dim, fontStyle: 'italic' }, line[0] === 'sys' && { color: C.glow }]} />
            <Text style={st.dialogHint}>{i + 1}/{ep.lines.length} · 点画面继续 ▸</Text>
          </View>
        </SafeAreaView>
      </Pressable>
    </Modal>
  );
}
function EpisodeList({ unlocked, onPick, onClose }) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.dimBg}>
        <Win title="【剧情目录】" tag="SEASON 1" color={C.glow2} style={{ width: '100%', maxWidth: 380, maxHeight: '85%' }}>
          <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: 6 }}>
            {EPISODES.map((e, i) => (
              <Pressable key={i} disabled={i >= unlocked} onPress={() => onPick(i)} style={[st.epRow, i >= unlocked && { opacity: 0.35 }]}>
                <Text style={st.epNum}>{pad(i + 1)}</Text>
                <Text style={[st.qn, { flex: 1, fontSize: 14 }]}>{i < unlocked ? e.title : '？？？'}</Text>
                <Text style={st.small}>第{e.ch}章</Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={[st.rowC, { marginTop: 12 }]}><Btn small ghost color={C.dim} label="关闭" onPress={onClose} /></View>
        </Win>
      </View>
    </Modal>
  );
}
function NameModal({ onDone }) {
  const [n, setN] = useState('');
  return (
    <Modal visible transparent animationType="fade">
      <View style={st.dimBg}>
        <Win title="【系统】" tag="PLAYER REGISTRATION" style={{ width: '100%', maxWidth: 360 }}>
          <Typer text="检测到新的玩家。请输入你的名字。" style={st.popText} />
          <TextInput value={n} onChangeText={setN} maxLength={12} placeholder="你的名字" placeholderTextColor={C.dim}
            style={[st.input, { marginTop: 14, textAlign: 'center', fontSize: 20 }]} returnKeyType="done" onSubmitEditing={() => n.trim() && onDone(n)} />
          <View style={[st.rowC, { marginTop: 14 }]}><Btn label="确认登记" onPress={() => n.trim() && onDone(n)} /></View>
        </Win>
      </View>
    </Modal>
  );
}

/* ---------- TEAM / GUILD ---------- */
const guildApi = isConfigured() ? guildClient() : null;
function GuildPanel({ S, getState, commit, onPopup, onLevel }) {
  const [mode, setMode] = useState(null); // null | create | join
  const [txt, setTxt] = useState('');
  const [members, setMembers] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [leaveArmed, setLeaveArmed] = useState(false);
  const team = S.team;
  const t = today();
  const snap = memberSnapshot(S, t, 0);
  const snapKey = JSON.stringify(snap);
  const getRef = useRef(getState); getRef.current = getState;

  const refresh = useCallback(async () => {
    const cur = getRef.current(); if (!guildApi || !cur.team) return;
    try {
      await guildApi.putMember(cur.team.code, cur.uid, memberSnapshot(cur, today()));
      setMembers(await guildApi.listMembers(cur.team.code)); setErr('');
    } catch (e) { setErr(e.message || '同步失败'); }
  }, []);

  // push my progress shortly after it changes; refresh when the app comes back
  useEffect(() => {
    if (!team) return;
    const id = setTimeout(refresh, 1500);
    return () => clearTimeout(id);
  }, [team && team.code, snapKey, refresh]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);

  if (!guildApi) {
    return (
      <Win title="【公会】" tag="GUILD · OFFLINE" color={C.gold} delay={100}>
        <Text style={st.small}>组队功能还没开通（服务器尚未设定）。</Text>
      </Win>
    );
  }

  async function go() {
    const cur0 = ensureUid(getState(), makeUid); if (cur0 !== getState()) commit(cur0);
    const cur = getState();
    setBusy(true); setErr('');
    try {
      const snapNow = memberSnapshot(cur, today());
      const g = mode === 'create' ? await createGuild(guildApi, txt.trim() || `${cur.name || '玩家'}的公会`, cur.uid, snapNow)
        : await joinGuild(guildApi, txt, cur.uid, snapNow);
      commit(setTeam(getState(), g)); setMode(null); setTxt(''); tap('success');
      setMembers(await guildApi.listMembers(g.code));
      onPopup({ kind: 'system', title: '【公会】', tag: mode === 'create' ? 'GUILD CREATED' : 'GUILD JOINED', big: g.code,
        text: mode === 'create' ? `公会「${g.name}」成立。把公会码 ${g.code} 发给朋友，他们在 App 里输入就能加入。` : `你加入了「${g.name}」。一起讨伐公会 BOSS 吧。` });
    } catch (e) { tap('error'); setErr(e.message || '失败'); }
    setBusy(false);
  }
  async function leave() {
    if (!leaveArmed) { setLeaveArmed(true); return; }
    const cur = getState(); setBusy(true);
    try { await guildApi.removeMember(cur.team.code, cur.uid); } catch (e) { /* leave locally anyway */ }
    commit(setTeam(getState(), null)); setMembers(null); setLeaveArmed(false); setBusy(false);
  }

  if (!team) {
    return (
      <Win title="【公会】" tag="GUILD · PARTY" color={C.gold} delay={100}>
        <Text style={st.small}>和朋友组队：互相看到等级、形态、今天完成几项，一起打公会 BOSS。照片和短视频分钟数不会上传。</Text>
        {mode ? (
          <View style={{ marginTop: 12, gap: 10 }}>
            <TextInput value={txt} onChangeText={(v) => setTxt(mode === 'join' ? normCode(v) : v)} maxLength={mode === 'join' ? CODE_LEN : 16}
              autoCapitalize={mode === 'join' ? 'characters' : 'none'} autoCorrect={false}
              placeholder={mode === 'join' ? '输入 6 位公会码' : '公会名字（可留空）'} placeholderTextColor={C.dim}
              style={[st.input, mode === 'join' && { textAlign: 'center', fontSize: 22, letterSpacing: 6, fontFamily: ORB7 }]} />
            <View style={st.rowWrap}>
              <Btn small color={C.gold} label={busy ? '连线中…' : mode === 'join' ? '加入' : '建立'} onPress={() => { if (!busy) go(); }} />
              <Btn small ghost color={C.dim} label="取消" onPress={() => { setMode(null); setErr(''); setTxt(''); }} />
            </View>
          </View>
        ) : (
          <View style={[st.rowWrap, { marginTop: 12 }]}>
            <Btn small color={C.gold} label="建立公会" onPress={() => setMode('create')} />
            <Btn small ghost color={C.gold} label="用公会码加入" onPress={() => setMode('join')} />
          </View>
        )}
        {!!err && <Text style={[st.small, { color: C.bad, marginTop: 8 }]}>{err}</Text>}
      </Win>
    );
  }

  const v = guildView(members || [], t);
  const gb = BOSSES[guildBossIndex(v.wk, BOSSES.length)];
  const claimed = (team.claimed || {})[v.wk];
  const myDmg = snap.wkDmg;
  return (
    <Win title={`【公会】${team.name}`} tag={`GUILD · ${team.code}`} color={C.gold} delay={100}
      right={<Text style={[st.prog, { color: C.gold }]}>{members ? v.list.length : '…'}</Text>}>
      <Pressable onPress={() => Share.share({ message: `来 Ascend 升级 跟我组队！公会码：${team.code}` }).catch(() => {})}>
        <Text style={st.small}>公会码 <Text style={{ color: C.gold, fontFamily: ORB7, letterSpacing: 3 }}>{team.code}</Text>　点这里分享给朋友</Text>
      </Pressable>

      <View style={[st.bossRow, { marginTop: 12 }]}>
        <View style={[st.bossImgWrap, { width: 64, height: 64 }]}><Image source={BOSS_IMG[gb.key]} style={st.formImg} resizeMode="cover" /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[st.qn, { color: C.gold }]}>公会 BOSS · {gb.name}</Text>
          <Text style={st.small}>全员本周（周一到周日）的攻击加总。你贡献了 {myDmg} 次攻击。</Text>
        </View>
      </View>
      <View style={[st.between, { marginTop: 8, marginBottom: 6 }]}>
        <Text style={[st.xpLabel, { color: C.gold }]}>GUILD BOSS HP</Text>
        <Text style={st.xpNum}>{members ? `${v.left} / ${v.hp}` : '…'}</Text>
      </View>
      <Bar pct={members ? v.left / v.hp : 1} colors={['#7a5a0f', C.gold]} />
      {members && v.defeated && (
        <View style={[st.rowC, { marginTop: 10 }]}>
          {claimed ? <Text style={[st.small, { color: C.good }]}>已讨伐，奖励已领取。</Text>
            : myDmg > 0 ? <Btn small color={C.good} label={`领取讨伐奖励 +${GUILD_WIN_XP} XP`} onPress={() => {
              const out = claimGuildReward(getState(), v.wk, GUILD_WIN_XP); if (!out.ok) return;
              commit(out.state);
              if (!onLevel(out.levelUp)) { tap('success'); onPopup({ kind: 'level', title: '【公会讨伐成功】', tag: 'GUILD RAID CLEAR', big: `+${GUILD_WIN_XP} XP`, bossImage: gb.key, text: `全员合力击败了「${gb.name}」。` }); }
            }} /> : <Text style={st.small}>已被击破！本周至少完成 1 个任务才能领奖励。</Text>}
        </View>
      )}

      <Text style={[st.xpLabel, { color: C.gold, marginTop: 16, marginBottom: 6 }]}>RANKING · 排行榜</Text>
      {!members ? <Text style={st.small}>{err || '读取中…'}</Text> : (
        <View style={{ gap: 6 }}>
          {v.list.map((m, i) => {
            const me = m._id === S.uid;
            return (
              <View key={m._id} style={[st.guildRow, me && { borderColor: C.gold }]}>
                <Text style={[st.guildRank, i < 3 && { color: [C.gold, '#cfd8e6', '#d0884a'][i] }]}>{i + 1}</Text>
                <View style={st.guildAvatar}><Image source={CHAR_IMG[m.form] || CHAR_IMG.E} style={st.formImg} resizeMode="cover" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={st.qn} numberOfLines={1}>{m.name}{me ? '（你）' : ''}</Text>
                  <Text style={st.qMeta}>LV.{m.level} · {m.form} · 连续 {m.streak} 天 · 本周 {m.weekDmg} 击</Text>
                </View>
                <Text style={[st.prog, { fontSize: 15, color: m.total && m.doneToday >= m.total ? C.good : C.fg }]}>{m.doneToday}/{m.total}</Text>
              </View>
            );
          })}
        </View>
      )}
      {!!err && members && <Text style={[st.small, { color: C.bad, marginTop: 8 }]}>{err}</Text>}
      <View style={[st.between, { marginTop: 14 }]}>
        <Btn small ghost color={C.gold} label={busy ? '…' : '刷新'} onPress={() => { tap(); refresh(); }} />
        <Btn small ghost danger={leaveArmed} color={C.dim} label={leaveArmed ? '再按一次：离开公会' : '离开公会'} onPress={leave} />
      </View>
    </Win>
  );
}

function Main() {
  const [S, setS] = useState(null);
  const [popup, setPopup] = useState(null);
  const [editing, setEditing] = useState(false);
  const [armed, setArmed] = useState(null);
  const [resetArmed, setResetArmed] = useState(false);
  const [focusMin, setFocusMin] = useState(50);
  const [focus, setFocus] = useState(null);
  const [left, setLeft] = useState(0);
  const [workout, setWorkout] = useState(null);
  const [screenOpen, setScreenOpen] = useState(false);
  const [stepNote, setStepNote] = useState('');
  const [reading, setReading] = useState(null);
  const [epList, setEpList] = useState(false);
  const [, setTick] = useState(0);
  const sRef = useRef(null);
  const focusRef = useRef(null);
  const workoutRef = useRef(null);

  const commit = useCallback((next) => {
    sRef.current = next; setS(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const runSettle = useCallback(() => {
    const cur = sRef.current; if (!cur) return;
    const t = today(); if (cur.lastDay >= t) return;
    const a = settle(cur, t), lost = a.lost;
    const b = settleBosses(a.state, t), state = b.state;
    commit(state);
    const last = b.results[b.results.length - 1];
    if (last) {
      const boss = BOSSES[bossIndex(last.week)];
      if (last.win) { tap('success'); setPopup({ kind: 'level', title: '【讨伐成功】', tag: 'BOSS DEFEATED', big: `+${BOSS_WIN_XP} XP`, bossImage: boss.key, text: `第 ${last.week + 1} 周的「${boss.name}」被你击败了。` }); }
      else { tap('error'); setPopup({ kind: 'penalty', title: '【讨伐失败】', tag: 'BOSS WINS', big: state.hard ? `−${BOSS_LOSE_XP} XP` : '失败', bossImage: boss.key, text: `「${boss.name}」：${boss.taunt}` }); }
      return;
    }
    if (lost > 0) { tap('error'); setPopup({ kind: 'penalty', title: '【惩罚】', tag: 'PENALTY', big: `−${lost} XP`, text: '昨天的任务没有完成。今天必须先完成惩罚任务。' }); }
    else if (state.penalty) setPopup({ kind: 'penalty', title: '【惩罚】', tag: 'PENALTY', big: '惩罚任务', text: '昨天没有全部完成，惩罚任务已经出现。' });
  }, [commit]);

  const syncSteps = useCallback(async (manual) => {
    const cur = sRef.current; if (!cur) return;
    const r = await readStepsToday();
    if (!r.ok) { setStepNote(r.why); return; }
    setStepNote('');
    const lv = levelInfo(sRef.current.xp).level;
    const was = (sRef.current.history[today()] || { done: [] }).done.includes('steps');
    const out = recordSteps(sRef.current, today(), r.steps, lv);
    commit(out.state);
    if (!was && out.state.history[today()].done.includes('steps')) { tap('success'); if (!levelPopup(out.levelUp)) setPopup({ kind: 'system', title: '【行走】', tag: 'QUEST CLEAR', big: '+30 XP', text: `今天已经走了 ${r.steps.toLocaleString()} 步，任务自动完成。` }); }
    else if (manual) tap();
  }, [commit]);

  useEffect(() => {
    (async () => {
      let st0 = null;
      try { const raw = await AsyncStorage.getItem(KEY); const p = raw ? migrate(JSON.parse(raw), today()) : null; if (isValid(p)) st0 = p; } catch (e) {}
      if (!st0) {
        st0 = freshState(today());
        setPopup({ kind: 'system', title: '【系统】', tag: 'SYSTEM MESSAGE', big: '觉醒', text: '你已获得成为玩家的资格。每日任务都要拿出证据才算完成：训练、步数、照片、专注、短视频封印。系统还会随时突击检查。' });
      }
      sRef.current = st0; setS(st0); runSettle();
      AsyncStorage.setItem(KEY, JSON.stringify(sRef.current)).catch(() => {});
      syncSteps(false);
      scheduleReminders(sRef.current);
    })();
  }, [runSettle, syncSteps]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background' && focusRef.current) endFocus(false);
      if (s === 'background' && workoutRef.current) endWorkout(false, true);
      if (s === 'active') { runSettle(); syncSteps(false); }
    });
    const iv = setInterval(() => { runSettle(); setTick((x) => x + 1); }, 30000);
    return () => { sub.remove(); clearInterval(iv); };
  }, [runSettle, syncSteps]);

  useEffect(() => {
    if (!focus) return;
    const iv = setInterval(() => {
      const l = Math.max(0, Math.round((focus.end - Date.now()) / 1000));
      setLeft(l); if (l <= 0) endFocus(true);
    }, 250);
    return () => clearInterval(iv);
  }, [focus]);

  function levelPopup(lv) {
    if (!lv) return false;
    tap('heavy'); setTimeout(() => tap('success'), 150);
    const fi = formIndex(lv), evolved = fi !== formIndex(lv - 1);
    if (evolved) setPopup({ kind: 'level', title: '【形态进化】', tag: 'CLASS EVOLUTION', big: `LV.${lv}`, image: FORMS[fi].key,
      text: `你的身体和力量都改变了。新形态「${FORMS[fi].name}」，称号「${rankOf(lv)}」。训练强度也会提升。` });
    else setPopup({ kind: 'level', title: '【等级提升】', tag: 'LEVEL UP', big: `LV.${lv}`, text: rankOf(lv) !== rankOf(lv - 1) ? `获得新称号「${rankOf(lv)}」！` : `力量在增长。当前称号「${rankOf(lv)}」。` });
    return true;
  }
  function clearPopup(title, xp, text) { tap('success'); setPopup({ kind: 'system', title, tag: 'QUEST CLEAR', big: `+${xp} XP`, text }); }

  function startFocus(min, kind) {
    const f = { end: Date.now() + min * 60000, min, kind };
    focusRef.current = f; setLeft(min * 60); setFocus(f);
    activateKeepAwakeAsync('focus').catch(() => {}); tap('heavy');
  }
  function endFocus(ok) {
    const f = focusRef.current; if (!f) return;
    focusRef.current = null; setFocus(null);
    try { deactivateKeepAwake('focus'); } catch (e) {}
    if (f.kind === 'quest') {
      if (ok) {
        const out = completeQuest(sRef.current, 'focus', today());
        out.state.focusTotal += f.min; commit(out.state);
        if (!levelPopup(out.levelUp)) clearPopup('【专注修炼】', 30, `专注 ${f.min} 分钟完成。智力 +1。`);
      } else { tap('error'); setPopup({ kind: 'penalty', title: '【专注失败】', tag: 'LOCK IN FAILED', big: '失败', text: '你离开了 App 或选择放弃。重新开始计时才能完成任务。' }); }
      return;
    }
    const { state, levelUp } = finishFocus(sRef.current, f.min, ok);
    commit(state);
    if (levelPopup(levelUp)) return;
    if (ok) clearPopup('【专注完成】', focusReward(f.min), `专注 ${f.min} 分钟完成。意志 +1。`);
    else { tap('error'); setPopup({ kind: 'penalty', title: '【专注失败】', tag: 'LOCK IN FAILED', big: '失败', text: '你离开了 App 或选择放弃，这次专注不算。' }); }
  }

  function startWorkout(session) { workoutRef.current = session; setWorkout(session); activateKeepAwakeAsync('workout').catch(() => {}); tap('heavy'); }
  function endWorkout(ok, left) {
    const w = workoutRef.current; if (!w) return;
    workoutRef.current = null; setWorkout(null);
    try { deactivateKeepAwake('workout'); } catch (e) {}
    if (!ok) { tap('error'); setPopup({ kind: 'penalty', title: '【训练中断】', tag: 'FAILED', big: '失败', text: left ? '你在训练中离开了 App，这次不算。重新开始吧。' : '你放弃了这次训练。' }); return; }
    const t = today();
    if (w.kind === 'daily') { const out = completeQuest(sRef.current, 'workout', t); commit(out.state); if (!levelPopup(out.levelUp)) clearPopup('【体能训练】', 40, '训练完成，力量 +1。现在拍一张训练证明吧。'); }
    else if (w.kind === 'emergency') {
      if (emergencyStatus(sRef.current, t, nowMinute()) !== 'active') { tap('error'); setPopup({ kind: 'penalty', title: '【紧急任务】', tag: 'TIME OUT', big: '超时', text: '完成时已经超过 10 分钟，这次突击检查失败。' }); return; }
      const out = completeEmergency(sRef.current, t); commit(out.state); if (!levelPopup(out.levelUp)) clearPopup('【紧急任务】', EMERGENCY_XP, '突击检查通过。系统认可你的反应速度。');
    } else if (w.kind === 'penalty') { const s2 = togglePenalty(sRef.current); commit(s2); clearPopup('【惩罚任务】', 0, '惩罚完成。今天不会再被追加扣分。'); }
  }

  async function onQuest(q, on, lv) {
    const t = today();
    if (on && q.type !== 'check') return;
    if (q.type === 'workout') startWorkout({ kind: 'daily', title: '【体能训练】DAILY TRAINING', plan: workoutPlan(lv) });
    else if (q.type === 'steps') syncSteps(true);
    else if (q.type === 'timer') startFocus(focusGoal(lv), 'quest');
    else if (q.type === 'photo') {
      const r = await takeProofPhoto(t);
      if (r.ok) { const out = addProof(sRef.current, t, r.uri); commit(out.state); if (!levelPopup(out.levelUp)) clearPopup('【训练证明】', 10, '证据已存进证据相簿。'); }
      else if (r.why) setPopup({ kind: 'info', title: '【系统】', tag: 'PERMISSION', big: '需要相机', text: r.why });
    } else if (q.type === 'screen') {
      const rec = sRef.current.history[t] || {};
      if (rec.screenFailed) return;
      if (new Date().getHours() < SCREEN_REPORT_HOUR) { setPopup({ kind: 'info', title: '【短视频封印】', tag: 'NOT YET', big: `${SCREEN_REPORT_HOUR}:00 后`, text: `今天还没结束，${SCREEN_REPORT_HOUR}:00 以后再回报今天的短视频时间。` }); return; }
      setScreenOpen(true);
    } else if (q.type === 'check' && !editing) {
      const { state, levelUp } = toggleQuest(sRef.current, q.id, t); commit(state); tap(on ? 'light' : 'success'); levelPopup(levelUp);
    }
  }

  if (!S) return null;

  const t = today();
  const li = levelInfo(S.xp);
  const rank = rankOf(li.level);
  const [rankLetter, rankTitle] = rank.split(' · ');
  const rec = S.history[t] || { done: [] };
  const doneCount = S.quests.filter((q) => rec.done.includes(q.id)).length;
  const dayN = Math.min(GOAL_DAYS, diffDays(S.startDate, t) + 1);
  const showPenalty = S.penalty && S.penalty.date === t;
  const maxStat = Math.max(10, ...Object.values(S.stats));
  const nm = nowMinute();
  const epUnlocked = unlockedEpisodes(S, EPISODES);
  const clearedDaysN = Object.values(S.history).filter(dayDone).length;
  const week = weekOf(diffDays(S.startDate, t) + 1), boss = BOSSES[bossIndex(week)], dmg = weekDamage(S, week);
  const weekLeft = 7 - ((diffDays(S.startDate, t)) % 7);
  const em = emergencyStatus(S, t, nm), emAt = emergencyMinute(t, S.seed), emTask = emergencyTask(t, S.seed);
  const emLeft = Math.max(0, (emAt + EMERGENCY_WINDOW_MIN) * 60 - (nm * 60 + new Date().getSeconds()));
  let fullDays = 0;
  const cells = [];
  for (let i = 0; i < GOAL_DAYS; i++) {
    const k = addDays(S.startDate, i), h = S.history[k];
    let kind = 'empty';
    if (k <= t) {
      if (dayDone(h)) { kind = 'full'; fullDays++; }
      else if (h && h.done.length) kind = 'part';
      else if (k < t) kind = 'miss';
    }
    cells.push({ k, kind, now: k === t });
  }
  const now = new Date();
  const msLeft = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now;
  const hLeft = Math.floor(msLeft / 3600000), mLeft = Math.floor((msLeft % 3600000) / 60000);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={st.wrap}>
        <View style={st.topBar}>
          <Text style={[st.brand, glowText(C.glow, 14)]}>ASCEND</Text>
          <Text style={st.topDate}>DAY {pad(dayN)} / {GOAL_DAYS}</Text>
        </View>

        {em === 'active' && (
          <Pressable onPress={() => startWorkout({ kind: 'emergency', title: '【紧急任务】EMERGENCY', plan: [emTask] })}>
            <Win title="【紧急任务】" tag="SYSTEM INSPECTION" color={C.bad}>
              <Text style={[st.big, { color: C.bad, fontSize: 30 }, glowText(C.bad, 16)]}>{fmt(emLeft)}</Text>
              <Text style={st.popText}>{emTask.name} {emTask.reps}{emTask.key === 'plank' ? ' 秒' : ' 下'}。限时完成，奖励 +{EMERGENCY_XP} XP。</Text>
              <View style={[st.rowC, { marginTop: 12 }]}><Btn color={C.bad} label="立刻执行" onPress={() => startWorkout({ kind: 'emergency', title: '【紧急任务】EMERGENCY', plan: [emTask] })} /></View>
            </Win>
          </Pressable>
        )}

        <Hero level={li.level} line={heroLine({ doneCount, total: S.quests.length, streak: shownStreak(S, t), penalty: showPenalty && !S.penalty.done, hour: new Date().getHours(), emergencyActive: em === 'active', name: S.name || '玩家' })} />

        {/* STORY */}
        <Pressable onPress={() => setReading(Math.max(0, Math.min(epUnlocked, (S.readEp || 0) + 1) - 1))}>
          <Win title="【主线剧情】" tag={`SEASON 1 · ${epUnlocked}/${EPISODES.length}`} color={C.glow2} delay={60}
            right={epUnlocked > (S.readEp || 0) ? <Text style={[st.newTag, glowText(C.gold, 10)]}>NEW</Text> : null}>
            <Text style={[st.qn, { fontSize: 17 }]}>第 {Math.min(epUnlocked, (S.readEp || 0) + 1)} 话 · {EPISODES[Math.min(epUnlocked, (S.readEp || 0) + 1) - 1].title}</Text>
            <Text style={st.small}>{epUnlocked >= EPISODES.length ? '第一季全部解锁。' : EPISODES[epUnlocked].ch - 1 > formIndex(li.level) ? `下一话要进化到「${FORMS[EPISODES[epUnlocked].ch - 1].name}」才能解锁` : `再全清 ${epUnlocked - clearedDaysN} 天，解锁第 ${epUnlocked + 1} 话`}</Text>
            <View style={[st.rowWrap, { marginTop: 10 }]}>
              <Btn small color={C.glow2} label={epUnlocked > (S.readEp || 0) ? '阅读新剧情' : '重温剧情'} onPress={() => setReading(Math.max(0, Math.min(epUnlocked, (S.readEp || 0) + 1) - 1))} />
              {(S.readEp || 0) > 0 && <Btn small ghost color={C.glow2} label="剧情目录" onPress={() => setEpList(true)} />}
            </View>
          </Win>
        </Pressable>

        {/* BOSS */}
        <Win title="【本周 BOSS】" tag={`WEEK ${week + 1} · RAID`} color={C.bad} delay={90}
          right={<Text style={[st.prog, { color: C.bad }]}>{Math.max(0, BOSS_HP - dmg)}</Text>}>
          <View style={st.bossRow}>
            <View style={st.bossImgWrap}><Image source={BOSS_IMG[boss.key]} style={st.formImg} resizeMode="cover" /></View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[st.heroName, { fontSize: 22 }, glowText(C.bad, 12)]}>{boss.name}</Text>
              <Text style={st.small}>{boss.desc}</Text>
              <Text style={[st.small, { color: C.bad, fontStyle: 'italic' }]}>「{dmg >= BOSS_HP ? '不……不可能……' : boss.taunt}」</Text>
            </View>
          </View>
          <View style={[st.between, { marginTop: 12, marginBottom: 6 }]}>
            <Text style={[st.xpLabel, { color: C.bad }]}>BOSS HP</Text>
            <Text style={st.xpNum}>{Math.max(0, BOSS_HP - dmg)} / {BOSS_HP}</Text>
          </View>
          <Bar pct={Math.max(0, BOSS_HP - dmg) / BOSS_HP} colors={['#7a0f24', C.bad]} />
          <Text style={[st.small, { marginTop: 8 }]}>{dmg >= BOSS_HP ? `已击破！周结束时领取 +${BOSS_WIN_XP} XP。` : `每完成 1 个任务 = 1 次攻击，突击检查 = 2 次。还剩 ${weekLeft} 天，没打倒${S.hard ? ` −${BOSS_LOSE_XP} XP` : ''}。`}</Text>
        </Win>

        {/* GUILD */}
        <GuildPanel S={S} getState={() => sRef.current} commit={commit} onPopup={setPopup} onLevel={levelPopup} />

        {/* STATUS */}
        <Win title="【状态】" tag="PLAYER STATUS" delay={0}>
          <View style={st.statusRow}>
            <View>
              <Text style={st.lvLabel}>LEVEL</Text>
              <Text style={[st.lvNum, glowText(C.glow, 20)]}>{li.level}</Text>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <View style={st.rankBadge}>
                <Text style={[st.rankLetter, glowText(C.glow2, 16)]}>{rankLetter.replace('级', '')}</Text>
                <Text style={st.rankSub}>RANK</Text>
              </View>
              <Text style={[st.rankTitle, glowText(C.glow, 8)]}>称号：{rankTitle}</Text>
            </View>
          </View>
          <View style={[st.between, { marginTop: 12, marginBottom: 6 }]}>
            <Text style={st.xpLabel}>EXP</Text>
            <Text style={st.xpNum}>{li.into} / {li.need}</Text>
          </View>
          <Bar pct={li.into / li.need} />
          <View style={st.chips}>
            <Chip n={shownStreak(S, t)} l="连续天数" en="STREAK" color={C.gold} />
            <Chip n={fullDays} l="全清天数" en="CLEARED" color={C.good} />
            <Chip n={S.focusTotal} l="专注分钟" en="FOCUS" color={C.glow2} />
          </View>
          <View style={{ gap: 10, marginTop: 16 }}>
            {Object.keys(STATS).map((k) => (
              <View key={k} style={st.statRow}>
                <Text style={st.statEn}>{STAT_EN[k]}</Text>
                <Text style={st.statCn}>{STATS[k]}</Text>
                <View style={{ flex: 1 }}><Bar pct={(S.stats[k] || 0) / maxStat} h={6} colors={['#5b3dff', C.glow2]} /></View>
                <Text style={st.statN}>{S.stats[k] || 0}</Text>
              </View>
            ))}
          </View>
        </Win>

        {/* DAILY QUEST */}
        <Win title="【每日任务】" tag="DAILY QUEST · VERIFIED" delay={120}
          right={<Text style={[st.prog, glowText(C.glow, 8)]}>{doneCount}/{S.quests.length}</Text>}>
          <Text style={st.small}>剩余时间 <Text style={{ color: C.fg, fontFamily: ORB7 }}>{pad(hLeft)}:{pad(mLeft)}</Text>　每个任务都要证据，不能手动打勾</Text>
          {S.hard && <Text style={[st.small, { color: C.bad }]}>⚠ 未完成：每个任务 −{MISS_PENALTY} XP，并出现惩罚任务</Text>}
          <View style={{ gap: 10, marginTop: 14 }}>
            {showPenalty && (
              <Pressable onPress={() => { if (!S.penalty.done) startWorkout({ kind: 'penalty', title: '【惩罚任务】PENALTY', plan: [{ key: 'squat', name: '深蹲', reps: 50 }] }); }} style={[st.q, st.qPen]}>
                <Diamond on={S.penalty.done} bad />
                <View style={{ flex: 1 }}>
                  <Text style={[st.qn, { color: C.bad }, S.penalty.done && st.qnDone]}>{S.penalty.text}</Text>
                  <Text style={st.small}>点这里开始引导训练。不完成，结算时再扣 {PENALTY_QUEST_COST} XP</Text>
                </View>
              </Pressable>
            )}
            {S.quests.map((q) => {
              const on = rec.done.includes(q.id);
              const failed = q.type === 'screen' && rec.screenFailed;
              const stepsNow = rec.steps || 0;
              return (
                <Pressable key={q.id} onPress={() => { if (!editing) onQuest(q, on, li.level); }} style={[st.q, on && st.qDone, failed && st.qPen]}>
                  <Diamond on={on} bad={failed} />
                  <View style={{ flex: 1 }}>
                    <Text style={[st.qn, on && st.qnDone, failed && { color: C.bad }]}>{q.name}{failed ? ' 失败' : ''}</Text>
                    <Text style={st.qMeta}>{questDesc(q, li.level, dayN)}</Text>
                    {q.type === 'steps' && !on && (
                      <View style={{ marginTop: 6 }}>
                        <Bar pct={stepsNow / stepGoal(li.level)} h={5} colors={['#16a37a', C.good]} />
                        <Text style={[st.small, stepNote && { color: C.gold }]}>{stepNote || `${stepsNow.toLocaleString()} / ${stepGoal(li.level).toLocaleString()} 步 · 点一下刷新`}</Text>
                      </View>
                    )}
                    {q.type === 'screen' && rec.screenMin != null && <Text style={st.small}>回报：{rec.screenMin} 分钟 / 上限 {screenLimit(dayN)} 分钟</Text>}
                  </View>
                  {editing && q.type === 'check' ? (
                    <Pressable onPress={() => { if (armed === q.id) { commit(removeQuest(S, q.id, t)); setArmed(null); } else setArmed(q.id); }}
                      style={[st.del, armed === q.id && { borderColor: C.bad }]}>
                      <Text style={{ color: armed === q.id ? C.bad : C.dim, fontSize: 12 }}>{armed === q.id ? '确认删除' : '删除'}</Text>
                    </Pressable>
                  ) : on ? <Text style={[st.clear, glowText(C.good, 10)]}>CLEAR</Text>
                    : failed ? <Text style={[st.clear, { color: C.bad }]}>FAIL</Text>
                    : <Text style={[st.xp, glowText(C.gold, 8)]}>+{q.xp}</Text>}
                </Pressable>
              );
            })}
          </View>
          <View style={[st.q, { marginTop: 10, borderLeftColor: em === 'done' ? C.good : em === 'expired' ? C.bad : C.glow2, borderStyle: 'dashed' }]}>
            <Diamond on={em === 'done'} bad={em === 'expired'} />
            <View style={{ flex: 1 }}>
              <Text style={[st.qn, em === 'expired' && { color: C.bad }]}>【突击检查】{em === 'done' ? '已通过' : em === 'expired' ? '失败' : em === 'active' ? '进行中！' : '待命'}</Text>
              <Text style={st.qMeta}>{em === 'pending' ? `今天某个时间会突然出现，限时 ${EMERGENCY_WINDOW_MIN} 分钟。注意通知` : em === 'active' ? '看最上方的红色任务' : em === 'expired' ? `没有在时限内完成，结算时 −${EMERGENCY_MISS} XP` : `+${EMERGENCY_XP} XP 已到手`}</Text>
            </View>
          </View>
          {editing && <AddForm onAdd={(n, xp, stat) => commit(addQuest(S, n, xp, stat, t))} />}
          <View style={[st.between, { marginTop: 16 }]}>
            <Pressable onPress={() => commit(setHard(S, !S.hard))} style={st.toggleRow}>
              <View style={[st.sw, S.hard && { borderColor: C.bad, shadowColor: C.bad, shadowOpacity: 0.8 }]}><View style={[st.knob, S.hard && st.knobOn]} /></View>
              <Text style={[st.small, S.hard && { color: C.bad }]}>困难模式</Text>
            </Pressable>
            <Btn ghost small label={editing ? '完成' : '加自律任务'} onPress={() => { setEditing(!editing); setArmed(null); }} />
          </View>
        </Win>

        {/* PROOF ALBUM */}
        <Win title="【证据相簿】" tag="EVIDENCE" delay={180}
          right={<Text style={[st.prog, { color: C.gold }]}>{(S.proofs || []).length}</Text>}>
          {(S.proofs || []).length ? (
            <View style={st.proofGrid}>
              {S.proofs.slice(0, 12).map((p, i) => (
                <View key={p.t + '' + i} style={st.proofCell}>
                  <Image source={{ uri: p.uri }} style={st.formImg} resizeMode="cover" />
                  <Text style={st.proofDate}>{p.date.slice(5)}</Text>
                </View>
              ))}
            </View>
          ) : <Text style={st.small}>完成【训练证明】后，每天的照片会排在这里。66 天后回头看自己的变化。</Text>}
        </Win>

        {/* FOCUS */}
        <Win title="【自由专注】" tag="LOCK IN · BONUS" color={C.glow2} delay={240}>
          <Text style={[st.timer, glowText(C.glow2, 16)]}>{fmt(focusMin * 60)}</Text>
          <View style={st.rowC}>
            {[25, 50, 90].map((m) => <Btn key={m} small color={C.glow2} ghost={focusMin !== m} label={`${m} 分`} onPress={() => setFocusMin(m)} />)}
          </View>
          <View style={[st.rowC, { marginTop: 14 }]}><Btn color={C.glow2} label="开始专注" onPress={() => startFocus(focusMin, 'free')} /></View>
          <Text style={[st.small, { marginTop: 14 }]}>
            额外加分用。中途切到别的 App 就算失败。完成可得 {focusReward(focusMin)} XP + 意志 1。
          </Text>
        </Win>

        {/* FORMS GALLERY */}
        <Win title="【形态图鉴】" tag="CLASS ARCHIVE" delay={300}
          right={<Text style={[st.prog, { color: C.glow2 }]}>{formIndex(li.level) + 1}/{FORMS.length}</Text>}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {FORMS.map((f, i) => {
              const open = li.level >= f.min, cur = i === formIndex(li.level);
              return (
                <View key={f.key} style={[st.formCard, cur && { borderColor: C.glow, shadowColor: C.glow, shadowOpacity: 0.9 }]}>
                  <Image source={CHAR_IMG[f.key]} style={[st.formImg, !open && { opacity: 0.12 }]} resizeMode="cover" blurRadius={open ? 0 : 6} />
                  {!open && <Text style={st.lock}>🔒</Text>}
                  <LinearGradient colors={['transparent', 'rgba(2,4,13,0.95)']} style={st.formFade} />
                  <View style={st.formLabel}>
                    <Text style={[st.formKey, glowText(open ? C.glow : C.dim, 8), !open && { color: C.dim }]}>{f.key}</Text>
                    <Text style={st.formName} numberOfLines={1}>{open ? f.name : `LV ${f.min} 解锁`}</Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </Win>

        {/* 66 DAYS */}
        <Win title="【66 天修炼】" tag="TRAINING RECORD" delay={360}
          right={<Text style={[st.prog, { color: C.good }]}>{fullDays}/{GOAL_DAYS}</Text>}>
          <View style={st.grid}>
            {cells.map((c) => <View key={c.k} style={[st.cell, st['c_' + c.kind], c.now && st.cNow]} />)}
          </View>
          <View style={[st.rowC, { justifyContent: 'flex-start', gap: 14, marginTop: 10 }]}>
            <Legend color={C.good} l="全部完成" /><Legend color={C.gold} l="部分" /><Legend color={C.bad} l="没做" />
          </View>
        </Win>

        {/* LOG */}
        <Win title="【系统纪录】" tag="SYSTEM LOG" delay={480}>
          <View style={{ gap: 6 }}>
            {S.log.slice(0, 15).map((l, i) => {
              const d = new Date(l.t);
              return <Text key={i} style={st.small}><Text style={{ color: C.glow, fontFamily: RAJ6 }}>[{pad(d.getMonth() + 1)}/{pad(d.getDate())} {pad(d.getHours())}:{pad(d.getMinutes())}]</Text>  <Text style={{ color: C.fg }}>{l.m}</Text></Text>;
            })}
          </View>
          <View style={{ marginTop: 14, alignItems: 'flex-start' }}>
            <Btn ghost small danger={resetArmed} color={C.dim} label={resetArmed ? '再按一次：清空所有进度' : '重新开始 66 天'} onPress={() => {
              if (!resetArmed) { setResetArmed(true); return; }
              commit(restart(S, t)); setResetArmed(false);
            }} />
          </View>
        </Win>
      </ScrollView>

      <Modal visible={!!focus} animationType="fade" onRequestClose={() => endFocus(false)}>
        <FocusScreen focus={focus} left={left} onGiveUp={() => endFocus(false)} />
      </Modal>
      <Modal visible={!!workout} animationType="fade" onRequestClose={() => endWorkout(false)}>
        {workout ? <WorkoutScreen session={workout} onDone={(ok) => endWorkout(ok)} /> : null}
      </Modal>
      {screenOpen && <ScreenReport limit={screenLimit(dayN)} onClose={() => setScreenOpen(false)} onSubmit={(n, shot) => {
        setScreenOpen(false);
        const out = reportScreen(sRef.current, t, n, dayN, shot); commit(out.state);
        if (out.ok) { if (!levelPopup(out.levelUp)) clearPopup('【短视频封印】', 30, `今天短视频 ${n} 分钟，在上限以内。封印成功。`); }
        else { tap('error'); setPopup({ kind: 'penalty', title: '【封印失败】', tag: 'FAILED', big: `${n} 分钟`, text: `超过今天的上限 ${screenLimit(dayN)} 分钟。明天再挑战。` }); }
      }} />}
      {reading != null && <StoryReader ep={EPISODES[reading]} index={reading} name={S.name || '玩家'} form={FORMS[formIndex(li.level)].key}
        onClose={() => { const r = Math.max(S.readEp || 0, reading + 1); commit({ ...sRef.current, readEp: r }); setReading(null); }} />}
      {epList && <EpisodeList unlocked={epUnlocked} onPick={(i) => { setEpList(false); setReading(i); }} onClose={() => setEpList(false)} />}
      {!S.name && <NameModal onDone={(n) => commit(setName(sRef.current, n))} />}
      {S.name && !focus && !workout && !screenOpen && reading == null && !epList && <SysPopup popup={popup} onClose={() => setPopup(null)} />}
    </SafeAreaView>
  );
}

function AddForm({ onAdd }) {
  const [name, setName] = useState('');
  const [stat, setStat] = useState('wil');
  return (
    <View style={{ marginTop: 14, gap: 10 }}>
      <Text style={st.small}>自己打勾的任务没有验证，每个最多 {CUSTOM_MAX_XP} XP。</Text>
      <TextInput value={name} onChangeText={setName} placeholder="例如：冷水澡" placeholderTextColor={C.dim}
        maxLength={40} style={st.input} returnKeyType="done" />
      <View style={st.rowWrap}>{Object.keys(STATS).map((k) => <Btn key={k} small color={C.glow2} ghost={stat !== k} label={STATS[k]} onPress={() => setStat(k)} />)}</View>
      <Btn label="添加任务" onPress={() => { if (name.trim()) { onAdd(name, CUSTOM_MAX_XP, stat); setName(''); } }} />
    </View>
  );
}

const Chip = ({ n, l, en, color }) => (
  <View style={[st.chip, { borderColor: color + '66' }]}>
    <Text style={[st.chipEn, { color }]}>{en}</Text>
    <Text style={[st.chipN, glowText(color, 10)]}>{n}</Text>
    <Text style={st.small}>{l}</Text>
  </View>
);
const Legend = ({ color, l }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
    <View style={{ width: 9, height: 9, backgroundColor: color, transform: [{ rotate: '45deg' }], shadowColor: color, shadowOpacity: 1, shadowRadius: 4 }} />
    <Text style={st.small}>{l}</Text>
  </View>
);

const st = StyleSheet.create({
  guildRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderWidth: 1, borderColor: 'rgba(255,209,102,0.25)', backgroundColor: 'rgba(4,10,30,0.6)' },
  guildRank: { width: 22, textAlign: 'center', color: C.dim, fontFamily: ORB7, fontSize: 15 },
  guildAvatar: { width: 40, height: 40, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  wrap: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 60, gap: 18 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  brand: { fontFamily: ORB, color: C.fg, fontSize: 20, letterSpacing: 6 },
  topDate: { fontFamily: RAJ, color: C.glow, fontSize: 15, letterSpacing: 2 },
  winHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  alertBox: { width: 30, height: 30, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(56,200,255,0.08)', shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  alertMark: { fontFamily: ORB, fontSize: 16 },
  winTitle: { color: C.fg, fontSize: 19, fontWeight: '900', letterSpacing: 1, transform: [{ skewX: '-8deg' }] },
  winTag: { fontFamily: RAJ, fontSize: 12, letterSpacing: 3, opacity: 0.9 },
  rule: { height: 1, marginTop: 12 },
  small: { color: C.dim, fontSize: 12.5, lineHeight: 19 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowC: { flexDirection: 'row', justifyContent: 'center', gap: 10, flexWrap: 'wrap' },
  rowWrap: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  statusRow: { flexDirection: 'row', alignItems: 'flex-end' },
  lvLabel: { fontFamily: RAJ, color: C.glow, letterSpacing: 4, fontSize: 13 },
  lvNum: { fontFamily: ORB, color: C.fg, fontSize: 64, lineHeight: 72 },
  rankBadge: { width: 64, height: 64, borderWidth: 1.5, borderColor: C.glow2, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }], backgroundColor: 'rgba(138,107,255,0.12)', shadowColor: C.glow2, shadowOpacity: 0.9, shadowRadius: 12, marginBottom: 14, marginRight: 8 },
  rankLetter: { fontFamily: ORB, color: C.fg, fontSize: 26, transform: [{ rotate: '-45deg' }] },
  rankSub: { position: 'absolute', bottom: -2, fontFamily: RAJ, fontSize: 8, color: C.glow2, letterSpacing: 2, transform: [{ rotate: '-45deg' }] },
  rankTitle: { color: C.fg, fontSize: 14, fontWeight: '700' },
  xpLabel: { fontFamily: ORB7, color: C.glow, fontSize: 12, letterSpacing: 3 },
  xpNum: { fontFamily: ORB7, color: C.fg, fontSize: 12 },
  bar: { backgroundColor: 'rgba(56,200,255,0.08)', borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  tick: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(2,4,13,0.6)' },
  chips: { flexDirection: 'row', gap: 8, marginTop: 16 },
  chip: { flex: 1, borderWidth: 1, backgroundColor: 'rgba(4,10,30,0.6)', paddingVertical: 8, alignItems: 'center' },
  chipEn: { fontFamily: RAJ, fontSize: 10, letterSpacing: 2 },
  chipN: { fontFamily: ORB, color: C.fg, fontSize: 20, marginVertical: 2 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statEn: { fontFamily: ORB7, color: C.glow2, fontSize: 12, width: 34, letterSpacing: 1 },
  statCn: { color: C.dim, fontSize: 12, width: 28 },
  statN: { fontFamily: ORB7, color: C.fg, fontSize: 14, width: 32, textAlign: 'right' },
  prog: { fontFamily: ORB, color: C.glow, fontSize: 18 },
  q: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: 'rgba(4,10,30,0.7)', borderWidth: 1, borderColor: C.line, borderLeftWidth: 3, borderLeftColor: C.glow, paddingVertical: 12, paddingHorizontal: 14 },
  qDone: { borderColor: 'rgba(61,255,176,0.45)', borderLeftColor: C.good, backgroundColor: 'rgba(61,255,176,0.06)' },
  qPen: { borderColor: 'rgba(255,59,92,0.7)', borderLeftColor: C.bad, backgroundColor: 'rgba(255,59,92,0.1)' },
  qn: { color: C.fg, fontSize: 15.5, fontWeight: '700', lineHeight: 22 },
  qnDone: { color: C.dim, textDecorationLine: 'line-through' },
  qMeta: { fontFamily: RAJ6, color: C.dim, fontSize: 12.5, letterSpacing: 1 },
  diamond: { width: 18, height: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center', shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, marginHorizontal: 3 },
  diamondMark: { color: '#02101c', fontWeight: '900', fontSize: 11, transform: [{ rotate: '-45deg' }] },
  xp: { fontFamily: ORB, color: C.gold, fontSize: 15 },
  clear: { fontFamily: ORB, color: C.good, fontSize: 12, letterSpacing: 2 },
  del: { borderWidth: 1, borderColor: C.line, paddingVertical: 4, paddingHorizontal: 8 },
  input: { backgroundColor: 'rgba(4,10,30,0.8)', borderWidth: 1, borderColor: C.line, color: C.fg, padding: 12, fontSize: 15 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sw: { width: 46, height: 26, borderRadius: 13, borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(4,10,30,0.8)', justifyContent: 'center', shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  knob: { width: 18, height: 18, borderRadius: 9, backgroundColor: C.dim, marginLeft: 3 },
  knobOn: { backgroundColor: C.bad, marginLeft: 23 },
  timer: { fontFamily: ORB, color: C.fg, fontSize: 52, textAlign: 'center', marginVertical: 10 },
  btn: { paddingVertical: 11, paddingHorizontal: 22, borderWidth: 1.5, alignItems: 'center', shadowOpacity: 0.7, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  btnSmall: { paddingVertical: 7, paddingHorizontal: 14 },
  btnText: { fontFamily: RAJ, fontSize: 16, letterSpacing: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: '7.4%', aspectRatio: 1, borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(4,10,30,0.6)' },
  c_empty: {},
  c_full: { backgroundColor: C.good, borderColor: C.good, shadowColor: C.good, shadowOpacity: 0.9, shadowRadius: 5 },
  c_part: { backgroundColor: 'rgba(255,209,102,0.55)', borderColor: C.gold },
  c_miss: { backgroundColor: 'rgba(255,59,92,0.35)', borderColor: C.bad },
  cNow: { borderColor: C.glow, borderWidth: 2, shadowColor: C.glow, shadowOpacity: 1, shadowRadius: 6 },
  dimBg: { flex: 1, backgroundColor: 'rgba(1,3,10,0.88)', alignItems: 'center', justifyContent: 'center', padding: 22 },
  ring: { position: 'absolute', width: 220, height: 220, borderRadius: 110, borderWidth: 2 },
  big: { fontFamily: ORB, fontSize: 38, textAlign: 'center', marginVertical: 8 },
  popText: { color: C.fg, fontSize: 15, lineHeight: 24, textAlign: 'center', minHeight: 48 },
  focusWrap: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  hero: { width: HERO_W, height: HERO_H, overflow: 'hidden' },
  heroTop: { position: 'absolute', top: 16, right: 20, alignItems: 'center' },
  heroRank: { fontFamily: ORB, color: C.fg, fontSize: 44 },
  heroRankSub: { fontFamily: RAJ, color: C.dim, fontSize: 11, letterSpacing: 4 },
  heroBottom: { position: 'absolute', left: 20, right: 20, bottom: 18, gap: 2 },
  heroName: { color: C.fg, fontSize: 28, fontWeight: '900', transform: [{ skewX: '-8deg' }] },
  heroFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' },
  popImgWrap: { height: 260, borderWidth: 1, overflow: 'hidden', marginBottom: 14, shadowOpacity: 0.9, shadowRadius: 14 },
  popImg: { width: '100%', height: '100%' },
  evolveTag: { position: 'absolute', bottom: 10, left: 0, right: 0, textAlign: 'center', fontSize: 18, fontWeight: '900' },
  formCard: { width: 112, height: 168, borderWidth: 1, borderColor: C.line, overflow: 'hidden', backgroundColor: 'rgba(4,10,30,0.8)', shadowRadius: 10 },
  formImg: { width: '100%', height: '100%' },
  formFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  formLabel: { position: 'absolute', left: 8, right: 8, bottom: 8 },
  formKey: { fontFamily: ORB, color: C.fg, fontSize: 20 },
  formName: { color: C.fg, fontSize: 11.5, fontWeight: '700' },
  proofGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  proofCell: { width: '31%', aspectRatio: 0.75, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  proofDate: { position: 'absolute', bottom: 4, left: 6, color: C.fg, fontFamily: ORB7, fontSize: 11, textShadowColor: '#000', textShadowRadius: 4 },
  bubble: { position: 'absolute', top: 16, left: 16, right: 90, backgroundColor: 'rgba(2,8,24,0.78)', borderWidth: 1, borderColor: C.line, padding: 10 },
  bubbleText: { color: C.fg, fontSize: 13.5, lineHeight: 20, fontWeight: '700' },
  newTag: { fontFamily: ORB, color: C.gold, fontSize: 14, letterSpacing: 2 },
  bossRow: { flexDirection: 'row', gap: 14 },
  bossImgWrap: { width: 96, height: 128, borderWidth: 1, borderColor: C.bad, overflow: 'hidden', shadowColor: C.bad, shadowOpacity: 0.8, shadowRadius: 10 },
  dialog: { borderWidth: 1.5, borderColor: C.glow2, backgroundColor: 'rgba(10,8,30,0.92)', padding: 18, minHeight: 170, gap: 8 },
  dialogName: { fontSize: 17, fontWeight: '900' },
  dialogText: { color: C.fg, fontSize: 17, lineHeight: 27 },
  dialogHint: { color: C.dim, fontSize: 11, textAlign: 'right', marginTop: 'auto' },
  epRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 10, borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(4,10,30,0.7)' },
  epNum: { fontFamily: ORB7, color: C.glow2, fontSize: 14, width: 28 },
  lock: { position: 'absolute', top: '38%', alignSelf: 'center', fontSize: 26 },
  focusTime: { fontFamily: ORB, color: C.fg, fontSize: 52 },
});
