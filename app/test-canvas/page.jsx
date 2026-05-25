'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

export default function TestCanvasGeometry() {
  return (
    <Canvas
      style={{
        width: '100%',
        height: '100%',
      }}
      gl={{
        powerPreference: 'high-performance',
        antialias: true,
      }}
      onCreated={(state) => {
        console.log('✓ Canvas created');
        state.gl.autoClear = true;
        state.gl.shadowMap.enabled = true;
        state.gl.toneMapping = THREE.AgXToneMapping;
        state.scene.background = new THREE.Color(0.1, 0.1, 0.1);
      }}
    >
      <PerspectiveCamera makeDefault position={[5, 5, 5]} fov={50} near={0.1} far={2000} />
      <ambientLight intensity={1.2} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />

      {/* 测试用简单几何体 */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[2, 2, 2]} />
        <meshStandardMaterial color={0xff0000} />
      </mesh>

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        autoRotate={false}
      />
    </Canvas>
  );
}
