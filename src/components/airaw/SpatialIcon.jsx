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
          onClick();
        }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[0.4, 16, 16]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      {/* 2. 纯视觉 HTML 渲染层：剥夺所有鼠标交互 */}
      <Html center distanceFactor={8} zIndexRange={[100, 0]} style={{ pointerEvents: 'none' }}>
        <div
          style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            backgroundColor: 'rgba(150, 150, 150, 0.4)',
            backdropFilter: 'blur(4px)',
            border: '2px solid rgba(255, 255, 255, 0.2)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            transition: 'all 0.3s ease',
            opacity: isRead ? 0.5 : 1,
            transform: hovered ? 'scale(1.2)' : 'scale(1)',
            boxShadow: hovered
              ? '0 0 25px rgba(255,255,255,0.8)'
              : '0 0 15px rgba(0,0,0,0.5)',
          }}
        >
          {/* 引号 SVG 图标 */}
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: 'rgba(255,255,255,0.8)' }}
          >
            <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z" />
            <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" />
          </svg>
        </div>
      </Html>
    </group>
  );
}
