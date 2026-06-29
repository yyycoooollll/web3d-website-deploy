'use client'

import { Canvas } from '@react-three/fiber'
import { Splat, OrbitControls, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { Suspense } from 'react'

function SplatTest() {
  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 1.55, 8.8]} fov={50} near={0.1} far={2000} />
      <ambientLight intensity={1.2} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />

      <Suspense fallback={<LoadingUI />}>
        <Splat
          src="https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/hometown.splat"
          position={[0, 0, 0]}
          scale={1}
          onLoad={() => {
            console.log('✓ Splat loaded successfully')
          }}
          onError={(error) => {
            console.error('✗ Splat load error:', error)
          }}
        />
      </Suspense>

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        autoRotate={false}
      />
    </>
  )
}

function LoadingUI() {
  return (
    <mesh position={[0, 0, 0]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={0x0000ff} />
    </mesh>
  )
}

export default function SplatMinimalCanvas() {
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
        console.log('✓ Canvas created')
        state.gl.autoClear = true
        state.gl.shadowMap.enabled = true
        state.gl.toneMapping = THREE.AgXToneMapping
        state.scene.background = new THREE.Color(0.1, 0.1, 0.1)
      }}
    >
      <SplatTest />
    </Canvas>
  )
}
