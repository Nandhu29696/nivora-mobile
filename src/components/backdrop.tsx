import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';

import { colors } from '@/core/theme';

/**
 * The soft blue-to-pink wash. Every screen draws its own copy behind its content, so screens
 * stay opaque: a screen kept alive underneath (another tab, the previous page) never shows
 * through the one on top.
 *
 * Web: a CSS gradient pinned to the window (position fixed), so it looks identical and
 * seamless on every page. Phone: no gradient library is bundled, so each glow is a stack of
 * circles whose opacity falls off towards the edge, which reads as a soft radial gradient.
 */
const WEB_GRADIENT = [
  'radial-gradient(1100px 700px at 0% 0%, rgba(185, 198, 242, 0.85), transparent 60%)',
  'radial-gradient(900px 600px at 100% 0%, rgba(246, 207, 224, 0.75), transparent 60%)',
  'radial-gradient(1200px 800px at 100% 100%, rgba(195, 212, 247, 0.9), transparent 60%)',
  'radial-gradient(900px 700px at 0% 100%, rgba(236, 232, 250, 0.9), transparent 60%)',
].join(', ');

const GLOWS = [
  { color: '#b9c6f2', size: 620, top: -220, left: -200 }, // lavender, top left
  { color: '#f6cfe0', size: 560, top: -120, right: -240 }, // pink, top right
  { color: '#c3d4f7', size: 680, bottom: -300, right: -180 }, // blue, bottom right
] as const;
const RINGS = 9;

function Glow({ color, size, ...pos }: { color: string; size: number; top?: number; left?: number; right?: number; bottom?: number }) {
  return (
    <View pointerEvents="none" style={[styles.glow, { width: size, height: size, ...pos }]}>
      {Array.from({ length: RINGS }, (_, i) => {
        const d = size * (1 - i / RINGS);
        return (
          <View key={i} style={{
            position: 'absolute', width: d, height: d, borderRadius: d / 2,
            backgroundColor: color, opacity: 0.11, left: (size - d) / 2, top: (size - d) / 2,
          }} />
        );
      })}
    </View>
  );
}

export function Backdrop() {
  if (Platform.OS === 'web') {
    // position: fixed and backgroundImage are passed straight to the browser by React Native Web.
    const web = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.pageBase,
      backgroundImage: WEB_GRADIENT } as unknown as ViewStyle;
    return <View pointerEvents="none" style={web} />;
  }
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.pageBase, overflow: 'hidden' }]}>
      {GLOWS.map((g, i) => <Glow key={i} {...g} />)}
    </View>
  );
}

/** Page CSS: the plain base colour, for the moment before the first screen paints. */
export const WEB_BACKGROUND = `
  html, body, #root { min-height: 100%; }
  body { background: ${colors.pageBase}; }
`;

const styles = StyleSheet.create({
  glow: { position: 'absolute' },
});
