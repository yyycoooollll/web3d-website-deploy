import * as THREE from 'three';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';

export default function MemoryDust({ progressRef }) {
    const pointsRef = useRef();
    const particles = useMemo(() => {
        const particleCount = 120000; // 稍微增加一点数量，保证中心极致的密集度
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const colorPalette = [new THREE.Color('#4a5d23'), new THREE.Color('#dcd3b6'), new THREE.Color('#8b7355')];

        // Box-Muller 变换：将均匀随机数转化为高斯正态分布随机数
        const gaussianRandom = () => {
            let u = 0, v = 0;
            while (u === 0) u = Math.random(); // 避免 log(0)
            while (v === 0) v = Math.random();
            return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
        };

        for (let i = 0; i < particleCount; i++) {
            // 利用高斯分布生成坐标，乘数代表该轴的“扩散标准差”
            // X 轴给 5.0，让它更宽，完全包裹整个场景
            // Y 轴给 1.5，让它相对扁平（符合地面和建筑的特征）
            // Z 轴给 3.5，保证前后的景深感
            let x = gaussianRandom() * 5.0;
            let y = gaussianRandom() * 1.5;
            let z = gaussianRandom() * 3.5;

            positions[i * 3] = x;
            // 加上一点基础偏移，如果你的老屋模型中心不在绝对 0 点，可以在这里微调
            positions[i * 3 + 1] = y + 0.5;
            positions[i * 3 + 2] = z;

            // 随机分配颜色
            const c = colorPalette[Math.floor(Math.random() * colorPalette.length)];
            colors[i * 3] = c.r;
            colors[i * 3 + 1] = c.g;
            colors[i * 3 + 2] = c.b;
        }
        return { positions, colors, count: particleCount };
    }, []);

    useFrame((state) => {
        if (pointsRef.current) {
            pointsRef.current.rotation.y = state.clock.elapsedTime * 0.05;
            const progress = progressRef ? progressRef.current : 0.0;
            pointsRef.current.material.size = Math.max(0.0, (1.0 - progress) * 0.05);
            pointsRef.current.material.opacity = Math.max(0.0, 1.0 - progress * 1.5);
        }
    });

    return (
        <points ref={pointsRef} frustumCulled={false}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" count={particles.count} array={particles.positions} itemSize={3} />
                <bufferAttribute attach="attributes-color" count={particles.count} array={particles.colors} itemSize={3} />
            </bufferGeometry>
            <pointsMaterial size={0.05} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </points>
    );
}
