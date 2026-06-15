'use client';

import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import gsap from 'gsap';

export default function CameraController({ isStarted }) {
    const { camera } = useThree();
    const hasAnimated = useRef(false);

    useEffect(() => {
        if (!isStarted) {
            // 初始静止参数
            camera.position.set(-1.4, -0.2, 0.45);
            camera.rotation.set(0, -0.3, 0.2);
            camera.fov = 70;
            camera.zoom = 1.4;
            camera.updateProjectionMatrix();
            hasAnimated.current = false;
            return;
        }

        if (hasAnimated.current) return;
        hasAnimated.current = true;

        // GSAP 平滑运镜：fov + zoom 变化
        const tl = gsap.timeline();

        tl.to(camera, {
            fov: 66,
            duration: 2.5,
            ease: 'power2.inOut',
            onUpdate: () => camera.updateProjectionMatrix(),
        }, 0);

        tl.to(camera, {
            zoom: 2.7,
            duration: 2.5,
            ease: 'power2.inOut',
            onUpdate: () => camera.updateProjectionMatrix(),
        }, 0);
    }, [isStarted, camera]);

    return null;
}
