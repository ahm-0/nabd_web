/* أصوات لمس ناعمة للتطبيق (WebAudio، بلا ملفات). تُفعَّل افتراضياً ويمكن إيقافها من الإعدادات. */
(() => {
  'use strict';
  const KEY = 'nabd_sound';
  const on = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
  let ac = null, last = 0;
  const ctx = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
  /* نغمة قصيرة: تردد، مدة، حجم، نوع */
  function tone(f, d, v, type, when, f2) {
    const a = ctx(); if (!a) return; const t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.02);
  }
  const SND = {
    tap: () => tone(620, 0.05, 0.05, 'sine', 0, 420),
    nav: () => { tone(740, 0.06, 0.05, 'sine', 0, 560); },
    soft: () => tone(520, 0.04, 0.035, 'sine'),
    on: () => { tone(520, 0.07, 0.05); tone(780, 0.09, 0.05, 'sine', 0.06); },
    off: () => { tone(620, 0.07, 0.045); tone(400, 0.09, 0.045, 'sine', 0.06); },
    success: () => { tone(523, 0.1, 0.06); tone(659, 0.1, 0.06, 'sine', 0.09); tone(784, 0.16, 0.06, 'sine', 0.18); },
    error: () => { tone(220, 0.16, 0.06, 'triangle', 0, 170); },
    notify: () => { tone(880, 0.1, 0.05); tone(1175, 0.16, 0.05, 'sine', 0.1); }
  };
  const play = n => { if (!on()) return; const now = Date.now(); if (now - last < 45) return; last = now; try { (SND[n] || SND.tap)(); } catch { /* تجاهل */ } };
  window.nabdSound = { play, enabled: on, set(v) { try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* تجاهل */ } if (v) SND.on(); } };
  const SEL = 'a[href],button,[role=button],[role=tab],.nx-tile,.bottom-link,label.switch,summary,select';
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button) return;
    const el = e.target.closest && e.target.closest(SEL); if (!el || el.disabled || el.closest('[data-nosound]') || el.type === 'range') return;
    if (el.matches('.bottom-link,.bottom-nav a,[role=tab]')) play('nav'); else if (el.matches('.en-opt,.en-node,.en-go,.en-spk,.en-mic,.en-tw')) return; else play('tap');
  }, { passive: true, capture: true });
  document.addEventListener('change', e => { const t = e.target; if (t && t.matches && t.matches('input[type=checkbox],input[type=radio]') && t.id !== 'nabdSoundSwitch') play(t.checked ? 'on' : 'off'); }, true);
})();
