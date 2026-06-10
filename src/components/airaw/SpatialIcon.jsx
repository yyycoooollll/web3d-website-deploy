'use client';

import { useState } from 'react';
import { Html } from '@react-three/drei';

/**
 * SpatialIcon - 具有空间景深感的 POI 图标组件
 *
 * 核心架构：隐形 3D 碰撞盒 + 纯视觉 HTML 层
 * - 3D sphere mesh 负责接收射线交互（PointerLockControls 下准星瞄准点击）
 * - Html 层仅负责视觉渲染，pointerEvents: 'none' 避免遮挡射线
 *
 * @param {[number, number, number]} position - 3D 世界坐标位置
 * @param {() => void} onClick - 点击回调
 * @param {boolean} isRead - 是否为已读状态（降低透明度）
 */
export default function SpatialIcon({ position, onClick, isRead = false }) {
    const [hovered, setHovered] = useState(false);

    return (
        <group position={position}>
            {/* 1. 隐形 3D 碰撞盒：代替 HTML 接收鼠标/准星事件 */}
            <mesh
                onClick={(e) => {
                    e.stopPropagation();
                    console.log('[SpatialIcon] 碰撞盒被点击！');
                    onClick();
                }}
                onPointerDown={(e) => {
                    e.stopPropagation();
                    console.log('[SpatialIcon] 碰撞盒 pointerDown！');
                    onClick();
                }}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
            >
                <sphereGeometry args={[2.0, 16, 16]} />
                <meshBasicMaterial visible={false} />
            </mesh>

            {/* 2. 纯视觉 HTML 渲染层：萤火虫 / 记忆星火特效 */}
            <Html center distanceFactor={8} zIndexRange={[100, 0]} style={{ pointerEvents: 'none' }}>
                <style>{`
                    @keyframes fireflyPulse {
                        0% {
                            transform: scale(0.85);
                            opacity: 0.6;
                            box-shadow: 0 0 15px rgba(255, 210, 120, 0.3), 0 0 30px rgba(255, 210, 120, 0.1);
                        }
                        100% {
                            transform: scale(1.15);
                            opacity: 1;
                            box-shadow: 0 0 25px rgba(255, 210, 120, 0.8), 0 0 60px rgba(255, 210, 120, 0.4);
                        }
                    }
                `}</style>

                <div
                    style={{
                        width: '45px',
                        height: '45px',
                        borderRadius: '50%',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        background:
                            'radial-gradient(circle, rgba(255,240,200,0.95) 0%, rgba(255,210,120,0.5) 40%, rgba(0,0,0,0) 70%)',
                        animation: hovered ? 'none' : 'fireflyPulse 1.8s infinite alternate ease-in-out',
                        transform: hovered ? 'scale(1.4)' : 'scale(1)',
                        boxShadow: hovered
                            ? '0 0 40px rgba(255, 210, 120, 1), 0 0 80px rgba(255, 210, 120, 0.6)'
                            : 'none',
                        transition:
                            'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.4s ease',
                        opacity: isRead ? 0.2 : 1,
                    }}
                >
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="rgba(255,255,255,0.9)"
                        style={{
                            transform: hovered ? 'rotate(90deg)' : 'rotate(0deg)',
                            transition: 'transform 0.6s ease',
                        }}
                    >
                        <path d="M12 0C12 0 12 10 24 12C24 12 12 14 12 24C12 24 12 14 0 12C12 12 12 10 12 0Z" />
                    </svg>
                </div>
            </Html>
        </group>
    );
}
