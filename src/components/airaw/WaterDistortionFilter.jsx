'use client';

import { useThree, useFrame } from '@react-three/fiber';
import { useFBO } from '@react-three/drei';
import * as THREE from 'three';
import { useEffect, useRef } from 'react';

/**
 * WaterDistortionFilter - FBO 离屏渲染 + UV 扭曲后处理
 * 
 * 架构：
 * 1. useFBO 创建离屏 RenderTarget
 * 2. renderPriority=0 在主场景渲染前：将当前 canvas 复制到 RenderTarget
 * 3. 手动渲染后处理平面（使用 RenderTarget 纹理 + 法线贴图扭曲）
 */
export default function WaterDistortionFilter() {
    const { gl, scene, camera, size } = useThree();

    // Step 1: 创建离屏 RenderTarget
    const renderTarget = useFBO(size.width, size.height, {
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
    });

    const postSceneRef = useRef(null);
    const postCameraRef = useRef(null);
    const meshRef = useRef(null);
    const materialRef = useRef(null);
    const timeRef = useRef(0);
    const textureLoaderRef = useRef(new THREE.TextureLoader());
    const normalTextureRef = useRef(null);
    const backupCanvasRef = useRef(null);

    useEffect(() => {
        // Step 2: 创建独立的后处理场景
        const postScene = new THREE.Scene();
        postSceneRef.current = postScene;

        // 创建正交投影摄像机
        const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
        postCamera.position.z = 1;
        postCameraRef.current = postCamera;

        // Step 3: 加载法线贴图
        const loadNormalTexture = () => {
            textureLoaderRef.current.load(
                'https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/texture/water_normal.jpg',
                (loadedTexture) => {
                    loadedTexture.wrapS = THREE.RepeatWrapping;
                    loadedTexture.wrapT = THREE.RepeatWrapping;
                    normalTextureRef.current = loadedTexture;
                    createDistortionMesh(loadedTexture);
                    console.log('✓ water_normal.jpg loaded');
                },
                undefined,
                (error) => {
                    console.warn('Failed to load water_normal.jpg, using fallback', error);
                    const fallbackTexture = generateFallbackNormalTexture();
                    normalTextureRef.current = fallbackTexture;
                    createDistortionMesh(fallbackTexture);
                }
            );
        };

        const generateFallbackNormalTexture = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;

            const ctx = canvas.getContext('2d');
            const imageData = ctx.createImageData(256, 256);
            const data = imageData.data;

            for (let i = 0; i < 256; i++) {
                for (let j = 0; j < 256; j++) {
                    const idx = (j * 256 + i) * 4;
                    const u = i / 256;
                    const v = j / 256;

                    const wave1 = Math.sin(u * Math.PI * 8) * 0.5 + 0.5;
                    const wave2 = Math.sin(v * Math.PI * 6) * 0.5 + 0.5;

                    data[idx] = Math.floor(wave1 * 255);
                    data[idx + 1] = Math.floor(wave2 * 255);
                    data[idx + 2] = 128;
                    data[idx + 3] = 255;
                }
            }

            ctx.putImageData(imageData, 0, 0);
            const texture = new THREE.CanvasTexture(canvas);
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            return texture;
        };

        const createDistortionMesh = (normalTexture) => {
            // 全屏四边形
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array([
                -1, 1, 0, -1, -1, 0, 1, 1, 0, 1, -1, 0,
            ]);
            const uvs = new Float32Array([0, 1, 0, 0, 1, 1, 1, 0]);

            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
            geometry.setIndex(new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 1, 3, 2]), 1));

            // 核心 Shader：用法线贴图扭曲 UV 采样 tDiffuse
            const material = new THREE.ShaderMaterial({
                uniforms: {
                    tDiffuse: { value: renderTarget.texture },
                    tNormal: { value: normalTexture },
                    uTime: { value: 0 },
                    uDistortionStrength: { value: 0.05 },
                },
                vertexShader: `
          varying vec2 vUv;

          void main() {
            vUv = uv;
            gl_Position = vec4(position, 1.0);
          }
        `,
                fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform sampler2D tNormal;
          uniform float uTime;
          uniform float uDistortionStrength;

          varying vec2 vUv;

          void main() {
            // 法线贴图随时间流动
            vec2 normalUv = vUv + vec2(uTime * 0.1, uTime * 0.15);

            // 采样法线贴图
            vec3 normalColor = texture2D(tNormal, normalUv).rgb;

            // 映射到 [-1, 1] 范围
            vec2 distortion = (normalColor.rg * 2.0 - 1.0) * uDistortionStrength;

            // ★ 核心：用扭曲的 UV 采样 tDiffuse
            vec2 distortedUv = vUv + distortion;

            // 采样扭曲后的场景颜色
            vec4 finalColor = texture2D(tDiffuse, distortedUv);

            gl_FragColor = finalColor;
          }
        `,
                transparent: false,
                depthWrite: false,
                depthTest: false,
            });

            materialRef.current = material;

            const mesh = new THREE.Mesh(geometry, material);
            postScene.add(mesh);
            meshRef.current = mesh;

            console.log('✓ WaterDistortionFilter: FBO + UV Distortion ready');
        };

        loadNormalTexture();

        return () => {
            if (postSceneRef.current) postSceneRef.current.clear();
            if (meshRef.current?.geometry) meshRef.current.geometry.dispose();
            if (materialRef.current) materialRef.current.dispose();
            if (normalTextureRef.current) normalTextureRef.current.dispose();
        };
    }, [renderTarget]);

    // Step 4: renderPriority=-1 在所有场景渲染后执行：复制结果到 RenderTarget，然后渲染后处理
    useFrame(
        ({ gl: glContext }) => {
            if (!renderTarget || !postSceneRef.current || !postCameraRef.current || !materialRef.current) {
                return;
            }

            // 第1步：将当前 canvas（已被 RTF 渲染好的主场景）复制到 RenderTarget
            glContext.setRenderTarget(renderTarget);
            glContext.copyFramebufferToTexture(
                new THREE.Vector2(0, 0),
                renderTarget.texture,
                glContext.COLOR_BUFFER_BIT
            );

            // 第2步：将后处理结果渲染到屏幕
            glContext.setRenderTarget(null);
            glContext.render(postSceneRef.current, postCameraRef.current);

            // 第3步：更新时间
            timeRef.current += 0.016;
            materialRef.current.uniforms.uTime.value = timeRef.current;
        },
        -1 // renderPriority: 在所有内容渲染后执行
    );

    return null;
}

