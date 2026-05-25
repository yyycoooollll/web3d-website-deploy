'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { useState, useEffect } from 'react';

function DebugInfo() {
  const { gl, scene } = useThree();
  const [info, setInfo] = useState('');

  useEffect(() => {
    const debugInfo = `
WebGL: ${gl.capabilities.isWebGL2 ? 'WebGL2' : 'WebGL1'}
Max Texture Size: ${gl.capabilities.maxTextureSize}
Max Cube Map Size: ${gl.capabilities.maxCubeMapSize}
Scene objects: ${scene.children.length}
    `;
    setInfo(debugInfo);
    console.log('Debug Info:', debugInfo);
  }, [gl, scene]);

  return (
    <mesh position={[0, 0, 0]}>
      <boxGeometry args={[2, 2, 2]} />
      <meshStandardMaterial color={0x0000ff} wireframe={false} />
    </mesh>
  );
}

export default function TestSplatDebugPage() {
  return (
    <Canvas
      style={{
        width: '100%',
        height: '100%',
      }}
      gl={{
        powerPreference: 'high-performance',
        antialias: true,
        logarithmicDepthBuffer: true,
      }}
      onCreated={(state) => {
        console.log('✓ Canvas created');
        console.log('GL Renderer:', state.gl.constructor.name);
        console.log('GL Version:', state.gl.getParameter(state.gl.VERSION));
        console.log('GL Vendor:', state.gl.getParameter(state.gl.VENDOR));

        state.gl.autoClear = true;
        state.gl.shadowMap.enabled = true;
        state.gl.toneMapping = THREE.AgXToneMapping;
        state.scene.background = new THREE.Color(0.1, 0.1, 0.1);
      }}
    >
      <PerspectiveCamera makeDefault position={[5, 5, 5]} fov={50} near={0.1} far={2000} />
      <ambientLight intensity={1.2} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />

      <DebugInfo />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        autoRotate={false}
      />
    </Canvas>
  );
}
