'use client';

import { useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import { getPOIIcon } from './POIIcons';

export default function InteractivePOI({ id, name, position, camTargetPos, camTargetRot, artifact, onArrive, colorIndex = 0 }) {
  const { camera } = useThree();
  const isAnimating = useRef(false);
  const [isHovered, setIsHovered] = useState(false);

  // 莫兰迪色系：6 个低饱和度柔和底色
  const morandiColors = [
    'rgba(188, 170, 150, 0.9)',
    'rgba(160, 180, 170, 0.9)',
    'rgba(175, 165, 180, 0.9)',
    'rgba(190, 175, 160, 0.9)',
    'rgba(165, 185, 175, 0.9)',
    'rgba(180, 160, 170, 0.9)',
  ];
  const bgColor = morandiColors[colorIndex % morandiColors.length];

  const handleClick = (e) => {
    e.stopPropagation();
    if (isAnimating.current) return;

    // 播放点击音效
    if (window.__clickSfx) {
      window.__clickSfx.currentTime = 0;
      window.__clickSfx.play().catch(() => { });
    }

    isAnimating.current = true;

    const savedPos = camera.position.clone();
    const savedRot = camera.rotation.clone();

    const tl = gsap.timeline({
      onComplete: () => {
        isAnimating.current = false;
        if (onArrive) onArrive(artifact, savedPos, savedRot);
      },
    });

    tl.to(camera.position, {
      x: camTargetPos[0], y: camTargetPos[1], z: camTargetPos[2],
      duration: 2.0, ease: 'power2.inOut',
    }, 0);

    tl.to(camera.rotation, {
      x: THREE.MathUtils.degToRad(camTargetRot[0]),
      y: THREE.MathUtils.degToRad(camTargetRot[1]),
      z: THREE.MathUtils.degToRad(camTargetRot[2]),
      duration: 2.0, ease: 'power2.inOut',
    }, 0);
  };

  return (
    <Html position={position} center zIndexRange={[100, 0]} pointerEvents="auto">
      <div
        onClick={handleClick}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          cursor: 'pointer',
          transform: isHovered ? 'scale(1.1)' : 'scale(1)',
          opacity: isHovered ? 1 : 0.6,
          transition: 'all 0.3s ease',
        }}
      >
        <div style={{
          width: '42px',
          height: '42px',
          border: '1px solid rgba(255, 255, 255, 0.8)',
          transform: 'rotate(45deg)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: isHovered ? 'rgba(255,255,255,0.15)' : bgColor,
          transition: 'background-color 0.3s ease',
          boxSizing: 'border-box',
        }}>
          <div style={{
            transform: 'rotate(-45deg)',
            width: '100%',
            height: '100%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
            {getPOIIcon(id)}
          </div>
        </div>
      </div>
    </Html>
  );
}
