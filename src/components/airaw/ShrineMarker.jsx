'use client';

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Html } from '@react-three/drei';

export default function ShrineMarker({ position, burst = false, onBurstComplete }) {
    const [pulseKey, setPulseKey] = useState(0);
    const [active, setActive] = useState(false);

    useEffect(() => {
        if (!burst) return;
        setPulseKey((k) => k + 1);
        setActive(true);
        const timer = setTimeout(() => {
            setActive(false);
            if (onBurstComplete) onBurstComplete();
        }, 900);
        return () => clearTimeout(timer);
    }, [burst, onBurstComplete]);

    return (
        <Html position={position} center zIndexRange={[200, 100]} style={{ pointerEvents: 'none' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <svg
                    width="80"
                    height="80"
                    viewBox="0 0 200 200"
                    fill="none"
                    style={{ overflow: 'visible', display: 'block' }}
                >
                    {/* Pulse rings */}
                    {active && (
                        <g key={pulseKey}>
                            <motion.circle cx="100" cy="100" fill="none" stroke="#1C1C1E" strokeWidth="1.2"
                                initial={{ r: 82, opacity: 0.55 }}
                                animate={{ r: 118, opacity: 0 }}
                                transition={{ duration: 0.85, ease: 'easeOut' }} />
                            <motion.circle cx="100" cy="100" fill="none" stroke="#BF8A30" strokeWidth="0.8"
                                initial={{ r: 82, opacity: 0.35 }}
                                animate={{ r: 130, opacity: 0 }}
                                transition={{ duration: 1.05, ease: 'easeOut', delay: 0.08 }} />
                        </g>
                    )}

                    {/* Badge background */}
                    <circle cx="100" cy="100" r="82" fill="white" />

                    {/* Outer border */}
                    <circle cx="100" cy="100" r="82" stroke="#1C1C1E" strokeWidth="1.6" />

                    {/* Inner decorative ring */}
                    <circle cx="100" cy="100" r="75" stroke="#1C1C1E" strokeWidth="0.5" opacity="0.18" />

                    {/* Shrine — three-tier platform */}
                    <rect x="46" y="140" width="108" height="9" rx="2" fill="#1C1C1E" />
                    <rect x="60" y="128" width="80" height="12" rx="2" fill="#1C1C1E" />
                    <rect x="72" y="116" width="56" height="12" rx="2" fill="#1C1C1E" />

                    {/* Incense stem */}
                    <rect x="98.2" y="89" width="3.6" height="27" rx="1.8" fill="#1C1C1E" />

                    {/* Flame */}
                    <motion.g
                        style={{ transformOrigin: '100px 89px' }}
                        animate={active ? {
                            scaleY: [1, 1.22, 0.88, 1.18, 0.94, 1],
                            scaleX: [1, 0.86, 1.08, 0.9, 1.05, 1],
                        } : {}}
                        transition={{ duration: 0.72, ease: 'easeInOut' }}
                    >
                        <path d="M100 55 C92 66 87 78 91.5 87 C94 91 106 91 108.5 87 C113 78 108 66 100 55Z" fill="#BF8A30" />
                        <path d="M100 64 C97 70 95.5 77 98 83 C98.8 85 101.2 85 102 83 C104.5 77 103 70 100 64Z" fill="#F2CE6E" opacity="0.85" />
                    </motion.g>

                    {/* Cardinal dots */}
                    <circle cx="100" cy="20" r="2.2" fill="#1C1C1E" opacity="0.18" />
                    <circle cx="180" cy="100" r="2.2" fill="#1C1C1E" opacity="0.18" />
                    <circle cx="100" cy="180" r="2.2" fill="#1C1C1E" opacity="0.18" />
                    <circle cx="20" cy="100" r="2.2" fill="#1C1C1E" opacity="0.18" />
                </svg>

                {/* Label */}
                <span style={{
                    fontFamily: "'Noto Serif SC', serif",
                    fontSize: 'clamp(8px,1vw,11px)',
                    letterSpacing: '0.22em',
                    color: '#1C1C1E',
                    opacity: 0.45,
                }}>
                    神　坛
                </span>
            </div>
        </Html>
    );
}
