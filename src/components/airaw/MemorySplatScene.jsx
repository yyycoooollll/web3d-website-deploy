'use client';

import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { Splat, OrbitControls, PerspectiveCamera, useFBO, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { useEffect, useRef, useMemo } from 'react';

/**
 * ============================================================
 * 第一模块：内存加固的 FBO 初始化 + 后处理场景
 * ============================================================
 */
function WaterDistortionPostProcess() {
  const { gl, scene, camera } = useThree();

  // FBO 离屏渲染目标
  const renderTarget = useFBO();

  // 后处理场景与摄像机用 useMemo 锁死，防止重渲染变空虚
  const postScene = useMemo(() => new THREE.Scene(), []);
  const postCamera = useMemo(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), []);

  // 加载法线贴图用于 UV 扭曲
  const normalTexture = useTexture('/texture/water_normal.jpg');

  const materialRef = useRef(null);
  const meshRef = useRef(null);
  const geometryRef = useRef(null);
  const timeRef = useRef(0);

  /**
   * ============================================================
   * 第二模块：注入调优后的 Shader 与安全挂载
   * ============================================================
   */
  useEffect(() => {
    // 设置法线贴图的纹理重复模式
    normalTexture.wrapS = THREE.RepeatWrapping;
    normalTexture.wrapT = THREE.RepeatWrapping;

    // 创建全屏后处理平面
    const geometry = new THREE.PlaneGeometry(2, 2);
    geometryRef.current = geometry;

    // ShaderMaterial：使用调优后的参数（参数值不允许修改）
    const material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: renderTarget.texture },
        tNormal: { value: normalTexture },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      // 已调优的 Fragment Shader - 参数锁定，不允许修改
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform sampler2D tNormal;
        uniform float uTime;
        varying vec2 vUv;

        void main() {
          // 极慢的流速：0.01 和 0.015
          vec2 normalUv = vUv + vec2(uTime * 0.01, uTime * 0.015);
          vec3 normalColor = texture2D(tNormal, normalUv).rgb;
          // 更深的扭曲空间感：0.08
          vec2 distortion = (normalColor.rg * 2.0 - 1.0) * 0.08;
          gl_FragColor = texture2D(tDiffuse, vUv + distortion);
        }
      `,
      transparent: false,
      depthWrite: false,
      depthTest: false,
    });

    materialRef.current = material;

    // 将平面网格添加到后处理场景
    const mesh = new THREE.Mesh(geometry, material);
    postScene.add(mesh);
    meshRef.current = mesh;

    console.log('✓ WaterDistortionPostProcess: FBO + Shader initialized');

    // 清理函数：必须杜绝内存泄漏，否则刷新会黑屏
    return () => {
      console.log('🧹 WaterDistortionPostProcess: Cleanup');

      // 必须从后处理场景移除网格
      postScene.remove(mesh);

      // 释放几何体
      geometry.dispose();

      // 释放材质
      material.dispose();

      materialRef.current = null;
      meshRef.current = null;
      geometryRef.current = null;
    };
  }, [postScene, renderTarget, normalTexture]);

  /**
   * ============================================================
   * 第三模块：接管渲染循环
   * ============================================================
   */
  useFrame(
    ({ gl: glContext }) => {
      if (!materialRef.current || !meshRef.current) return;

      // 第1步：更新时间 uniform
      timeRef.current += 0.016;
      materialRef.current.uniforms.uTime.value = timeRef.current;

      // 第2步：渲染主场景（Splat + 灯光）到 RenderTarget
      glContext.setRenderTarget(renderTarget);
      glContext.render(scene, camera);

      // 第3步：渲染后处理到屏幕（应用 UV 扭曲）
      glContext.setRenderTarget(null);
      glContext.render(postScene, postCamera);
    },
    1  // 优先级 1：在默认渲染后执行，确保场景已完全渲染
  );

  return null;
}

/**
 * Splat 场景主容器
 */
function SplatContent() {
  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={[0, 1.55, 8.8]}
        fov={50}
        near={0.1}
        far={2000}
      />

      <ambientLight intensity={1.2} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />

      {/* 高斯泼溅模型 */}
      <Splat
        src="/models/hometown.splat"
        position={[0, 0, 0]}
        scale={1}
        onLoad={() => console.log('✓ Splat model loaded successfully')}
        onError={(error) => console.error('✗ Splat load error:', error)}
      />

      {/* 水波纹扭曲后处理 */}
      <WaterDistortionPostProcess />

      {/* 交互控制 */}
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        autoRotate={false}
        enablePan={false}
        minDistance={4.5}
        maxDistance={18}
        enableZoom={true}
      />
    </>
  );
}

/**
 * ============================================================
 * MemorySplatScene 主导出组件
 * 功能：高斯泼溅模型 + FBO 水下 UV 扭曲效果
 * ============================================================
 */
export default function MemorySplatScene() {
  return (
    <Canvas
      style={{
        width: '100%',
        height: '100%',
      }}
      gl={{
        powerPreference: 'high-performance',
        antialias: true,
        alpha: false,
      }}
      onCreated={(state) => {
        console.log('✓ MemorySplatScene Canvas created');

        // 确保自动清屏开启（让 RTF 控制渲染管道）
        state.gl.autoClear = true;
        state.gl.shadowMap.enabled = true;
        state.gl.toneMapping = THREE.AgXToneMapping;
        state.scene.background = new THREE.Color(0, 0, 0);
      }}
    >
      <SplatContent />
    </Canvas>
  );
}
