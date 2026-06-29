'use client';

import { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import ActionHint from '@/components/airaw/ActionHint';

// === Canvas API 动态生成 128px 径向渐变柔光贴图 ===
const generateGlowTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d');

    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.9)');
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.4)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
};

const glowTexture = generateGlowTexture();

/**
 * StarfirePOI — 3D 自发光星火球体 POI
 *
 * 4000 粒子完美球体分布，128px 柔光贴图，AdditiveBlending + 巨大光晕。
 */
export default function StarfirePOI({ position, onClick, isRead = false }) {
    const pointsRef = useRef(null);
    const [hovered, setHovered] = useState(false);

    // 4000 粒子：useMemo 锁定，卸载重建也不变
    const { numParticles, positions, colors } = useMemo(() => {
        const n = 4000;
        const pos = new Float32Array(n * 3);
        const col = new Float32Array(n * 3);
        const baseColor = new THREE.Color(255 / 255, 210 / 255, 120 / 255);

        for (let i = 0; i < n; i++) {
            let x, y, z;
            do {
                x = Math.random() * 2 - 1;
                y = Math.random() * 2 - 1;
                z = Math.random() * 2 - 1;
            } while (x * x + y * y + z * z > 1);

            const r = Math.pow(Math.random(), 1 / 3) * (0.25 + Math.random() * 0.05);
            pos.set([x * r, y * r, z * r], i * 3);
            col.set([baseColor.r, baseColor.g, baseColor.b], i * 3);
        }

        return { numParticles: n, positions: pos, colors: col };
    }, []);

    // 电影级呼吸律动 + 巨大光晕
    useFrame((state) => {
        if (!pointsRef.current) return;

        const pulse = 1.0 + Math.sin(state.clock.elapsedTime * 2.0) * 0.2;
        const mat = pointsRef.current.material;

        if (isRead) {
            const baseIntensity = 0.2;
            const finalIntensity = baseIntensity * (pulse * 0.5 + 0.5);
            mat.opacity = finalIntensity;
            mat.size = finalIntensity * 0.4;
        } else {
            mat.opacity = pulse;
            mat.size = pulse * 0.2;

            if (hovered) {
                pointsRef.current.scale.set(1.4, 1.4, 1.4);
                mat.opacity = pulse * 1.5;
                mat.size = pulse * 0.4;
            } else {
                pointsRef.current.scale.set(1.0, 1.0, 1.0);
                mat.size = pulse * 0.2;
            }
        }
    });

    return (
        <group position={position}>
            {/* 隐形碰撞盒 */}
            <mesh
                onClick={(e) => {
                    e.stopPropagation();
                    console.log('[StarfirePOI] 碰撞盒被点击！');
                    if (document.pointerLockElement) {
                        document.exitPointerLock();
                    }
                    const enterSfx = new Audio('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/audio/enter1.mp3');
                    enterSfx.volume = 0.8;
                    enterSfx.play().catch(() => { });
                    onClick();
                }}
                onPointerDown={(e) => {
                    e.stopPropagation();
                    console.log('[StarfirePOI] 碰撞盒 pointerDown！');
                    if (document.pointerLockElement) {
                        document.exitPointerLock();
                    }
                    const enterSfx = new Audio('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/audio/enter1.mp3');
                    enterSfx.volume = 0.8;
                    enterSfx.play().catch(() => { });
                    onClick();
                }}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
            >
                <sphereGeometry args={[0.5, 16, 16]} />
                <meshBasicMaterial visible={false} />
            </mesh>

            {/* 3D 粒子星火 */}
            <points ref={pointsRef}>
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        count={numParticles}
                        array={positions}
                        itemSize={3}
                    />
                    <bufferAttribute
                        attach="attributes-color"
                        count={numParticles}
                        array={colors}
                        itemSize={3}
                    />
                </bufferGeometry>
                <pointsMaterial
                    vertexColors
                    sizeAttenuation
                    depthWrite={false}
                    transparent
                    blending={THREE.AdditiveBlending}
                    map={glowTexture}
                />
            </points>

            {/* Hover 交互提示 */}
            {hovered && (
              <Html center position={[0, 1.2, 0]} style={{ pointerEvents: 'none' }}>
                <ActionHint text="点击交互" />
              </Html>
            )}
        </group>
    );
}
