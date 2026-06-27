'use client';

import React, { useEffect, useState } from 'react';
import { TOTAL_MILESTONES } from '@/data/milestones';

export default function ExplorationProgress({ unlockedNodes }) {
    const [displayedPercent, setDisplayedPercent] = useState(0);
    const targetPercent = Math.min(100, Math.round((unlockedNodes.length / TOTAL_MILESTONES) * 100));

    useEffect(() => {
        if (displayedPercent === targetPercent) return;
        const step = targetPercent > displayedPercent ? 1 : -1;
        const timer = setTimeout(() => setDisplayedPercent((prev) => prev + step), 25);
        return () => clearTimeout(timer);
    }, [displayedPercent, targetPercent]);

    const isComplete = targetPercent === 100;

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
            width: 'clamp(140px, 30vw, 200px)',
            pointerEvents: 'none',
        }}>
            <div style={{
                color: isComplete ? '#4ade80' : 'rgba(255, 255, 255, 0.65)',
                fontSize: 'clamp(8px,1vw,11px)',
                letterSpacing: '3px',
                fontFamily: 'monospace',
                transition: 'color 0.5s ease',
            }}>
                {isComplete ? 'COMPLETE' : 'PROGRESS'} {displayedPercent}%
            </div>
            <div style={{
                width: '100%',
                height: '1.5px',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                position: 'relative',
            }}>
                <div style={{
                    position: 'absolute', top: 0, left: 0, height: '100%',
                    width: `${targetPercent}%`,
                    backgroundColor: isComplete ? '#4ade80' : 'rgba(255, 255, 255, 0.6)',
                    boxShadow: isComplete ? '0 0 6px #4ade80' : 'none',
                    transition: 'width 0.8s cubic-bezier(0.25, 1, 0.5, 1), background-color 0.5s ease',
                }} />
            </div>
        </div>
    );
}
