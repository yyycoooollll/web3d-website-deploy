'use client';

import { useEffect } from 'react';
import gsap from 'gsap';

export default function IdleReset({ timeoutMs = 120000, onReset }) {
    useEffect(() => {
        let timeoutId;

        const triggerReset = () => {
            console.log('[IdleReset] 触发软重启，清理内存与状态...');
            gsap.globalTimeline.clear();
            if (onReset) onReset();
        };

        const resetTimer = () => {
            if (timeoutId) clearTimeout(timeoutId);
            timeoutId = setTimeout(triggerReset, timeoutMs);
        };

        const activeEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel'];

        activeEvents.forEach((eventType) =>
            window.addEventListener(eventType, resetTimer, { passive: true })
        );
        resetTimer();

        return () => {
            if (timeoutId) clearTimeout(timeoutId);
            activeEvents.forEach((eventType) =>
                window.removeEventListener(eventType, resetTimer)
            );
        };
    }, [timeoutMs, onReset]);

    return null;
}
