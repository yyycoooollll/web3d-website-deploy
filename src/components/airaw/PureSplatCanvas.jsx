'use client'

import { Canvas } from '@react-three/fiber'
import { Splat, OrbitControls, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'

export default function PureSplatCanvas() {
    return (
        <div style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}>
            <Canvas
                style={{ width: '100%', height: '100%', display: 'block' }}
                gl={{ powerPreference: 'high-performance', antialias: true }}
                onCreated={(state) => {
                    console.log('✓ Canvas created - Pure Splat Test')
                    state.gl.autoClear = true
                    state.gl.shadowMap.enabled = true
                    state.gl.toneMapping = THREE.AgXToneMapping
                    state.scene.background = new THREE.Color(0, 0, 0)
                }}
            >
                <PerspectiveCamera makeDefault position={[0, 1.55, 8.8]} fov={50} near={0.1} far={2000} />
                <ambientLight intensity={1.2} />
                <pointLight position={[10, 10, 10]} intensity={0.8} />

                <Splat
                    src="https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/hometown.splat"
                    position={[0, 0, 0]}
                    scale={1}
                    onLoad={() => console.log('✓ Splat loaded')}
                    onError={(e) => console.error('✗ Splat error:', e)}
                />

                <OrbitControls makeDefault enableDamping dampingFactor={0.08} autoRotate={false} />
            </Canvas>
        </div>
    )
}
