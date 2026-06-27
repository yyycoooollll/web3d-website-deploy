'use client';

import React, { useRef, useState } from 'react';
import { Html } from '@react-three/drei';

const DocIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '60%', height: '60%' }}>
        <path d="M6 4h12v16H6z" />
        <path d="M9 8h6M9 12h6M9 16h4" />
    </svg>
);

const ShrineIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '60%', height: '60%' }}>
        <path d="M12 2L2 22h20L12 2z" />
        <path d="M12 22V16" />
        <rect x="9" y="12" width="6" height="4" rx="1" />
    </svg>
);

export default function SolidArticlePOI({ position, name = "文献记录", onClick, shape = 'diamond', icon }) {
    const [isHovered, setIsHovered] = useState(false);
    const isCircle = shape === 'circle';
    const clickedRef = useRef(false);

    const handleClick = (e) => {
        if (clickedRef.current) return;
        clickedRef.current = true;
        e.stopPropagation();
        onClick();
        setTimeout(() => { clickedRef.current = false; }, 500);
    };

    return (
        <Html position={position} center zIndexRange={[200, 100]} style={{ pointerEvents: 'auto' }}>
            <div
                onClick={handleClick}
                onPointerDown={handleClick}
                onPointerEnter={() => setIsHovered(true)}
                onPointerLeave={() => setIsHovered(false)}
                style={{
                    position: 'relative', display: 'flex', alignItems: 'center', cursor: 'pointer',
                    transform: isHovered ? 'scale(1.1)' : 'scale(1)',
                    transition: 'transform 0.3s ease',
                    pointerEvents: 'auto',
                    userSelect: 'none',
                }}
            >
                {/* 实心外框：菱形或圆形 */}
                <div style={{
                    width: '28px', height: '28px',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid rgba(255, 255, 255, 1)',
                    transform: isCircle ? 'none' : 'rotate(45deg)',
                    borderRadius: isCircle ? '50%' : '0',
                    display: 'flex', justifyContent: 'center', alignItems: 'center',
                    boxShadow: isHovered ? '0 0 15px rgba(255,255,255,0.5)' : 'none',
                    transition: 'box-shadow 0.3s ease'
                }}>
                    {/* 内部图标 (菱形需反向旋转) */}
                    <div style={{
                        transform: isCircle ? 'none' : 'rotate(-45deg)',
                        width: '100%', height: '100%',
                        display: 'flex', justifyContent: 'center', alignItems: 'center'
                    }}>
                        {icon || <DocIcon />}
                    </div>
                </div>

                {/* 侧边引线与文字 */}
                <div style={{ display: 'flex', alignItems: 'center', marginLeft: '15px' }}>
                    <div style={{ width: '20px', height: '1px', backgroundColor: 'rgba(255, 255, 255, 0.9)' }} />
                    <div style={{
                        padding: '4px 10px', color: '#000', fontSize: 'clamp(10px,1.3vw,14px)', letterSpacing: '2px',
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        whiteSpace: 'nowrap', fontWeight: 'bold'
                    }}>
                        {name}
                    </div>
                </div>
            </div>
        </Html>
    );
}

export { DocIcon, ShrineIcon };
