'use client';

import React, { useEffect, useRef } from 'react';
import CardReader from '@/components/airaw/CardReader';

export default function MagazineReader({ onClose }) {
    const ignoreClickRef = useRef(true);

    useEffect(() => {
        ignoreClickRef.current = true;
        const timer = setTimeout(() => { ignoreClickRef.current = false; }, 300);
        return () => clearTimeout(timer);
    }, []);

    const handleBackdropClick = () => {
        if (ignoreClickRef.current) return;
        onClose();
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
            backgroundColor: 'rgba(15, 15, 15, 0.85)', backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            zIndex: 99999, opacity: 1, animation: 'fadeIn 0.5s ease',
            pointerEvents: 'auto',
        }}>
            <div style={{ position: 'absolute', inset: 0 }} onClick={handleBackdropClick} />

            {/* 关闭按钮 */}
            <div onClick={onClose} style={{
                position: 'absolute', top: '16px', right: '16px', cursor: 'pointer', zIndex: 10,
                width: '36px', height: '36px', display: 'flex', justifyContent: 'center', alignItems: 'center',
                opacity: 0.75, transition: 'opacity 0.2s, background-color 0.2s',
                borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.06)',
            }} onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.12)'; }} onMouseLeave={(e) => { e.currentTarget.style.opacity = '0.75'; e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)'; }}>
                <svg viewBox="0 0 24 24" stroke="#fff" strokeWidth="1.5" fill="none" style={{ width: '18px', height: '18px' }}><path d="M18 6L6 18M6 6l12 12" /></svg>
            </div>

            {/* 卡牌阅读器（原有灰色毛玻璃背景不变） */}
            <CardReader />

            <style>
                {'@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }'}
            </style>
        </div>
    );
}
