'use client';

import { useEffect } from 'react';
import { motion, useAnimation } from 'motion/react';
import { Html } from '@react-three/drei';

const lineVariants = (delay) => ({
    idle: { scaleX: 1, opacity: 0.75, transition: { duration: 0.4, ease: 'easeOut' } },
    burst: {
        scaleX: [1, 1.12, 0.88, 1],
        opacity: [0.75, 1, 0.6, 0.75],
        transition: { duration: 0.55, delay, ease: 'easeInOut' },
    },
});

const rollVariants = (dir, delay) => ({
    idle: { x: 0, transition: { duration: 0.5, ease: 'easeOut' } },
    burst: {
        x: [0, dir * 3, dir * -1, 0],
        transition: { duration: 0.55, delay, ease: 'easeInOut' },
    },
});

const glowVariants = {
    idle: { opacity: 0, scale: 0.85, transition: { duration: 0.5 } },
    burst: {
        opacity: [0, 0.55, 0],
        scale: [0.85, 1.15, 1.4],
        transition: { duration: 0.7, ease: 'easeOut' },
    },
};

const pinVariants = {
    idle: { y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
    burst: {
        y: [0, -6, 2, 0],
        transition: { duration: 0.55, ease: 'easeInOut' },
    },
};

const dotVariants = (delay) => ({
    idle: { scale: 1, opacity: 0.3, transition: { duration: 0.4 } },
    burst: {
        scale: [1, 2.2, 0.8, 1],
        opacity: [0.3, 0.9, 0.2, 0.3],
        transition: { duration: 0.6, delay, ease: 'easeInOut' },
    },
});

export default function ScripturePOI({ position, burst = false, onBurstComplete }) {
    const controls = useAnimation();

    useEffect(() => {
        if (!burst) return;
        (async () => {
            await controls.start('burst');
            await controls.start('idle');
            if (onBurstComplete) onBurstComplete();
        })();
    }, [burst, controls, onBurstComplete]);

    return (
        <Html position={position} center zIndexRange={[200, 100]} style={{ pointerEvents: 'none' }}>
            <motion.svg
                viewBox="0 0 120 130"
                width="80"
                height="87"
                xmlns="http://www.w3.org/2000/svg"
                animate={controls}
                initial="idle"
                variants={pinVariants}
                style={{ display: 'block' }}
            >
                <defs>
                    <radialGradient id="badgeGrad_sc" cx="42%" cy="36%" r="65%">
                        <stop offset="0%" stopColor="#3a3a3a" />
                        <stop offset="100%" stopColor="#0a0a0a" />
                    </radialGradient>
                    <radialGradient id="glowRad_sc" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                        <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                    </radialGradient>
                    <filter id="shadow_sc" x="-25%" y="-20%" width="150%" height="165%">
                        <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#000000" floodOpacity="0.38" />
                    </filter>
                    <clipPath id="circleClip_sc">
                        <circle cx="60" cy="57" r="50" />
                    </clipPath>
                </defs>

                {/* Pin tail */}
                <path d="M60 107 L52 93 Q60 99 68 93 Z" fill="#0a0a0a" filter="url(#shadow_sc)" />

                {/* Badge circle */}
                <circle cx="60" cy="57" r="50" fill="url(#badgeGrad_sc)" filter="url(#shadow_sc)" />

                {/* Thin outer ring */}
                <circle cx="60" cy="57" r="44.5" fill="none" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.2" />

                {/* Burst glow overlay */}
                <motion.circle
                    cx="60" cy="57" r="42"
                    fill="url(#glowRad_sc)"
                    clipPath="url(#circleClip_sc)"
                    variants={glowVariants}
                    animate={controls}
                    initial="idle"
                    style={{ pointerEvents: 'none' }}
                />

                {/* Left scroll roll */}
                <motion.g variants={rollVariants(-1, 0.04)} animate={controls} initial="idle">
                    <ellipse cx="31" cy="57" rx="5.5" ry="18" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.5" />
                    <ellipse cx="31" cy="39" rx="5.5" ry="2.2" fill="#ffffff" fillOpacity="0.18" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.5" />
                    <ellipse cx="31" cy="75" rx="5.5" ry="2.2" fill="#ffffff" fillOpacity="0.18" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.5" />
                    <ellipse cx="28.5" cy="57" rx="2" ry="17" fill="#000000" fillOpacity="0.25" />
                </motion.g>

                {/* Right scroll roll */}
                <motion.g variants={rollVariants(1, 0.04)} animate={controls} initial="idle">
                    <ellipse cx="89" cy="57" rx="5.5" ry="18" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.5" />
                    <ellipse cx="89" cy="39" rx="5.5" ry="2.2" fill="#ffffff" fillOpacity="0.18" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.5" />
                    <ellipse cx="89" cy="75" rx="5.5" ry="2.2" fill="#ffffff" fillOpacity="0.18" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.5" />
                    <ellipse cx="91.5" cy="57" rx="2" ry="17" fill="#000000" fillOpacity="0.25" />
                </motion.g>

                {/* Parchment surface */}
                <path d="M31 39 Q60 34 89 39 L89 75 Q60 80 31 75 Z" fill="#ffffff" fillOpacity="0.06" stroke="#ffffff" strokeWidth="0.4" strokeOpacity="0.3" />

                {/* Scripture lines */}
                <motion.line x1="40" y1="46" x2="80" y2="46" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round"
                    variants={lineVariants(0.08)} animate={controls} initial="idle" style={{ transformOrigin: '60px 46px' }} />
                <motion.line x1="44" y1="51" x2="76" y2="51" stroke="#ffffff" strokeWidth="0.85" strokeLinecap="round"
                    variants={lineVariants(0.13)} animate={controls} initial="idle" style={{ transformOrigin: '60px 51px' }} />
                <motion.line x1="40" y1="56" x2="80" y2="56" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round"
                    variants={lineVariants(0.06)} animate={controls} initial="idle" style={{ transformOrigin: '60px 56px' }} />
                <motion.line x1="44" y1="61" x2="74" y2="61" stroke="#ffffff" strokeWidth="0.85" strokeLinecap="round"
                    variants={lineVariants(0.15)} animate={controls} initial="idle" style={{ transformOrigin: '60px 61px' }} />
                <motion.line x1="40" y1="66" x2="80" y2="66" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round"
                    variants={lineVariants(0.1)} animate={controls} initial="idle" style={{ transformOrigin: '60px 66px' }} />

                {/* Central dot */}
                <motion.circle cx="60" cy="56" r="1.8" fill="#ffffff"
                    variants={{
                        idle: { scale: 1, opacity: 0.9 },
                        burst: { scale: [1, 2.5, 1], opacity: [0.9, 1, 0.9], transition: { duration: 0.5 } },
                    }}
                    animate={controls} initial="idle" style={{ transformOrigin: '60px 56px' }}
                />

                {/* Cardinal dots */}
                <motion.circle cx="60" cy="20" r="1.3" fill="#ffffff" variants={dotVariants(0)} animate={controls} initial="idle" style={{ transformOrigin: '60px 20px' }} />
                <motion.circle cx="60" cy="94" r="1.3" fill="#ffffff" variants={dotVariants(0.05)} animate={controls} initial="idle" style={{ transformOrigin: '60px 94px' }} />
                <motion.circle cx="18" cy="57" r="1.3" fill="#ffffff" variants={dotVariants(0.02)} animate={controls} initial="idle" style={{ transformOrigin: '18px 57px' }} />
                <motion.circle cx="102" cy="57" r="1.3" fill="#ffffff" variants={dotVariants(0.03)} animate={controls} initial="idle" style={{ transformOrigin: '102px 57px' }} />
            </motion.svg>
        </Html>
    );
}
