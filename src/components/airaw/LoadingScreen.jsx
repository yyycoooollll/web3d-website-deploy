'use client';

import { useEffect, useRef, useState } from 'react';

// ── Box-Muller 高斯随机 ──
function gaussian() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function buildParticles(maxRadius, count) {
    const particles = [];
    for (let i = 0; i < count; i++) {
        const r = Math.abs(gaussian()) * maxRadius * 0.44;
        const clampedR = Math.min(r, maxRadius * 0.98);
        const norm = clampedR / maxRadius;
        const scatterMult = 1.4 + Math.random() * 1.8;
        particles.push({
            angle: Math.random() * Math.PI * 2,
            baseRadius: clampedR,
            scatterRadius: Math.min(clampedR * scatterMult, maxRadius * 1.8),
            phase: Math.random() * Math.PI * 2,
            driftPhase: Math.random() * Math.PI * 2,
            size: (1 - norm * 0.55) * (Math.random() * 1.1 + 0.35),
            baseOpacity: Math.pow(1 - norm, 0.65),
        });
    }
    return particles;
}

function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

export default function LoadingScreen({ progress, onComplete }) {
    const canvasRef = useRef(null);
    const particlesRef = useRef([]);
    const animRef = useRef(0);
    const progressRef = useRef(0);
    const burstRef = useRef(0);
    const [done, setDone] = useState(false);

    // 监听 progress 到 100% 时触发 burst → done
    useEffect(() => {
        progressRef.current = progress;
        if (progress >= 100 && !done) {
            const timer = setTimeout(() => {
                setDone(true);
                if (onComplete) setTimeout(onComplete, 900);
            }, 1400);
            return () => clearTimeout(timer);
        }
    }, [progress, done, onComplete]);

    // Canvas 粒子动画循环
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: false });

        const init = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            const maxRadius = Math.min(canvas.width, canvas.height) * 0.26;
            particlesRef.current = buildParticles(maxRadius, 6500);
        };

        init();
        window.addEventListener('resize', init);

        const startTime = performance.now();
        let burstStart = -1;

        const draw = (now) => {
            const t = (now - startTime) / 1000;
            const w = canvas.width;
            const h = canvas.height;
            const cx = w / 2;
            const cy = h / 2;
            const maxRadius = Math.min(w, h) * 0.26;

            const rawProgress = Math.min(progressRef.current, 100) / 100;
            const p = easeInOut(rawProgress);

            if (rawProgress >= 1 && burstStart < 0) burstStart = t;
            const burstT = burstStart >= 0 ? Math.min((t - burstStart) / 1.2, 1) : 0;
            burstRef.current = burstT;

            const chaos = (1 - p) * 0.18;
            const rotSpeed = 0.18 - p * 0.155;
            const breathAmp = 0.03 + p * 0.08;
            const breath =
                1 +
                breathAmp * Math.sin(t * 0.62) +
                (breathAmp * 0.32) * Math.sin(t * 1.73 + 0.8) +
                (breathAmp * 0.13) * Math.sin(t * 3.41 + 1.5);
            const rotation = t * rotSpeed;

            const burstScale = burstT < 0.5
                ? 1 + burstT * 0.6
                : 1 + (1 - burstT) * 0.6 * (1 - (burstT - 0.5) * 2);

            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, w, h);

            const particles = particlesRef.current;

            for (let i = 0; i < particles.length; i++) {
                const pc = particles[i];
                const radius = pc.scatterRadius + (pc.baseRadius - pc.scatterRadius) * p;
                const jitter = chaos * Math.sin(t * 3.8 + pc.driftPhase * 4.1 + pc.phase);
                const driftAngle = 0.018 * Math.sin(t * 0.38 + pc.driftPhase);
                const shimmerAmp = 0.02 + p * 0.045;
                const shimmer =
                    1 +
                    shimmerAmp * Math.sin(t * 2.1 + pc.phase) +
                    shimmerAmp * 0.5 * Math.sin(t * 0.55 + pc.driftPhase);
                const angle = pc.angle + rotation + driftAngle + jitter;
                const r = radius * breath * shimmer * (burstT > 0 ? burstScale : 1);
                const x = cx + Math.cos(angle) * r;
                const y = cy + Math.sin(angle) * r * 0.96;

                const baseAlpha = pc.baseOpacity * (0.25 + p * 0.75);
                const breathOp = 0.78 + 0.22 * Math.sin(t * 0.62 + Math.PI);
                const flickerAmp = 0.35 - p * 0.25;
                const flicker = (1 - flickerAmp) + flickerAmp * Math.sin(t * 5.1 + pc.phase * 1.9);
                const burstAlpha = burstT > 0
                    ? burstT < 0.3 ? 1 + burstT * 2 : 1 + (1 - burstT) * 0.6
                    : 1;
                const alpha = Math.min(1, baseAlpha * breathOp * flicker * burstAlpha);
                if (alpha < 0.015) continue;

                ctx.beginPath();
                ctx.arc(x, y, pc.size, 0, 6.2832);
                ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
                ctx.fill();
            }

            // 中心光晕
            const glowIntensity = (0.06 + p * 0.18) * (1 + Math.sin(t * 0.62) * 0.07);
            const glowBurst = burstT > 0 ? 1 + Math.sin(burstT * Math.PI) * 1.4 : 1;
            const gR = maxRadius * (0.25 + p * 0.2) * breath * (burstT > 0 ? burstScale : 1);
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, gR);
            g.addColorStop(0, `rgba(255,255,255,${Math.min(1, glowIntensity * glowBurst).toFixed(3)})`);
            g.addColorStop(0.22, `rgba(255,255,255,${(glowIntensity * 0.28 * glowBurst).toFixed(3)})`);
            g.addColorStop(0.6, 'rgba(255,255,255,0.01)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);

            animRef.current = requestAnimationFrame(draw);
        };

        animRef.current = requestAnimationFrame(draw);

        return () => {
            cancelAnimationFrame(animRef.current);
            window.removeEventListener('resize', init);
        };
    }, []);

    const pct = Math.min(Math.round(progress), 100);

    return (
        <div className="fixed inset-0 z-[99999] bg-black overflow-hidden" style={{ fontFamily: "'Inter', sans-serif" }}>
            <canvas ref={canvasRef} className="absolute inset-0" />

            {/* 底部进度条 */}
            <div
                className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 z-10"
                style={{
                    bottom: '12%',
                    opacity: done ? 0 : 1,
                    transition: 'opacity 0.8s ease-out',
                }}
            >
                <div className="w-40 h-px" style={{ background: 'rgba(255,255,255,0.07)' }}>
                    <div
                        style={{
                            height: '100%',
                            width: `${pct}%`,
                            background: 'rgba(255,255,255,0.35)',
                            transition: 'width 0.35s ease-out',
                            boxShadow: '0 0 8px rgba(255,255,255,0.18)',
                        }}
                    />
                </div>

                <div className="flex items-center gap-3">
                    <span style={{
                        color: 'rgba(255,255,255,0.22)',
                        fontSize: '10px',
                        letterSpacing: '0.35em',
                        textTransform: 'uppercase',
                        fontWeight: 300,
                    }}>
                        Loading
                    </span>
                    <span style={{
                        color: 'rgba(255,255,255,0.18)',
                        fontSize: '10px',
                        letterSpacing: '0.08em',
                        fontWeight: 300,
                        minWidth: '2.5ch',
                        textAlign: 'right',
                    }}>
                        {pct}%
                    </span>
                </div>
            </div>
        </div>
    );
}
