'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export default function EnterButton({ onClick, label = 'Enter', size = 110 }) {
    const [clicked, setClicked] = useState(false);
    const [ripples, setRipples] = useState([]);
    const [isHovered, setIsHovered] = useState(false);

    const handleClick = useCallback(() => {
        if (clicked) return;
        const id = Date.now();
        setRipples((prev) => [...prev, { id }]);
        setTimeout(() => setRipples((prev) => prev.filter((r) => r.id !== id)), 1200);
        setClicked(true);
        // 延迟触发实际操作，让竖线生长动画有时间播放
        setTimeout(() => {
            if (onClick) onClick();
        }, 900);
    }, [clicked, onClick]);

    const fontSize = size * 0.2;

    return (
        <div className="relative flex flex-col items-center select-none">
            {/* Ripple rings */}
            <AnimatePresence>
                {ripples.map((r) => (
                    <motion.div
                        key={r.id}
                        className="pointer-events-none absolute rounded-full border border-white/40"
                        style={{
                            width: size, height: size,
                            top: size / 2, left: '50%',
                            translateX: '-50%', translateY: '-50%',
                        }}
                        initial={{ scale: 1, opacity: 0.5 }}
                        animate={{ scale: 5, opacity: 0 }}
                        transition={{ duration: 1.0, ease: [0.2, 0.6, 0.4, 1] }}
                    />
                ))}
            </AnimatePresence>

            {/* Circle button */}
            <motion.button
                onClick={handleClick}
                onHoverStart={() => setIsHovered(true)}
                onHoverEnd={() => setIsHovered(false)}
                disabled={clicked}
                className="relative rounded-full flex items-center justify-center cursor-pointer"
                style={{ width: size, height: size, border: 'none', outline: 'none', background: 'transparent' }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 160, damping: 20 }}
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.93 }}
            >
                <motion.div
                    className="absolute inset-0 rounded-full"
                    animate={
                        isHovered
                            ? { backgroundColor: '#ffffff', boxShadow: '0 0 48px 8px rgba(255,255,255,0.22)' }
                            : { backgroundColor: '#D9D9D9', boxShadow: '0 0 0px 0px rgba(255,255,255,0)' }
                    }
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                />

                {/* Idle pulse rings */}
                {!clicked && (
                    <motion.div
                        className="absolute inset-0 rounded-full border border-white/25"
                        animate={{ scale: [1, 1.55], opacity: [0.5, 0] }}
                        transition={{ repeat: Infinity, duration: 2.6, ease: 'easeOut' }}
                    />
                )}
                {!clicked && (
                    <motion.div
                        className="absolute inset-0 rounded-full border border-white/12"
                        animate={{ scale: [1, 1.9], opacity: [0.35, 0] }}
                        transition={{ repeat: Infinity, duration: 2.6, ease: 'easeOut', delay: 0.75 }}
                    />
                )}

                <motion.span
                    className="relative z-10 text-black leading-none"
                    style={{ fontFamily: "'Holtwood One SC', serif", fontSize }}
                    animate={isHovered ? { letterSpacing: '0.1em', fontSize: fontSize * 0.9 } : { letterSpacing: '0.04em', fontSize }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                >
                    {label}
                </motion.span>
            </motion.button>

            {/* Bottom line — 点击后向下生长，营造"进入"的沉入感 */}
            <div style={{ height: size * 2.08, overflow: 'hidden' }}>
                <motion.div
                    className="w-px bg-white/80 origin-top mx-auto"
                    style={{ height: size * 2.08 }}
                    initial={{ scaleY: 0 }}
                    animate={clicked ? { scaleY: 1 } : { scaleY: 0 }}
                    transition={{ duration: 2.2, ease: [0.12, 0.8, 0.25, 1] }}
                />
            </div>
        </div>
    );
}
