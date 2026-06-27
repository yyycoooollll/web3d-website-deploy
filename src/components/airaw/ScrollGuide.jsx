'use client';

import { useEffect, useRef, useState } from 'react';

export default function ScrollGuide() {
    const [wheelY, setWheelY] = useState(0);
    const [trails, setTrails] = useState([]);
    const animRef = useRef(null);
    const frameRef = useRef(0);

    useEffect(() => {
        let start = null;

        const animate = (ts) => {
            if (!start) start = ts;
            const elapsed = ts - start;
            const duration = 1400;
            const t = Math.min(elapsed / duration, 1);
            const eased = Math.sin(t * Math.PI);
            const newY = eased * 10;

            setWheelY(newY);

            frameRef.current++;
            if (frameRef.current % 5 === 0) {
                setTrails((prev) => [newY, ...prev.slice(0, 4)]);
            }

            if (t < 1) {
                animRef.current = requestAnimationFrame(animate);
            } else {
                start = null;
                frameRef.current = 0;
                setTrails([]);
                setTimeout(() => {
                    animRef.current = requestAnimationFrame(animate);
                }, 600);
            }
        };

        animRef.current = requestAnimationFrame(animate);
        return () => {
            if (animRef.current) cancelAnimationFrame(animRef.current);
        };
    }, []);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <svg
                viewBox="0 0 60 100"
                width="48"
                height="80"
                fill="none"
                style={{ overflow: 'visible' }}
            >
                {/* Mouse body */}
                <rect x="1" y="1" width="58" height="88" rx="29" stroke="white" strokeWidth="1.5" opacity="0.9" />
                {/* Center divider */}
                <line x1="30" y1="1" x2="30" y2="38" stroke="white" strokeWidth="1" opacity="0.3" />
                {/* Wheel trails */}
                {trails.map((ty, i) => (
                    <rect key={i} x="25" y={30 + ty - 7} width="10" height="14" rx="5" fill="white" opacity={(1 - i / trails.length) * 0.1} />
                ))}
                {/* Scroll wheel */}
                <rect x="25" y={30 + wheelY - 7} width="10" height="14" rx="5" fill="white" opacity="0.9" />
                {/* Down arrows */}
                {[0, 1].map((i) => {
                    const baseY = 104 + i * 10;
                    return (
                        <path
                            key={i}
                            d={`M24 ${baseY} L30 ${baseY + 6} L36 ${baseY}`}
                            stroke="white"
                            strokeWidth="1.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                            opacity={0.6 - i * 0.25}
                        />
                    );
                })}
            </svg>

            <span style={{
                fontFamily: 'monospace',
                fontSize: 'clamp(8px,1vw,11px)',
                letterSpacing: '0.2em',
                color: 'rgba(255,255,255,0.35)',
                textTransform: 'uppercase',
            }}>
                Scroll
            </span>
        </div>
    );
}
