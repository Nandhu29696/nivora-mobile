import type { CSSProperties } from 'react';

import { effectsFor, rand, type SkyEffectsProps } from './sky-effects-plan';

/**
 * Website: the moving sky, drawn with plain elements and CSS animations (the browser runs them
 * off the main thread). Positions come from a fixed pseudo-random sequence, so every copy of
 * the backdrop draws the same sky. With "reduce motion" set, it stays still and rain and snow
 * aren't drawn.
 */

const CSS = `
.skyfx{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.skyfx>*{position:absolute;will-change:transform,opacity}
.skyfx .star{border-radius:50%;background:#fff;box-shadow:0 0 6px 1px rgba(255,255,255,.95);animation:skyfx-twinkle var(--d) ease-in-out var(--delay) infinite}
@keyframes skyfx-twinkle{0%,100%{opacity:var(--lo)}50%{opacity:1}}
.skyfx .moon{top:92px;right:9%;width:78px;height:78px;border-radius:50%;
  background:radial-gradient(circle at 36% 36%,#fffef8 0,#f6f3e6 55%,#e6e2d2 100%);
  box-shadow:0 0 40px 14px rgba(255,252,236,.6),0 0 160px 70px rgba(226,230,255,.4)}
.skyfx .moon::after{content:"";position:absolute;width:16px;height:16px;border-radius:50%;top:40px;left:20px;background:rgba(214,208,190,.45);box-shadow:24px -18px 0 -3px rgba(214,208,190,.4),30px 10px 0 -5px rgba(214,208,190,.35)}
.skyfx .sun{top:-260px;right:-220px;width:640px;height:640px;border-radius:50%;
  background:radial-gradient(circle,rgba(255,240,186,.95) 0,rgba(255,222,150,.6) 14%,rgba(255,214,150,.18) 34%,rgba(255,214,150,0) 62%)}
.skyfx .rays{top:-260px;right:-220px;width:640px;height:640px;border-radius:50%;
  background:repeating-conic-gradient(from 0deg,rgba(255,236,176,.34) 0deg 5deg,rgba(255,236,176,0) 5deg 17deg);
  -webkit-mask:radial-gradient(circle,#000 12%,transparent 62%);mask:radial-gradient(circle,#000 12%,transparent 62%);
  animation:skyfx-spin 160s linear infinite}
@keyframes skyfx-spin{to{transform:rotate(360deg)}}
.skyfx .horizon{left:-10vw;width:120vw;bottom:-32vh;height:70vh;border-radius:50%;
  background:radial-gradient(ellipse at 50% 60%,var(--c) 0,transparent 68%);animation:skyfx-breathe 14s ease-in-out infinite}
@keyframes skyfx-breathe{0%,100%{opacity:.75;transform:scale(1)}50%{opacity:1;transform:scale(1.05)}}
.skyfx .cloud{left:0;border-radius:50%;background:var(--c);filter:blur(14px) drop-shadow(0 14px 16px rgba(104,120,164,.28));
  box-shadow:calc(var(--w)*.28) calc(var(--w)*-.16) 0 calc(var(--w)*.02) var(--c),calc(var(--w)*-.22) calc(var(--w)*-.08) 0 0 var(--c);
  animation:skyfx-drift var(--d) linear var(--delay) infinite}
@keyframes skyfx-drift{from{transform:translateX(-45vw)}to{transform:translateX(145vw)}}
.skyfx .drop{top:0;width:1.5px;border-radius:1px;background:linear-gradient(to bottom,rgba(70,92,140,0),var(--c));
  animation:skyfx-fall var(--d) linear var(--delay) infinite}
@keyframes skyfx-fall{from{transform:translate3d(0,-20vh,0) rotate(10deg)}to{transform:translate3d(-24vh,120vh,0) rotate(10deg)}}
.skyfx .flash{inset:0;background:#fff;opacity:0;animation:skyfx-flash 11s linear infinite}
@keyframes skyfx-flash{0%,58%,100%{opacity:0}59%{opacity:.42}60%{opacity:.06}61.5%{opacity:.32}64%{opacity:0}}
.skyfx .flake{top:0;border-radius:50%;background:#fff;box-shadow:0 0 3px rgba(100,122,168,.5);
  animation:skyfx-snow var(--d) linear var(--delay) infinite}
@keyframes skyfx-snow{0%{transform:translate(0,-6vh)}25%{transform:translate(var(--sway),24vh)}50%{transform:translate(0,54vh)}75%{transform:translate(calc(var(--sway)*-1),84vh)}100%{transform:translate(0,112vh)}}
.skyfx .mist{left:-40vw;width:180vw;border-radius:50%;background:radial-gradient(ellipse at center,rgba(255,255,255,.75),rgba(255,255,255,0) 70%);
  animation:skyfx-mist var(--d) ease-in-out var(--delay) infinite alternate}
@keyframes skyfx-mist{from{transform:translateX(-12vw)}to{transform:translateX(12vw)}}
.skyfx .haze{left:-5vw;right:-5vw;bottom:-6vh;height:48vh;background:linear-gradient(to top,rgba(255,176,104,.38),rgba(255,206,150,.12) 60%,transparent);
  filter:blur(6px);transform-origin:bottom;animation:skyfx-haze 5s ease-in-out infinite}
@keyframes skyfx-haze{0%,100%{opacity:.7;transform:scaleY(1) skewX(0)}50%{opacity:1;transform:scaleY(1.07) skewX(1.5deg)}}
@media (max-width:700px){.skyfx .moon{width:52px;height:52px;top:128px;right:18px}.skyfx .moon::after{top:26px;left:12px;width:11px;height:11px}}
@media (prefers-reduced-motion:reduce){.skyfx>*{animation:none!important}.skyfx .drop,.skyfx .flake,.skyfx .flash{display:none}}
`;

function ensureCss() {
  if (typeof document === 'undefined' || document.getElementById('skyfx-css')) return;
  const el = document.createElement('style');
  el.id = 'skyfx-css';
  el.textContent = CSS;
  document.head.appendChild(el);
}

const v = (vars: Record<string, string | number>, style: CSSProperties = {}) => ({ ...vars, ...style }) as CSSProperties;

export function SkyEffects({ sky }: SkyEffectsProps) {
  ensureCss();
  const fx = effectsFor(sky, 'web');
  return (
    <div className="skyfx" aria-hidden>
      {fx.horizon && <div className="horizon" style={v({ '--c': fx.horizon })} />}
      {fx.sun > 0 && <div className="sun" style={{ opacity: fx.sun }} />}
      {fx.sun > 0 && <div className="rays" style={{ opacity: fx.sun }} />}
      {Array.from({ length: fx.stars }, (_, i) => {
        const size = 1.2 + rand(i, 1) * 2.2;
        return (
          <div key={`s${i}`} className="star" style={v(
            { '--d': `${2.5 + rand(i, 2) * 4}s`, '--delay': `${-rand(i, 3) * 6}s`, '--lo': fx.starDim },
            { left: `${rand(i, 4) * 100}%`, top: `${rand(i, 5) * fx.starHeight}%`, width: size, height: size })} />
        );
      })}
      {fx.moon > 0 && <div className="moon" style={{ opacity: fx.moon }} />}
      {fx.mist.map((m, i) => (
        <div key={`m${i}`} className="mist" style={v({ '--d': `${m.d}s`, '--delay': `${-m.d * rand(i, 9)}s` }, { top: `${m.top}%`, height: `${m.h}vh`, opacity: m.o })} />
      ))}
      {fx.clouds.map((c, i) => (
        <div key={`c${i}`} className="cloud" style={v(
          { '--w': `${c.w}px`, '--c': fx.cloudColor, '--d': `${c.d}s`, '--delay': `${-c.d * c.phase}s` },
          { top: `${c.top}%`, width: c.w, height: c.w * 0.42, opacity: c.o })} />
      ))}
      {Array.from({ length: fx.drops }, (_, i) => (
        <div key={`r${i}`} className="drop" style={v(
          { '--d': `${0.55 + rand(i, 6) * 0.5}s`, '--delay': `${-rand(i, 7) * 2}s`, '--c': fx.dropColor },
          { left: `${rand(i, 8) * 125}%`, height: 40 + rand(i, 10) * 50 })} />
      ))}
      {Array.from({ length: fx.flakes }, (_, i) => {
        const size = 2.5 + rand(i, 11) * 4;
        return (
          <div key={`f${i}`} className="flake" style={v(
            { '--d': `${9 + rand(i, 12) * 9}s`, '--delay': `${-rand(i, 13) * 18}s`, '--sway': `${12 + rand(i, 14) * 30}px` },
            { left: `${rand(i, 15) * 100}%`, width: size, height: size, opacity: 0.65 + rand(i, 16) * 0.35 })} />
        );
      })}
      {fx.haze && <div className="haze" />}
      {fx.lightning && <div className="flash" />}
    </div>
  );
}
