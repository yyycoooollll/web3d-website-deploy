import * as THREE from 'three';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';

export default function MemoryDust({ progress }) {
  const pointsRef = useRef();
  // 生成 10万个随机分布在包围盒内的点
  const particles = useMemo(() => {
    const positions = new Float32Array(100000 * 3);
    const colors = new Float32Array(100000 * 3);
    const colorPalette = [
      new THREE.Color('#4a5d23'),
      new THREE.Color('#dcd3b6'),
      new THREE.Color('#8b7355'),
    ];
    for (let i = 0; i < 100000; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 8.0;
      positions[i * 3 + 1] = (Math.random() - 0.2) * 4.0;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 6.0;
      const c = colorPalette[Math.floor(Math.random() * colorPalette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    return { positions, colors };
  }, []);

  useFrame((state) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = state.clock.elapsedTime * 0.05;
      pointsRef.current.material.size = Math.max(0.0, (1.0 - progress) * 0.05);
      pointsRef.current.material.opacity = Math.max(0.0, 1.0 - progress * 1.5);
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={100000} array={particles.positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={100000} array={particles.colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.05} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}
