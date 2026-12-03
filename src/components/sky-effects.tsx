import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';

import { effectsFor, rand, type SkyEffectsProps } from './sky-effects-plan';

/**
 * Phone: the moving sky with React Native's Animated (native driver, so it runs off the JS
 * thread). Fewer particles than the website. With "reduce motion" on, it stays still and rain
 * and snow aren't drawn. The website version is sky-effects.web.tsx.
 */

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/** A value looping 0 → 1 forever (or 0 → 1 → 0 with bounce), starting part-way through its cycle. */
function useLoop(duration: number, phase: number, still: boolean, bounce = false) {
  const value = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (still) {
      value.setValue(0.5);
      return;
    }
    const easing = bounce ? Easing.inOut(Easing.sin) : Easing.linear;
    const to = (v: number, ms: number) => Animated.timing(value, { toValue: v, duration: ms, easing, useNativeDriver: true });
    const reset = () => Animated.timing(value, { toValue: 0, duration: 0, useNativeDriver: true });
    let run: Animated.CompositeAnimation;
    if (bounce) {
      value.setValue(0);
      run = Animated.sequence([Animated.delay(phase * duration), Animated.loop(Animated.sequence([to(1, duration / 2), to(0, duration / 2)]))]);
    } else {
      value.setValue(phase);
      run = Animated.sequence([to(1, (1 - phase) * duration), reset(), Animated.loop(Animated.sequence([to(1, duration), reset()]))]);
    }
    run.start();
    return () => run.stop();
  }, [value, duration, phase, still, bounce]);
  return value;
}

/** Soft round glow: stacked circles fading towards the edge. */
function Glow({ size, color, opacity = 0.14, style }: { size: number; color: string; opacity?: number; style?: object }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      {Array.from({ length: 8 }, (_, i) => {
        const d = size * (1 - i / 8);
        return <View key={i} style={{ position: 'absolute', width: d, height: d, borderRadius: d / 2, left: (size - d) / 2, top: (size - d) / 2, backgroundColor: color, opacity }} />;
      })}
    </View>
  );
}

function Star({ i, w, h, top, dim, still }: { i: number; w: number; h: number; top: number; dim: number; still: boolean }) {
  const t = useLoop(2500 + rand(i, 2) * 4000, rand(i, 3), still, true);
  const size = 1.5 + rand(i, 1) * 2;
  return (
    <Animated.View style={{
      position: 'absolute', left: rand(i, 4) * w, top: rand(i, 5) * h * top, width: size, height: size, borderRadius: size,
      backgroundColor: '#fff', opacity: t.interpolate({ inputRange: [0, 1], outputRange: [dim, 1] }),
    }} />
  );
}

function Drop({ i, w, h, color }: { i: number; w: number; h: number; color: string }) {
  const t = useLoop(550 + rand(i, 6) * 500, rand(i, 7), false);
  const len = 30 + rand(i, 10) * 40;
  return (
    <Animated.View style={{
      position: 'absolute', top: 0, left: rand(i, 8) * w * 1.25, width: 1.5, height: len, borderRadius: 1, backgroundColor: color,
      transform: [
        { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, -h * 0.24] }) },
        { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-len, h + len] }) },
        { rotate: '10deg' },
      ],
    }} />
  );
}

function Flake({ i, w, h }: { i: number; w: number; h: number }) {
  const t = useLoop(9000 + rand(i, 12) * 9000, rand(i, 13), false);
  const size = 3 + rand(i, 11) * 4;
  const sway = 10 + rand(i, 14) * 24;
  return (
    <Animated.View style={{
      position: 'absolute', top: 0, left: rand(i, 15) * w, width: size, height: size, borderRadius: size,
      backgroundColor: '#fff', opacity: 0.75,
      transform: [
        { translateX: t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, sway, 0, -sway, 0] }) },
        { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-10, h + 10] }) },
      ],
    }} />
  );
}

function Cloud({ c, w, color, still }: { c: { top: number; w: number; d: number; o: number; phase: number }; w: number; color: string; still: boolean }) {
  const t = useLoop(c.d * 1000, c.phase, still);
  const size = c.w * 0.6;
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', top: `${c.top}%`, left: 0, width: c.w, height: size, opacity: c.o,
      transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-c.w, w + c.w * 0.2] }) }],
    }}>
      <Glow size={size} color={color} opacity={0.16} style={{ left: 0, top: size * 0.15 }} />
      <Glow size={size * 1.1} color={color} opacity={0.16} style={{ left: c.w * 0.28, top: -size * 0.1 }} />
      <Glow size={size * 0.9} color={color} opacity={0.16} style={{ left: c.w * 0.5, top: size * 0.2 }} />
    </Animated.View>
  );
}

function Pulse({ children, duration, still, from = 0.7 }: { children: ReactNode; duration: number; still: boolean; from?: number }) {
  const t = useLoop(duration, 0, still, true);
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: t.interpolate({ inputRange: [0, 1], outputRange: [from, 1] }) }]}>{children}</Animated.View>;
}

function Lightning() {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const flash = (to: number, ms: number) => Animated.timing(t, { toValue: to, duration: ms, useNativeDriver: true });
    const anim = Animated.loop(Animated.sequence([
      Animated.delay(6500), flash(0.4, 60), flash(0.05, 90), flash(0.3, 60), flash(0, 300), Animated.delay(3500),
    ]));
    anim.start();
    return () => anim.stop();
  }, [t]);
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#fff', opacity: t }]} />;
}

function Rays({ still }: { still: boolean }) {
  const t = useLoop(160_000, 0, still);
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', top: -200, right: -200, width: 440, height: 440, alignItems: 'center', justifyContent: 'center',
      transform: [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
    }}>
      {Array.from({ length: 12 }, (_, i) => (
        <View key={i} style={{ position: 'absolute', width: 14, height: 440, borderRadius: 7, backgroundColor: '#ffe9b0', opacity: 0.16, transform: [{ rotate: `${i * 15}deg` }] }} />
      ))}
    </Animated.View>
  );
}

export function SkyEffects({ sky }: SkyEffectsProps) {
  const { width: w, height: h } = useWindowDimensions();
  const still = useReduceMotion();
  const fx = effectsFor(sky, 'phone');
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {fx.horizon && (
        <Pulse duration={14000} still={still}>
          <Glow size={w * 1.6} color={fx.horizon.replace(/[\d.]+\)$/, '1)')} opacity={0.12} style={{ left: -w * 0.3, bottom: -w * 0.95 }} />
        </Pulse>
      )}
      {fx.sun > 0 && (
        <>
          <Glow size={460} color="#ffe2a0" opacity={0.15 * fx.sun} style={{ top: -210, right: -210 }} />
          <Rays still={still} />
        </>
      )}
      {Array.from({ length: fx.stars }, (_, i) => <Star key={`s${i}`} i={i} w={w} h={h} top={fx.starHeight / 100} dim={fx.starDim} still={still} />)}
      {fx.moon > 0 && (
        <View style={{ position: 'absolute', top: 70, right: 28, opacity: fx.moon }}>
          <Glow size={200} color="#fffbe8" opacity={0.12} style={{ left: -70, top: -70 }} />
          <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: '#fbf9ef' }} />
        </View>
      )}
      {fx.mist.map((m, i) => (
        <Pulse key={`m${i}`} duration={m.d * 1000} still={still} from={0.5}>
          <Glow size={w * 1.4} color="#ffffff" opacity={0.1 * m.o} style={{ left: -w * 0.2, top: (m.top / 100) * h - w * 0.5 }} />
        </Pulse>
      ))}
      {fx.clouds.map((c, i) => <Cloud key={`c${i}`} c={c} w={w} color={fx.cloudColor.replace(/,\s*[\d.]+\)$/, ')').replace('rgba', 'rgb')} still={still} />)}
      {!still && Array.from({ length: fx.drops }, (_, i) => <Drop key={`r${i}`} i={i} w={w} h={h} color={fx.dropColor} />)}
      {!still && Array.from({ length: fx.flakes }, (_, i) => <Flake key={`f${i}`} i={i} w={w} h={h} />)}
      {fx.haze && (
        <Pulse duration={5000} still={still}>
          <Glow size={w * 1.5} color="#ffb070" opacity={0.08} style={{ left: -w * 0.25, bottom: -w * 0.9 }} />
        </Pulse>
      )}
      {fx.lightning && !still && <Lightning />}
    </View>
  );
}
