'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { useState, useEffect, useRef } from 'react';
import { Splat, Loader, Scene as GSplatScene } from 'gsplat';

function GSplatViewer() {
  const { scene, camera } = useThree();
  const splatRef = useRef(null);
  const gsplatSceneRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        console.log('Starting to load splat with gsplat Loader...');
        const url = '/models/hometown.splat';

        // 创建 gsplat Scene
        const gsplatScene = new GSplatScene();
        gsplatSceneRef.current = gsplatScene;

        // 使用 gsplat Loader 加载
        const splat = await Loader.LoadAsync(url, gsplatScene, (progress) => {
          console.log(`Loading progress: ${(progress * 100).toFixed(0)}%`);
        });

        if (splat) {
          console.log('✓ Splat loaded successfully:', splat);
          scene.add(splat);
          splatRef.current = splat;
        } else {
          console.error('✗ Loader returned null');
        }
      } catch (error) {
        console.error('✗ Failed to load splat:', error);
        console.error('Error stack:', error.stack);
      }
    })();

    return () => {
      if (splatRef.current && scene) {
        scene.remove(splatRef.current);
      }
    };
  }, [scene]);

  useFrame(() => {
    // gsplat Splat objects might need updates, but typically they auto-update
  });

  return null;
}

export default function TestGSplatPage() {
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
      camera={{
        position: [0, 1.55, 8.8],
        fov: 50,
        near: 0.1,
        far: 2000,
      }}
      onCreated={(state) => {
        console.log('✓ Canvas created with gsplat setup');
        state.gl.autoClear = true;
        state.gl.shadowMap.enabled = true;
        state.gl.toneMapping = THREE.AgXToneMapping;
        state.scene.background = new THREE.Color(0.1, 0.1, 0.1);
      }}
    >
      <ambientLight intensity={1.2} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />

      <GSplatViewer />

      <OrbitControls
        enableDamping
        dampingFactor={0.08}
        autoRotate={false}
        enableZoom={true}
        minDistance={4.5}
        maxDistance={18}
      />
    </Canvas>
  );
}
