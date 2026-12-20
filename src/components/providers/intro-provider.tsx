'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BrandMark } from '@/components/shared/brand-logo';

const SESSION_KEY = 'mf_intro_seen';
const INTRO_DURATION_MS = 2200;

interface IntroContextValue {
  replayIntro: () => void;
  isPlaying: boolean;
}

const IntroContext = React.createContext<IntroContextValue>({
  replayIntro: () => {},
  isPlaying: false,
});

export function useIntro() {
  return React.useContext(IntroContext);
}

export function IntroProvider({ children }: { children: React.ReactNode }) {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = React.useState(false);
  const [runKey, setRunKey] = React.useState(0);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const startIntro = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setRunKey((k) => k + 1);
    setVisible(true);
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore storage restrictions
    }
    timerRef.current = setTimeout(
      () => setVisible(false),
      prefersReduced ? 650 : INTRO_DURATION_MS,
    );
  }, [prefersReduced]);

  const dismiss = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setVisible(false);
  }, []);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const value = React.useMemo(
    () => ({ replayIntro: startIntro, isPlaying: visible }),
    [startIntro, visible],
  );

  return (
    <IntroContext.Provider value={value}>
      {children}
      <TextileSplash
        visible={visible}
        runKey={runKey}
        onSkip={dismiss}
      />
    </IntroContext.Provider>
  );
}

function TextileSplash({
  visible,
  runKey,
  onSkip,
}: {
  visible: boolean;
  runKey: number;
  onSkip: () => void;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={`splash-${runKey}`}
          initial={{ y: 0, opacity: 1 }}
          animate={{ y: 0, opacity: 1 }}
          exit={
            prefersReduced
              ? { opacity: 0, transition: { duration: 0.25 } }
              : {
                  y: '-100%',
                  opacity: 0.96,
                  transition: {
                    duration: 0.52,
                    ease: [0.76, 0, 0.24, 1],
                  },
                }
          }
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#070B14] px-6 text-white select-none"
          aria-label="MerchFlow AI textile intro reveal"
        >
          {/* Subtle Ambient Radial Depth */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(99,102,241,0.22) 0%, rgba(14,165,233,0.08) 38%, rgba(7,11,20,0) 70%)',
            }}
          />

          {/* Animated Warp & Weft Textile Loom Threads */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 720"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
          >
            {/* Horizontal Weft Threads */}
            {[110, 210, 310, 410, 510, 610].map((y, idx) => (
              <motion.line
                key={`weft-${y}`}
                x1="0"
                y1={y}
                x2="1200"
                y2={y}
                stroke={
                  idx % 3 === 0
                    ? '#6366F1'
                    : idx % 3 === 1
                      ? '#22D3EE'
                      : '#F59E0B'
                }
                strokeOpacity={idx % 3 === 2 ? 0.22 : 0.28}
                strokeWidth="1"
                strokeDasharray={idx % 2 === 0 ? 'none' : '5 7'}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  duration: 0.85,
                  delay: idx * 0.055,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            ))}

            {/* Vertical Warp Threads */}
            {[160, 320, 480, 600, 720, 880, 1040].map((x, idx) => (
              <motion.line
                key={`warp-${x}`}
                x1={x}
                y1="0"
                x2={x}
                y2="720"
                stroke={
                  idx % 3 === 0
                    ? '#6366F1'
                    : idx % 3 === 1
                      ? '#F59E0B'
                      : '#22D3EE'
                }
                strokeOpacity={idx === 3 ? 0.34 : 0.18}
                strokeWidth="1"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  duration: 0.85,
                  delay: 0.08 + idx * 0.045,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            ))}
          </svg>

          {/* Center Garment Blueprint Wireframe + Brand Reveal */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="relative flex size-44 items-center justify-center sm:size-48">
              <svg
                viewBox="0 0 220 220"
                fill="none"
                className="h-full w-full"
                aria-hidden="true"
              >
                {/* Blueprint Outer Frame Ring */}
                <motion.rect
                  x="16"
                  y="16"
                  width="188"
                  height="188"
                  rx="24"
                  stroke="#6366F1"
                  strokeOpacity="0.4"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />

                {/* Garment Polo Silhouette Stitch Reveal */}
                <motion.path
                  d="M84 44 L62 51 L26 92 L46 118 L64 102 L64 184 L156 184 L156 102 L174 118 L194 92 L158 51 L136 44"
                  stroke="#A5B4FC"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    duration: 1.05,
                    delay: 0.15,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />

                {/* Rib Collar & Placket Stitch */}
                <motion.path
                  d="M84 44 Q110 56 136 44 M84 44 L76 62 L110 70 L144 62 L136 44 M104 70 L104 114 L116 114 L116 70"
                  stroke="#22D3EE"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.75, delay: 0.45, ease: 'easeOut' }}
                />

                {/* Gold Measurement Crosshair Accent */}
                <motion.path
                  d="M64 134 L156 134 M168 44 L168 184"
                  stroke="#F59E0B"
                  strokeOpacity="0.85"
                  strokeWidth="1.15"
                  strokeDasharray="3 3"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.65, delay: 0.65, ease: 'easeOut' }}
                />
              </svg>

              {/* Center Bespoke Interwoven Loom Emblem */}
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  duration: 0.45,
                  delay: 0.55,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute flex items-center justify-center rounded-2xl shadow-[0_0_34px_rgba(99,102,241,0.65)]"
              >
                <BrandMark size={48} />
              </motion.div>
            </div>

            {/* Wordmark & Subtitle */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.68, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 space-y-2"
            >
              <div className="flex items-center justify-center gap-2">
                <span className="text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  Merch
                  <span className="bg-gradient-to-r from-[#A5B4FC] to-[#38BDF8] bg-clip-text text-transparent">
                    Flow
                  </span>
                </span>
                <span className="rounded-md border border-[#818CF8]/40 bg-gradient-to-r from-[#6366F1]/25 to-[#22D3EE]/20 px-2 py-0.5 font-mono text-xs font-semibold text-[#C7D2FE]">
                  AI
                </span>
              </div>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#94A3B8]">
                Autonomous RMG Engine · Zero AI Arithmetic
              </p>
            </motion.div>

            {/* Sleek Thread Progress Bar */}
            <div className="mt-6 h-[2px] w-48 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: prefersReduced ? 0.4 : 1.75,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformOrigin: '0% 50%' }}
                className="h-full w-full bg-gradient-to-r from-[#6366F1] via-[#22D3EE] to-[#F59E0B]"
              />
            </div>
          </div>

          {/* Skip Button */}
          <button
            type="button"
            onClick={onSkip}
            className="absolute right-5 bottom-5 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[11px] text-[#94A3B8] transition-colors hover:border-white/30 hover:text-white cursor-pointer"
          >
            Skip Intro →
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
