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
   * 防冻结：确保法线贴图使用 RepeatWrapping
   * 防止 UV 超出范围时场景动态停止
   */
  useEffect(() => {
    if (normalTexture) {
      normalTexture.wrapS = THREE.RepeatWrapping;
      normalTexture.wrapT = THREE.RepeatWrapping;
      // 必须将 needsUpdate 设为 true，否则 WebGL 不会重新编译这块纹理
      normalTexture.needsUpdate = true;
    }
  }, [normalTexture]);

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
        uniform float uTime;
        varying vec2 vUv;

        void main() {
            // 1. 保留我们之前写好的极慢水下波动效果
            float waveX = sin(vUv.y * 12.0 + uTime * 0.5) * 0.01 + sin(vUv.x * 6.0 + uTime * 0.3) * 0.005;
            float waveY = cos(vUv.x * 12.0 + uTime * 0.4) * 0.01 + cos(vUv.y * 8.0 + uTime * 0.2) * 0.005;
            vec2 distortion = vec2(waveX, waveY);
            vec4 baseColor = texture2D(tDiffuse, vUv + distortion);

            // 2. 全局环境压暗 (制造深邃感，数值可调)
            vec3 darkColor = baseColor.rgb * 0.4;

            // 3. 计算右上角的虚拟光源衰减 (柔和光晕，无生硬光束)
            vec2 lightPos = vec2(0.85, 0.85); // 光源在右上角
            float dist = distance(vUv, lightPos);
            // 使用 smoothstep 制造大范围的柔和边缘，0.8 控制光照扩散范围
            float lightIntensity = smoothstep(0.8, 0.1, dist); 

            // 4. 定义暖色光源 (偏电影感的暖光)
            vec3 lightColor = vec3(1.0, 0.9, 0.7) * 1.2; 

            // 5. 将光照叠加到场景上 (类似 Photoshop 的 Screen 混合模式)
            vec3 finalColor = darkColor + (baseColor.rgb * lightColor * lightIntensity);

            gl_FragColor = vec4(finalColor, baseColor.a);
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
