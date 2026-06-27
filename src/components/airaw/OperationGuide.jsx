'use client';

import { useEffect, useState } from 'react';

const KEYS = ['up', 'left', 'down', 'right'];
const KEY_SEQUENCE = ['up', 'right', 'down', 'left', 'up', 'right'];

const ARROWS = { up: '↑', down: '↓', left: '←', right: '→' };

function ArrowKey({ direction, active }) {
    return (
        <div
            style={{
                width: 'clamp(36px,6vw,48px)',
                height: 'clamp(36px,6vw,48px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 10,
                border: '2px solid',
                borderColor: active ? '#ffffff' : 'rgba(255,255,255,0.35)',
                background: active ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)',
                boxShadow: active
                    ? '0 0 20px rgba(255,255,255,0.25), inset 0 -3px 0 rgba(0,0,0,0.4)'
                    : 'inset 0 -3px 0 rgba(0,0,0,0.3)',
                transform: active ? 'translateY(2px)' : 'translateY(0)',
                color: active ? '#ffffff' : 'rgba(255,255,255,0.5)',
                fontSize: 'clamp(16px,2.5vw,22px)',
                fontWeight: 700,
                transition: 'all 0.15s ease',
                userSelect: 'none',
            }}
        >
            {ARROWS[direction]}
        </div>
    );
}

function KeyboardSection() {
    const [activeKey, setActiveKey] = useState(null);
    const [seqIdx, setSeqIdx] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            const key = KEY_SEQUENCE[seqIdx % KEY_SEQUENCE.length];
            setActiveKey(key);
            setTimeout(() => setActiveKey(null), 280);
            setSeqIdx((i) => i + 1);
        }, 500);
        return () => clearInterval(interval);
    }, [seqIdx]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <ArrowKey direction="up" active={activeKey === 'up'} />
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                    <ArrowKey direction="left" active={activeKey === 'left'} />
                    <ArrowKey direction="down" active={activeKey === 'down'} />
                    <ArrowKey direction="right" active={activeKey === 'right'} />
                </div>
            </div>
            <div style={{ textAlign: 'center' }}>
                <p style={{ color: '#fff', fontSize: 15, fontWeight: 500, letterSpacing: '0.05em', margin: 0, fontFamily: "'Noto Sans SC', sans-serif" }}>
                    按方向键
                </p>
                <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12, letterSpacing: '0.06em', margin: '2px 0 0 0', fontFamily: "'Noto Sans SC', sans-serif" }}>
                    四处探索
                </p>
            </div>
        </div>
    );
}

function MouseSection() {
    const [dotPos, setDotPos] = useState({ x: 0, y: 0 });
    const [phase, setPhase] = useState(0);

    const POSITIONS = [
        { x: 14, y: -18 },
        { x: -16, y: 8 },
        { x: 20, y: 16 },
        { x: -8, y: -14 },
        { x: 14, y: -18 },
    ];

    useEffect(() => {
        const interval = setInterval(() => {
            setPhase((p) => {
                const next = (p + 1) % POSITIONS.length;
                setDotPos(POSITIONS[next]);
                return next;
            });
        }, 900);
        setDotPos(POSITIONS[0]);
        return () => clearInterval(interval);
    }, []);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <div style={{ position: 'relative', width: 64, height: 96 }}>
                {/* 移动光点 */}
                <div
                    style={{
                        position: 'absolute',
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.9)',
                        top: '50%',
                        left: '50%',
                        transform: `translate(calc(-50% + ${dotPos.x}px), calc(-50% + ${dotPos.y}px))`,
                        transition: 'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)',
                        boxShadow: '0 0 12px rgba(255,255,255,0.7)',
                        zIndex: 10,
                    }}
                />
                <svg viewBox="0 0 80 120" fill="none" style={{ width: '100%', height: '100%' }}>
                    <rect x="8" y="8" width="64" height="104" rx="32" stroke="white" strokeWidth="3.5" strokeOpacity="0.9" />
                    <line x1="40" y1="8" x2="40" y2="50" stroke="white" strokeWidth="2.5" strokeOpacity="0.6" />
                    <rect x="34" y="20" width="12" height="22" rx="6" fill="white" fillOpacity="0.8" />
                </svg>
            </div>
            <div style={{ textAlign: 'center' }}>
                <p style={{ color: '#fff', fontSize: 15, fontWeight: 500, letterSpacing: '0.05em', margin: 0, fontFamily: "'Noto Sans SC', sans-serif" }}>
                    移动鼠标
                </p>
                <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12, letterSpacing: '0.06em', margin: '2px 0 0 0', fontFamily: "'Noto Sans SC', sans-serif" }}>
                    更换视角
                </p>
            </div>
        </div>
    );
}

export default function OperationGuide() {
    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
            marginTop: 32,
        }}>
            {/* 标题 */}
            <p style={{
                color: 'rgba(255,255,255,0.35)',
                fontSize: 10,
                letterSpacing: '0.25em',
                textTransform: 'uppercase',
                margin: 0,
                fontFamily: "'Noto Sans SC', sans-serif",
            }}>
                操作指引
            </p>

            {/* 左右分区 */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 36 }}>
                <KeyboardSection />
                <div style={{ width: 1, alignSelf: 'stretch', background: 'rgba(255,255,255,0.08)' }} />
                <MouseSection />
            </div>
        </div>
    );
}
