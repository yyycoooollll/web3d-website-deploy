'use client';

import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';

// 从 GLB 场景中提取所有点云顶点数据
function buildPointCloudData(rootScene) {
    const positions = [];
    const colors = [];
    const tempVector = new THREE.Vector3();
    const tempColor = new THREE.Color();

    rootScene.updateMatrixWorld(true);

    rootScene.traverse((node) => {
        if (!node.isPoints || !node.geometry) return;

        const positionAttribute = node.geometry.attributes.position;
        if (!positionAttribute) return;

        const colorAttribute = node.geometry.attributes.color;
        const nodeColor = node.material && node.material.color ? node.material.color : null;

        for (let index = 0; index < positionAttribute.count; index += 1) {
            tempVector.fromBufferAttribute(positionAttribute, index).applyMatrix4(node.matrixWorld);
            positions.push(tempVector.x, tempVector.y, tempVector.z);

            if (colorAttribute) {
                tempColor.fromBufferAttribute(colorAttribute, index);
                colors.push(tempColor.r, tempColor.g, tempColor.b);
            } else if (nodeColor) {
                colors.push(nodeColor.r, nodeColor.g, nodeColor.b);
            } else {
                colors.push(0.95, 0.93, 0.88);
            }
        }
    });

    return {
        positions: new Float32Array(positions),
        colors: new Float32Array(colors),
    };
}

export default function HeadParticleBackground({
    modelPos = [-1.01, -0.382, -0.746],
    modelRot = [-1.4403, -1.76, 4.9256],
    modelScale = 0.2,
    isStarted = false,
}) {
    const { scene } = useGLTF('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/head.glb');
    const groupRef = useRef();
    const hasAnimated = useRef(false);

    // 点击后 GSAP 平滑动画模型
    useEffect(() => {
        if (!isStarted || !groupRef.current) return;
        if (hasAnimated.current) return;
        hasAnimated.current = true;

        const tl = gsap.timeline();

        tl.to(groupRef.current.position, {
            x: -1.36,
            duration: 2.5,
            ease: 'power2.inOut',
        }, 0);

        tl.to(groupRef.current.rotation, {
            x: -0.7903,
            z: 5.2256,
            duration: 2.5,
            ease: 'power2.inOut',
        }, 0);
    }, [isStarted]);
    const pointsRef = useRef();
    const materialRef = useRef();

    const pointCloudData = useMemo(() => buildPointCloudData(scene), [scene]);

    const geometry = useMemo(() => {
        const bufferGeometry = new THREE.BufferGeometry();
        if (pointCloudData.positions.length > 0) {
            bufferGeometry.setAttribute('position', new THREE.BufferAttribute(pointCloudData.positions, 3));
            bufferGeometry.setAttribute('color', new THREE.BufferAttribute(pointCloudData.colors, 3));
        }
        return bufferGeometry;
    }, [pointCloudData]);

    // 复用 door.glb 的自定义 ShaderMaterial（uProgress 固定为 1.0，仅保留微呼吸 + 圆形软边）
    const material = useMemo(() => {
        return new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.NormalBlending,
            vertexColors: true,
            uniforms: {
                uProgress: { value: 1.0 },
                uTime: { value: 0.0 },
            },
            vertexShader: `
        uniform float uProgress;
        uniform float uTime;
        varying vec3 vColor;

        float hash(vec3 p) {
          return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
        }

        void main() {
          #ifdef USE_COLOR
            vColor = color;
          #else
            vColor = vec3(1.0);
          #endif

          float n1 = hash(position);
          float n2 = hash(position + vec3(1.0, 3.0, 5.0));
          float n3 = hash(position + vec3(7.0, 11.0, 13.0));

          vec3 subtleBreathing = vec3(
              sin(uTime * 1.2 + n1 * 20.0),
              cos(uTime * 1.4 + n2 * 20.0),
              sin(uTime * 1.0 + n3 * 20.0)
          ) * 0.02;

          vec3 finalPos = position + subtleBreathing;

          vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float baseSize = 8.0;
          float randomScale = n1 * 0.8 + 0.2;
          gl_PointSize = (baseSize * randomScale) / -mvPosition.z;
        }
      `,
            fragmentShader: `
        varying vec3 vColor;

        void main() {
          vec2 pt = gl_PointCoord - vec2(0.5);
          float dist = length(pt);

          if (dist > 0.5) discard;

          float alpha = smoothstep(0.5, 0.1, dist);
          vec3 boosted = vColor * 2.0;
          gl_FragColor = vec4(boosted, alpha * 0.9);
        }
      `,
            depthTest: false,
        });
    }, []);

    // 驱动呼吸动画的 uTime
    useFrame((state) => {
        if (materialRef.current) {
            materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
        }
    });

    // 保持 material 引用
    materialRef.current = material;

    return (
        <group
            ref={groupRef}
            position={modelPos}
            rotation={modelRot}
            scale={[modelScale, modelScale, modelScale]}
        >
            <points
                ref={pointsRef}
                geometry={geometry}
                material={material}
                frustumCulled={false}
            />
        </group>
    );
}

useGLTF.preload('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/head.glb');

