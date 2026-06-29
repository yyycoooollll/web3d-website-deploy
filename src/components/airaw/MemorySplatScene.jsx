'use client';


import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { Splat, OrbitControls, PerspectiveCamera, useFBO, useTexture, Html } from '@react-three/drei';
import * as THREE from 'three';
import { useEffect, useRef, useMemo, useState } from 'react';
import MemoryDust from './MemoryDust';
import LoadingScreen from './LoadingScreen';
// 已移除 leva

function DoorStage() {
  const { camera, gl } = useThree();
  const keysRef = useRef({});
  const forwardRef = useRef(new THREE.Vector3());
  const rightRef = useRef(new THREE.Vector3());
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleKeyDown = (event) => {
      keysRef.current[event.key.toLowerCase()] = true;
    };

    const handleKeyUp = (event) => {
      keysRef.current[event.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const domElement = gl.domElement;

    const handleMouseDown = (event) => {
      if (event.button !== 0) return;
      draggingRef.current = true;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
      if (domElement.requestPointerLock && document.pointerLockElement !== domElement) {
        domElement.requestPointerLock();
      }
    };

    const handleMouseMove = (event) => {
      const hasPointerLock = document.pointerLockElement === domElement;
      if (!draggingRef.current && !hasPointerLock) return;

      const deltaX = hasPointerLock ? event.movementX : event.clientX - lastPointerRef.current.x;
      const deltaY = hasPointerLock ? event.movementY : event.clientY - lastPointerRef.current.y;

      lastPointerRef.current = { x: event.clientX, y: event.clientY };

      yawRef.current -= deltaX * 0.0022;
      pitchRef.current -= deltaY * 0.0022;
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current, -1.15, 1.15);
    };

    const handleMouseUp = () => {
      draggingRef.current = false;
    };

    const handlePointerLockChange = () => {
      if (document.pointerLockElement !== domElement) {
        draggingRef.current = false;
      }
    };

    domElement.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('pointerlockchange', handlePointerLockChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      domElement.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const speed = 2.4 * delta;
    const moveForward = (keysRef.current['w'] ? 1 : 0) - (keysRef.current['s'] ? 1 : 0);
    const moveRight = (keysRef.current['d'] ? 1 : 0) - (keysRef.current['a'] ? 1 : 0);

    camera.rotation.order = 'YXZ';
    camera.rotation.y = yawRef.current;
    camera.rotation.x = pitchRef.current;

    camera.getWorldDirection(forwardRef.current);
    forwardRef.current.y = 0;
    if (forwardRef.current.lengthSq() > 0) forwardRef.current.normalize();

    rightRef.current.set(forwardRef.current.z, 0, -forwardRef.current.x);

    if (moveForward !== 0 || moveRight !== 0) {
      camera.position.addScaledVector(forwardRef.current, moveForward * speed);
      camera.position.addScaledVector(rightRef.current, moveRight * speed);
      camera.position.y = 1.55;
    }

    state.camera.rotation.order = 'YXZ';
    state.camera.rotation.y = yawRef.current;
    state.camera.rotation.x = pitchRef.current;
  });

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

      <Splat
        src="https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/door.splat"
        position={[0, 0, 0]}
        scale={1}
        onLoad={() => console.log('✓ Door splat model loaded successfully')}
        onError={(error) => console.error('✗ Door splat load error:', error)}
      />
    </>
  );
}

function HometownStage() {
  // 目标进度（由鼠标真实滚动决定）
  const targetProgress = useRef(0.0);
  // 当前视觉进度（用于 Lerp 平滑追赶目标进度）
  const currentProgress = useRef(0.0);
  const controlsRef = useRef(null);
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    const handleWheel = (event) => {
      targetProgress.current += event.deltaY * 0.001;
      targetProgress.current = Math.max(0.0, Math.min(1.0, targetProgress.current));
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => window.removeEventListener('wheel', handleWheel);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowHint(false), 3200);
    return () => window.clearTimeout(timer);
  }, []);

  useFrame((state) => {
    currentProgress.current = THREE.MathUtils.lerp(currentProgress.current, targetProgress.current, 0.05);

    if (controlsRef.current) {
      controlsRef.current.object.position.z = THREE.MathUtils.lerp(8.0, 3.0, currentProgress.current);
      controlsRef.current.update();
    } else {
      state.camera.position.z = THREE.MathUtils.lerp(8.0, 3.0, currentProgress.current);
    }
  });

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

      {showHint && (
        <Html fullscreen style={{ pointerEvents: 'none' }}>
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: '9%',
              transform: 'translateX(-50%)',
              color: 'rgba(240, 232, 214, 0.9)',
              fontSize: '12px',
              letterSpacing: '0.08em',
              textShadow: '0 1px 6px rgba(0, 0, 0, 0.55)',
              userSelect: 'none',
            }}
          >
            请滚动鼠标
          </div>
        </Html>
      )}

      <MemoryDust progressRef={currentProgress} />

      <group>
        <Splat
          src="https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/hometown.splat"
          position={[0, 0, 0]}
          scale={1}
          onLoad={() => console.log('✓ Splat model loaded successfully')}
          onError={(error) => console.error('✗ Splat load error:', error)}
        />
        <WaterDistortionPostProcess progressRef={currentProgress} />
      </group>

      <OrbitControls
        ref={controlsRef}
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
 * 第一模块：内存加固的 FBO 初始化 + 后处理场景
 * ============================================================
 */
function WaterDistortionPostProcess({ progressRef }) {
  // 固定参数（来自你当前 UI 面板）
  const coneWidth = 0.28;
  const coneSoft = 0.19;
  const coneLength = 1.22;
  const rayIntensity = 1.03;
  const rayColor = [1.0, 0.925, 0.729]; // #ffecba
  const lightOrigin = [0.63, -0.11];
  const lightDir = [-0.06, 0.22];
  const lightColor = [1.0, 1.0, 1.0]; // #ffffff
  const lightPos = [0.30, 0.35];
  const lightHaloIntensity = 1.10;
  const globalDark = 0.10;
  const { gl, scene, camera } = useThree();

  // FBO 离屏渲染目标
  const renderTarget = useFBO();

  // 后处理场景与摄像机用 useMemo 锁死，防止重渲染变空虚
  const postScene = useMemo(() => new THREE.Scene(), []);
  const postCamera = useMemo(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), []);

  // 加载法线贴图用于 UV 扭曲
  const normalTexture = useTexture('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/texture/water_normal.jpg');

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
    // 颜色转 vec3
    function hexToVec3(hex) {
      const c = hex.replace('#', '');
      return [
        parseInt(c.substring(0, 2), 16) / 255,
        parseInt(c.substring(2, 4), 16) / 255,
        parseInt(c.substring(4, 6), 16) / 255,
      ];
    }

    const material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: renderTarget.texture },
        uTime: { value: 0.0 },
        uProgress: { value: 0.0 },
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
        uniform float uTime;
        uniform float uProgress;
        varying vec2 vUv;

        void main() {
          // 1. 水底波动逻辑
          float waveX = sin(vUv.y * 12.0 + uTime * 0.5) * 0.01 + sin(vUv.x * 6.0 + uTime * 0.3) * 0.005;
          float waveY = cos(vUv.x * 12.0 + uTime * 0.4) * 0.01 + cos(vUv.y * 8.0 + uTime * 0.2) * 0.005;
          vec2 distortion = vec2(waveX, waveY);
          vec4 baseColor = texture2D(tDiffuse, vUv + distortion);

          // 2. 局部打光与压暗逻辑
          vec3 darkColor = baseColor.rgb * 0.4;
          vec2 lightPos = vec2(0.85, 0.85);
          float dist = distance(vUv, lightPos);
          float lightIntensity = smoothstep(0.8, 0.1, dist); 
          vec3 lightColor = vec3(1.0, 0.9, 0.7) * 1.2; 
          vec3 litColor = darkColor + (baseColor.rgb * lightColor * lightIntensity);

          gl_FragColor = vec4(litColor, baseColor.a * uProgress);
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    // 移除 UI 参数同步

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
    (state, delta) => {
      const glContext = state.gl;
      if (!materialRef.current || !meshRef.current) return;

      // 第1步：更新时间 uniform
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      materialRef.current.uniforms.uProgress.value = progressRef ? progressRef.current : 0.0;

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
function DoorContinueOverlay({ onEnterNextScene }) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'block',
        pointerEvents: 'none',
      }}
    >
      <button
        type="button"
        onClick={onEnterNextScene}
        style={{
          pointerEvents: 'auto',
          appearance: 'none',
          border: 'none',
          background: 'transparent',
          color: 'rgba(10, 10, 10, 0.88)',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 10px',
          position: 'absolute',
          left: '50%',
          bottom: '7%',
          transform: 'translateX(-50%)',
          transition: 'transform 180ms ease, opacity 180ms ease, color 180ms ease',
        }}
        onMouseEnter={(event) => {
          event.currentTarget.style.transform = 'translateX(-50%) scale(1.02)';
          event.currentTarget.style.color = 'rgba(10, 10, 10, 1)';
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.transform = 'translateX(-50%) scale(1)';
          event.currentTarget.style.color = 'rgba(10, 10, 10, 0.88)';
        }}
      >
        <span
          style={{
            width: 0,
            height: 0,
            borderTop: '6px solid transparent',
            borderBottom: '6px solid transparent',
            borderLeft: '10px solid currentColor',
            flex: '0 0 auto',
            transform: 'translateY(1px)',
          }}
        />
        <span
          style={{
            fontSize: '12px',
            lineHeight: 1,
            letterSpacing: '0.22em',
            fontWeight: 500,
            textTransform: 'uppercase',
          }}
        >
          CONTINUE
        </span>
      </button>
    </div>
  );
}

function SplatContent({ sceneStage }) {
  return sceneStage === 'door' ? <DoorStage /> : <HometownStage />;
}

/**
 * ============================================================
 * MemorySplatScene 主导出组件
 * 功能：高斯泼溅模型 + FBO 水下 UV 扭曲效果
 * ============================================================
 */
export default function MemorySplatScene() {
  const [sceneStage, setSceneStage] = useState('door');

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <LoadingScreen />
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
        <SplatContent sceneStage={sceneStage} />
      </Canvas>

      {sceneStage === 'door' && <DoorContinueOverlay onEnterNextScene={() => setSceneStage('hometown')} />}
    </div>
  );
}
