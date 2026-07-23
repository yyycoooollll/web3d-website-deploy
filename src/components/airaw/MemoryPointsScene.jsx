'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, useGLTF, PointerLockControls, PositionalAudio } from '@react-three/drei';
import * as THREE from 'three';
import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useControls, LevaPanel, useCreateStore } from 'leva';
import StarfirePOI from '@/components/airaw/StarfirePOI';
import ScripturePOI from '@/components/airaw/ScripturePOI';
import ShrineMarker from '@/components/airaw/ShrineMarker';
import MagazineReader from '@/components/airaw/MagazineReader';
import ScrollGuide from '@/components/airaw/ScrollGuide';
import EnterButton from '@/components/airaw/EnterButton';
import VisualNovelPlayer from '@/components/airaw/VisualNovelPlayer';
import useSceneStore from '@/store/sceneStore';
import { useLanguage } from '@/i18n/LanguageContext';
import ActionHint from '@/components/airaw/ActionHint';
import { storyData, getStoryData } from '@/data/storyData';
import AltarModel from '@/components/airaw/AltarModel';

function buildPointCloudData(rootScene) {
  const positions = [];
  const colors = [];
  const randoms = [];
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

      // 预计算随机值（等价于 shader fract(sin(...)) 但 CPU 算一次）
      const px = tempVector.x, py = tempVector.y, pz = tempVector.z;
      const r1 = Math.sin(px * 12.9898 + py * 78.233 + pz * 45.164) * 43758.5453;
      const r2 = Math.sin(px * 39.1234 + py * 65.789 + pz * 33.456) * 12345.6789;
      const r3 = Math.sin(px * 78.5432 + py * 23.456 + pz * 67.890) * 67890.1234;
      randoms.push(r1 - Math.floor(r1), r2 - Math.floor(r2), r3 - Math.floor(r3));
    }
  });

  return {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
    randoms: new Float32Array(randoms),
  };
}

function PointCloudStage({ modelPath = '/models/door.glb', onNext, onTriggerStory, storyCloseRef, onArticleClick, articleOpen }) {
  const { camera, scene } = useThree();
  const [cameraMode, setCameraMode] = useState('scrolling');
  const [showAltar, setShowAltar] = useState(false);
  const [pointerLockSuppressed, setPointerLockSuppressed] = useState(false);
  const pointerLockSuppressedRef = useRef(false);
  const suppressLock = () => {
    pointerLockSuppressedRef.current = true;
    setPointerLockSuppressed(true);
  };
  const restoreLock = () => {
    pointerLockSuppressedRef.current = false;
    setPointerLockSuppressed(false);
  };
  const [hasScrolled, setHasScrolled] = useState(false);
  const [scriptureBurst, setScriptureBurst] = useState(false);
  const [shrineBurst, setShrineBurst] = useState(false);
  const [showChapter3Hint, setShowChapter3Hint] = useState(false);
  const levaStore = useCreateStore();
  const { altarPos, altarRot, altarScale, lightIntensity } = useControls('Altar 模型设置', {
    altarPos: { value: [0.35, -1.14, -0.75], step: 0.05 },
    altarRot: { value: [-2, -38, 0], step: 1 },
    altarScale: { value: 0.7, min: 0.1, max: 5, step: 0.05 },
    lightIntensity: { value: 6.9, min: 0.5, max: 15, step: 0.1 },
  }, { store: levaStore });
  const modelSrc = modelPath;
  const gltf = useGLTF(modelSrc);
  const pointsRef = useRef(null);
  const buttonRef = useRef(null);
  const altarCameraPosRef = useRef(null);
  const materialRef = useRef(null);
  const targetProgress = useRef(0);
  const currentProgress = useRef(0);
  const keys = useRef({ w: false, a: false, s: false, d: false, arrowup: false, arrowdown: false, arrowleft: false, arrowright: false });
  const pointerLockRef = useRef(null);
  const navigatingRef = useRef(false);
  const savedCameraRef = useRef(null);

  // 监听弹窗关闭 → 恢复自动锁定
  const prevAltarActive = useRef(false);
  useEffect(() => {
    const unsub = useSceneStore.subscribe((state) => {
      if (prevAltarActive.current && !state.altarActive) {
        restoreLock();
      }
      prevAltarActive.current = state.altarActive;
    });
    return unsub;
  }, []);
  useEffect(() => {
    if (!articleOpen) restoreLock();
  }, [articleOpen]);
  // Door 故事关闭后 cameraMode 切回 exploring → 恢复锁定 + 显示 Chapter3 提示
  useEffect(() => {
    if (cameraMode === 'exploring' && pointerLockSuppressedRef.current) {
      restoreLock();
    }
    if (cameraMode === 'exploring' && !modelSrc.includes('scene2')) {
      setShowChapter3Hint(true);
      const timer = setTimeout(() => setShowChapter3Hint(false), 6000);
      return () => clearTimeout(timer);
    }
  }, [cameraMode, modelSrc]);

  const pointCloudData = useMemo(() => buildPointCloudData(gltf.scene), [gltf.scene]);
  const groupPosition = useMemo(
    () => (modelSrc.includes('scene2') ? [0, -2.5, 0] : [0, 0, 0]),
    [modelSrc]
  );

  const geometry = useMemo(() => {
    const bufferGeometry = new THREE.BufferGeometry();

    if (pointCloudData.positions.length > 0) {
      const rawCount = pointCloudData.positions.length / 3;
      const isScene2 = modelSrc.includes('scene2');
      const MAX_POINTS = 120000; // 统一上限，door/scene2 都适用，GPU 友好
      const keepRatio = rawCount > MAX_POINTS ? MAX_POINTS / rawCount : 1.0;

      if (keepRatio < 1.0) {
        const newPos = [];
        const newCol = [];
        const newRand = [];
        for (let i = 0; i < rawCount; i++) {
          if (Math.random() <= keepRatio) {
            const i3 = i * 3;
            newPos.push(pointCloudData.positions[i3], pointCloudData.positions[i3 + 1], pointCloudData.positions[i3 + 2]);
            newCol.push(pointCloudData.colors[i3], pointCloudData.colors[i3 + 1], pointCloudData.colors[i3 + 2]);
            newRand.push(pointCloudData.randoms[i3], pointCloudData.randoms[i3 + 1], pointCloudData.randoms[i3 + 2]);
          }
        }
        bufferGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(newPos), 3));
        bufferGeometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(newCol), 3));
        bufferGeometry.setAttribute('aRand', new THREE.BufferAttribute(new Float32Array(newRand), 3));
      } else {
        bufferGeometry.setAttribute('position', new THREE.BufferAttribute(pointCloudData.positions, 3));
        bufferGeometry.setAttribute('color', new THREE.BufferAttribute(pointCloudData.colors, 3));
        bufferGeometry.setAttribute('aRand', new THREE.BufferAttribute(pointCloudData.randoms, 3));
      }
    }

    return bufferGeometry;
  }, [pointCloudData, modelSrc]);

  const boundingBox = useMemo(() => {
    if (geometry && geometry.attributes.position) {
      geometry.computeBoundingBox();
      return geometry.boundingBox ? geometry.boundingBox.clone() : null;
    }
    return null;
  }, [geometry]);

  const worldBounds = useMemo(() => {
    if (!boundingBox) return null;

    const offset = new THREE.Vector3(groupPosition[0], groupPosition[1], groupPosition[2]);
    return {
      min: boundingBox.min.clone().add(offset),
      max: boundingBox.max.clone().add(offset),
    };
  }, [boundingBox, groupPosition]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexColors: true,
      uniforms: {
        uProgress: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      vertexShader: `
        uniform float uProgress;
        uniform float uTime;
        attribute vec3 aRand;
        varying vec3 vColor;

        void main() {
          #ifdef USE_COLOR
            vColor = color;
          #else
            vColor = vec3(1.0);
          #endif

          float n1 = aRand.x;
          float n2 = aRand.y;
          float n3 = aRand.z;

          vec3 randomOffset = vec3(n1 - 0.5, n2 - 0.5, n3 - 0.5) * 30.0;
          vec3 chaoticMovement = vec3(
              sin(uTime * 2.0 + n1 * 10.0),
              cos(uTime * 2.3 + n2 * 10.0),
              sin(uTime * 1.8 + n3 * 10.0)
          ) * 2.0 * (1.0 - uProgress);

          vec3 subtleBreathing = vec3(
              sin(uTime * 3.0 + n1 * 20.0),
              cos(uTime * 3.5 + n2 * 20.0),
              sin(uTime * 2.5 + n3 * 20.0)
          ) * 0.02;

          vec3 dispersed = position + randomOffset + chaoticMovement;
          vec3 finalPos = mix(dispersed, position, uProgress) + subtleBreathing;

          vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float baseSize = 40.0;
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

          float alpha = smoothstep(0.5, 0.3, dist) * 0.9;
          if (alpha < 0.1) discard;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      depthWrite: true,
      depthTest: false,
    });
  }, []);

  // 初始化材质引用与凝聚状态
  useEffect(() => {
    materialRef.current = material;
    targetProgress.current = 0;
    currentProgress.current = 0;
  }, [material]);

  // 【修复】：滚轮监听分离，确保 cameraMode 变化时能正确锁定滚轮
  useEffect(() => {
    const handleWheel = (e) => {
      // 【关键修复】：如果不是 scrolling 状态，直接 return，忽略一切鼠标滚动！
      if (cameraMode !== 'scrolling') return;

      targetProgress.current += e.deltaY * 0.001;
      targetProgress.current = Math.max(0.0, Math.min(1.0, targetProgress.current));
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => {
      window.removeEventListener('wheel', handleWheel);
    };
  }, [cameraMode]); // 【关键】：仅依赖 cameraMode，状态变化时立即刷新监听器

  // geometry 按模型切换回收
  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  // material 仅在组件卸载时回收
  useEffect(() => {
    return () => {
      material.dispose();
      materialRef.current = null;
    };
  }, [material]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (keys.current.hasOwnProperty(e.key.toLowerCase())) {
        keys.current[e.key.toLowerCase()] = true;
      }
    };
    const handleKeyUp = (e) => {
      if (keys.current.hasOwnProperty(e.key.toLowerCase())) {
        keys.current[e.key.toLowerCase()] = false;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(camera.rotation);

    if (pointerLockRef.current?.unlock) {
      pointerLockRef.current.unlock();
    }
    if (typeof document !== 'undefined' && document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }

    keys.current = { w: false, a: false, s: false, d: false, arrowup: false, arrowdown: false, arrowleft: false, arrowright: false };
    targetProgress.current = 0;
    currentProgress.current = 0;
    navigatingRef.current = false;
    setCameraMode('scrolling');
    setHasScrolled(false);
    camera.position.set(0, 0, 8);
    camera.rotation.set(0, 0, 0);
    camera.lookAt(0, 0, 0);

    return () => {
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(camera.rotation);
    };
  }, [camera, modelSrc]);

  const handleEnterHouse = () => {
    setCameraMode('animating');

    // 【关键修复】强行设置 targetProgress 为 1.0，彻底切断回退的可能性
    targetProgress.current = 1.0;
    currentProgress.current = 1.0;

    // 【修复 Chapter3 POI 无法点击】在用户手势期间立即请求指针锁定，
    // 避免动画结束后 useEffect 中 requestPointerLock 因脱离用户手势而静默失败
    const canvas = document.querySelector('canvas');
    if (canvas) {
      try { canvas.requestPointerLock(); } catch (_) { /* 非用户手势静默忽略 */ }
    }

    gsap.to(camera.position, {
      z: camera.position.z - 3,
      duration: 2.5,
      ease: 'power2.inOut',
      onComplete: () => {
        setCameraMode('exploring');
      },
    });

    // 同时矫正相机的视角
    gsap.to(camera.rotation, {
      x: 0,
      y: 0,
      z: 0,
      duration: 2.5,
      ease: 'power2.inOut',
    });
  };

  const handleNavigateNext = (e) => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;

    if (e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.nativeEvent?.stopImmediatePropagation) {
        e.nativeEvent.stopImmediatePropagation();
      }
    }

    if (pointerLockRef.current?.unlock) {
      pointerLockRef.current.unlock();
    }
    if (typeof document !== 'undefined' && document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }

    if (typeof onNext === 'function') {
      window.setTimeout(() => {
        onNext();
      }, 0);
    }

    window.setTimeout(() => {
      navigatingRef.current = false;
    }, 300);
  };

  // POI 点击：退出锁定 → 冻结移动 → 记录相机 → 升起镜头 → 打开故事
  const isAnimatingRef = useRef(false);

  const handleIconClickLocal = () => {
    // 防重复触发
    if (isAnimatingRef.current) {
      console.log('[POI] 动画进行中，忽略重复触发');
      return;
    }
    if (cameraMode !== 'exploring') {
      console.log('[POI] 非探索模式，忽略触发');
      return;
    }

    isAnimatingRef.current = true;

    suppressLock();
    setTimeout(() => document.exitPointerLock(), 0);

    setCameraMode('animating');

    // 记录当前相机状态
    savedCameraRef.current = {
      pos: camera.position.clone(),
      rot: camera.rotation.clone(),
    };
    console.log('[POI] 已保存相机位置:', savedCameraRef.current.pos.toArray().map((v) => v.toFixed(2)));

    // 电影级三阶段运镜时间轴
    const tl = gsap.timeline();

    // 阶段一：惊恐注视 (1.5s) — 身体沉入回忆前的屏息凝神
    tl.to(camera.position, {
      y: camera.position.y - 0.1,
      duration: 1.5,
      ease: 'power1.inOut',
    });

    // 阶段二：升空抽离 (1.5s) — 相机向高空拉远
    tl.to(
      camera.position,
      {
        y: camera.position.y + 3.0,
        duration: 1.5,
        ease: 'power2.inOut',
      },
      '>'
    );
    tl.to(
      camera.rotation,
      {
        x: camera.rotation.x - 0.2,
        duration: 1.5,
        ease: 'power2.inOut',
      },
      '<'
    );

    // 阶段三：黑暗留白期 (2.0s) — 留给 enter1.mp3 收尾
    tl.to(
      {},
      {
        duration: 2.0,
        onComplete: () => {
          if (typeof onTriggerStory === 'function') {
            onTriggerStory();
          }
        },
      },
      '>'
    );
  };

  // 向父组件注册故事关闭时的相机恢复函数
  useEffect(() => {
    if (storyCloseRef) {
      storyCloseRef.current = () => {
        const saved = savedCameraRef.current;
        if (!saved) {
          console.warn('[POI] 无保存的相机状态，无法恢复');
          isAnimatingRef.current = false;
          setCameraMode('exploring');
          return;
        }

        console.log('[POI] 恢复相机到:', [saved.pos.x, saved.pos.y, saved.pos.z].map(v => v.toFixed(2)));

        // 用计数器确保两条 GSAP 都完成后才恢复探索模式
        let completed = 0;
        const onEachComplete = () => {
          completed++;
          if (completed >= 2) {
            isAnimatingRef.current = false;
            setCameraMode('exploring');
            console.log('[POI] 相机恢复完成，已切回探索模式');
          }
        };

        gsap.to(camera.position, {
          x: saved.pos.x,
          y: saved.pos.y,
          z: saved.pos.z,
          duration: 1.5,
          ease: 'power2.inOut',
          onComplete: onEachComplete,
        });
        gsap.to(camera.rotation, {
          x: saved.rot.x,
          y: saved.rot.y,
          z: saved.rot.z,
          duration: 1.5,
          ease: 'power2.inOut',
          onComplete: onEachComplete,
        });
      };
    }
  }, [camera, storyCloseRef]);

  useFrame((state, delta) => {
    // ==========================================
    // 原有的粒子凝聚、Lerp 和 Shader 更新逻辑，绝对保留！
    currentProgress.current = THREE.MathUtils.lerp(currentProgress.current, targetProgress.current, 0.06);

    // 检测首次滚动：隐藏操作指引
    if (!hasScrolled && currentProgress.current > 0.01) {
      setHasScrolled(true);
    }

    if (materialRef.current) {
      materialRef.current.uniforms.uProgress.value = currentProgress.current;
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }

    // 只有在非叙事状态下才允许自动旋转（叙事中冻结，但 uTime 永远更新以保持萤火虫闪烁）
    if (pointsRef.current && cameraMode !== 'exploring' && cameraMode !== 'animating') {
      pointsRef.current.rotation.y = state.clock.elapsedTime * 0.04;
      pointsRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.14) * 0.05;
    }

    if (buttonRef.current) {
      const visibility = Math.max(0, Math.min(1, (currentProgress.current - 0.72) / 0.28));
      buttonRef.current.style.opacity = String(visibility);
      buttonRef.current.style.transform = `translateX(-50%) translateY(${(1 - visibility) * 10}px)`;
    }

    if (cameraMode !== 'exploring') {
      camera.position.z = THREE.MathUtils.lerp(8.0, 5.8, currentProgress.current);
      camera.lookAt(0, 0, 0);
    }
    // ==========================================

    // 状态机：监听是否凝聚完成
    if (cameraMode === 'scrolling' && currentProgress.current > 0.99) {
      setCameraMode('ready');
    }
    // ⚠️ 【删掉】之前的 "如果小于 0.99 就切回 scrolling" 的退回逻辑！
    // 只要触发了 ready，就不允许再往回退了，强制闭环！

    // WASD 漫游逻辑：只有在 exploring 状态才执行
    if (cameraMode === 'exploring') {
      const speed = 5.0 * delta;
      const dirZ = (keys.current.s || keys.current.arrowdown ? 1 : 0) - (keys.current.w || keys.current.arrowup ? 1 : 0);
      const dirX = (keys.current.d || keys.current.arrowright ? 1 : 0) - (keys.current.a || keys.current.arrowleft ? 1 : 0);
      const direction = new THREE.Vector3(dirX, 0, dirZ)
        .normalize()
        .multiplyScalar(speed);

      state.camera.translateX(direction.x);
      state.camera.translateZ(direction.z);
    }

    if (cameraMode === 'exploring' && worldBounds) {
      state.camera.position.clamp(worldBounds.min, worldBounds.max);
    }
  });

  // 键盘：E 键触发 POI，空格键进入下一阶段
  // 使用 ref 保持 cameraMode 最新，避免闭包过期；不使用 onNext 依赖（handleKeyDown 无需它）
  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'e' || e.key === 'E') {
        if (cameraModeRef.current === 'exploring') {
          handleIconClickLocal();
        }
      }
      if (e.key === ' ') {
        e.preventDefault();
        if (cameraModeRef.current === 'exploring' && typeof window.__enterChapter3 === 'function') {
          suppressLock();
          document.exitPointerLock();
          window.__enterChapter3();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 探索模式下强制锁定指针（弹窗打开期间临时抑制）
  useEffect(() => {
    if (cameraMode !== 'exploring') return;
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    const reLock = () => {
      if (cameraModeRef.current === 'exploring' && !document.pointerLockElement && !pointerLockSuppressedRef.current) {
        try { canvas.requestPointerLock(); } catch (_) { /* 非用户手势静默忽略 */ }
      }
    };

    document.addEventListener('pointerlockchange', reLock);
    if (!document.pointerLockElement && !pointerLockSuppressedRef.current) {
      try { canvas.requestPointerLock(); } catch (_) { /* 非用户手势静默忽略 */ }
    }

    return () => document.removeEventListener('pointerlockchange', reLock);
  }, [cameraMode]);

  return (
    <>
      {showAltar && modelSrc.includes('scene2') ? (
        <>
          <color attach="background" args={['#000000']} />
          <ambientLight intensity={lightIntensity * 0.4} />
          <pointLight position={[3, 4, 5]} intensity={lightIntensity} color="#fff2c9" />
          <AltarModel position={altarPos} rotation={altarRot.map(v => v * Math.PI / 180)} scale={altarScale} enablePick />
          <Html fullscreen style={{ pointerEvents: 'none' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, zIndex: 99999, width: 320, height: '100vh', pointerEvents: 'auto' }}>
              <LevaPanel store={levaStore} fill flat />
            </div>
            <div style={{ position: 'absolute', bottom: '8%', left: '50%', transform: 'translateX(-50%)', pointerEvents: 'auto' }}>
              <ActionHint text="点击返回场景" />
              <button
                onClick={() => {
                  setShowAltar(false);
                  setCameraMode('exploring');
                  if (altarCameraPosRef.current) {
                    gsap.to(camera.position, { x: altarCameraPosRef.current.x, y: altarCameraPosRef.current.y, z: altarCameraPosRef.current.z, duration: 1.5, ease: 'power2.inOut' });
                  }
                }}
                style={{
                  display: 'block',
                  margin: '0 auto',
                  appearance: 'none',
                  border: '1px solid rgba(255,255,255,0.3)',
                  background: 'rgba(0,0,0,0.5)',
                  color: '#fff',
                  borderRadius: '8px',
                  padding: '8px 20px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  letterSpacing: '2px',
                }}
              >
                返回
              </button>
            </div>
          </Html>
        </>
      ) : (
        <>
          <ambientLight intensity={1.0} />
          <pointLight position={[4, 6, 8]} intensity={1.1} color="#fff2c9" />

          <group position={groupPosition}>
            <points
              key={modelSrc}
              ref={pointsRef}
              geometry={geometry}
              onClick={(e) => {
                e.stopPropagation();

                // e.point = 射线与点云的交点（世界坐标），即你鼠标点击的 3D 位置
                console.log(
                  `[🎯 坐标已拾取] position={[${e.point.x.toFixed(3)}, ${e.point.y.toFixed(3)}, ${e.point.z.toFixed(3)}]}`
                );

                // 辅助诊断：打印命中点索引、实际点位置、相机位置和距离
                const idx = e.index; // 被命中点在 geometry 中的索引
                const posAttr = geometry.attributes.position;
                const actualX = posAttr.getX(idx);
                const actualY = posAttr.getY(idx);
                const actualZ = posAttr.getZ(idx);
                const cam = e.camera;
                const dist = cam.position.distanceTo(e.point);

                console.log(
                  `[🔍 诊断] 命中点索引=${idx} | 实际点位置=(${actualX.toFixed(2)}, ${actualY.toFixed(2)}, ${actualZ.toFixed(2)}) | 相机位置=(${cam.position.x.toFixed(2)}, ${cam.position.y.toFixed(2)}, ${cam.position.z.toFixed(2)}) | 距离=${dist.toFixed(2)}`
                );
              }}
            >
              <primitive object={material} attach="material" />
            </points>
          </group>

          {/* 只有在探索模式时才显示交互节点 */}
          {cameraMode === 'exploring' && (
            <>
              {modelSrc.includes('scene2') ? (
                <>
                  {/* Scene2: 不可见 3D 碰撞球 — 神坛（仅指针已锁定时响应） */}
                  <mesh
                    position={[1.5, 0, 1.0]}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (cameraModeRef.current !== 'exploring') return;
                      if (!document.pointerLockElement) return;
                      setShrineBurst(true);
                      suppressLock();
                      // defer: 等 PointerLockControls 的 mouseup 处理完再释放
                      setTimeout(() => document.exitPointerLock(), 0);
                      setTimeout(() => {
                        if (typeof window.__enterAltar === 'function') window.__enterAltar();
                      }, 80);
                    }}
                  >
                    <sphereGeometry args={[0.8, 16, 16]} />
                    <meshBasicMaterial visible={false} />
                  </mesh>
                  {/* Scene2: 不可见 3D 碰撞球 — 文献（仅指针已锁定时响应） */}
                  <mesh
                    position={[-1.5, 0.5, -0.8]}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (cameraModeRef.current !== 'exploring') return;
                      if (!document.pointerLockElement) return;
                      setScriptureBurst(true);
                      suppressLock();
                      // defer: 等 PointerLockControls 的 mouseup 处理完再释放
                      setTimeout(() => document.exitPointerLock(), 0);
                      useSceneStore.getState().unlockNode('article_wubing');
                      setTimeout(() => {
                        if (typeof onArticleClick === 'function') onArticleClick();
                      }, 150);
                    }}
                  >
                    <sphereGeometry args={[0.8, 16, 16]} />
                    <meshBasicMaterial visible={false} />
                  </mesh>
                  {/* Scene2: 神坛 POI（圆形神坛设计） */}
                  <ShrineMarker
                    position={[1.5, 0, 1.0]}
                    burst={shrineBurst}
                    onBurstComplete={() => setShrineBurst(false)}
                  />
                  {/* Scene2: 实心文献 POI（圆形宗教文字设计） */}
                  <ScripturePOI
                    position={[-1.5, 0.5, -0.8]}
                    burst={scriptureBurst}
                    onBurstComplete={() => setScriptureBurst(false)}
                  />
                </>
              ) : (
                /* Door: 原有视觉小说 POI */
                <StarfirePOI
                  key="door-poi"
                  position={[5.37, -0.72, -7.66]}
                  onClick={handleIconClickLocal}
                  isRead={false}
                />
              )}
            </>
          )}

          {/* 3D 空间虫鸣音频 */}
          <PositionalAudio
            url="/audio/night-insects.mp3"
            distance={3}
            loop
            autoplay
            position={[0, 0, 0]}
          />

          {cameraMode === 'exploring' && !pointerLockSuppressed && <PointerLockControls ref={pointerLockRef} />}

          <Html fullscreen style={{ pointerEvents: 'none' }}>
            {/* 滚动凝聚提示（前 3 秒显示） */}
            {cameraMode === 'scrolling' && (
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
                pointerEvents: 'none',
                opacity: hasScrolled ? 0 : 1,
                transition: 'opacity 0.4s ease',
              }}>
                <ScrollGuide />
                <p style={{ margin: '12px 0 0 0', color: '#fff', fontSize: '18px', letterSpacing: '3px', textShadow: '0 0 10px rgba(0,0,0,0.8)' }}>
                  滚动鼠标凝聚粒子
                </p>
                {!modelSrc.includes('scene2') && (
                  <p style={{ margin: '10px 0 0 0', color: 'rgba(255,255,255,0.5)', fontSize: '13px', letterSpacing: '2px' }}>
                    探索完毕后 按空格键 进入下一章节
                  </p>
                )}
              </div>
            )}
            <div
              ref={buttonRef}
              style={{
                position: 'absolute',
                left: '50%',
                bottom: '7%',
                transform: 'translateX(-50%)',
                pointerEvents: 'auto',
              }}
            >
              {cameraMode === 'ready' && (
                <EnterButton onClick={handleEnterHouse} label="Enter" />
              )}
            </div>
            {cameraMode === 'exploring' && (
              <div
                onClick={handleNavigateNext}
                style={{
                  position: 'fixed',
                  top: '50vh',
                  right: '40px',
                  transform: 'translateY(-50%)',
                  zIndex: 1000,
                  pointerEvents: 'auto',
                  cursor: typeof onNext === 'function' ? 'pointer' : 'default',
                  fontSize: '40px',
                  color: 'rgba(255,255,255,0.6)',
                  textShadow: '0 0 10px rgba(0,0,0,0.8)',
                  transition: 'color 0.3s',
                  userSelect: 'none',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'white';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
                }}
              >
                {'❱'}
              </div>
            )}
            {cameraMode === 'exploring' && (
              <>
                <style>{`
              @keyframes fadeOutHint {
                0% { opacity: 0.6; }
                70% { opacity: 0.6; }
                100% { opacity: 0; pointer-events: none; }
              }
            `}</style>
                <div
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    pointerEvents: 'none',
                    color: 'rgba(255, 255, 255, 0.6)',
                    textShadow: '0 0 5px black',
                    fontSize: '12px',
                    letterSpacing: '0.12em',
                    textAlign: 'center',
                    animation: 'fadeOutHint 4s forwards',
                  }}
                >
                  点击画面锁定鼠标 · WASD 自由探索
                </div>
                {/* Chapter 2 故事读完后：空格键进入 Chapter 3 */}
                {showChapter3Hint && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '58%',
                      left: '50%',
                      transform: 'translate(-50%, 0)',
                      pointerEvents: 'none',
                      color: 'rgba(255, 255, 255, 0.5)',
                      fontSize: '12px',
                      letterSpacing: '2px',
                      textAlign: 'center',
                    }}
                  >
                    按空格键进入 Chapter 3 章节
                  </div>
                )}
              </>
            )}
          </Html>

        </>
      )}
    </>
  );
}

export default function MemoryPointsScene({ modelPath = '/models/door.glb', onNext }) {
  const { lang } = useLanguage();
  const currentStory = getStoryData(lang);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [activeStory, setActiveStory] = useState(null);
  const [isArticleOpen, setIsArticleOpen] = useState(false);
  const storyCloseRef = useRef(null);

  useEffect(() => {
    const onLockChange = () => {
      setPointerLocked(document.pointerLockElement !== null);
    };
    document.addEventListener('pointerlockchange', onLockChange);
    return () => document.removeEventListener('pointerlockchange', onLockChange);
  }, []);

  const handleTriggerStory = () => {
    setActiveStory('door_part1');
  };

  // BGM 随视觉小说状态淡入淡出（main + door 双轨）
  useEffect(() => {
    const mainAudio = window.__mainBgmAudio;
    const doorAudio = window.__doorBgmAudio;

    if (activeStory) {
      if (mainAudio) { mainAudio._storyTargetVolume = 0; gsap.to(mainAudio, { volume: 0, duration: 1.5, ease: 'power2.inOut' }); }
      if (doorAudio) { doorAudio._storyTargetVolume = 0.15; gsap.to(doorAudio, { volume: 0.15, duration: 2, ease: 'power2.inOut' }); }
    } else {
      if (mainAudio) { mainAudio._storyTargetVolume = 0.5; gsap.to(mainAudio, { volume: 0.5, duration: 2, ease: 'power2.inOut' }); }
      if (doorAudio) { doorAudio._storyTargetVolume = 1.0; gsap.to(doorAudio, { volume: 1.0, duration: 2, ease: 'power2.inOut' }); }
    }
  }, [activeStory]);

  const handleCloseStory = () => {
    // 利用关闭故事的这次点击，立刻向浏览器申请重新锁定鼠标
    if (document.body.requestPointerLock) {
      try { document.body.requestPointerLock(); } catch (_) { /* 非用户手势静默忽略 */ }
    }

    setActiveStory(null);
    if (storyCloseRef.current) {
      storyCloseRef.current();
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Canvas
        style={{ width: '100%', height: '100%' }}
        camera={{ near: 0.01 }}
        gl={{ powerPreference: 'high-performance', antialias: true, alpha: false }}
        onCreated={(state) => {
          state.gl.autoClear = true;
          state.gl.shadowMap.enabled = true;
          state.gl.toneMapping = THREE.AgXToneMapping;
          state.scene.background = new THREE.Color(0, 0, 0);
        }}
      >
        <PointCloudStage
          modelPath={modelPath}
          onNext={onNext}
          onTriggerStory={handleTriggerStory}
          storyCloseRef={storyCloseRef}
          onArticleClick={() => setIsArticleOpen(true)}
          articleOpen={isArticleOpen}
        />
      </Canvas>

      {/* 文献阅读器 */}
      {isArticleOpen && <MagazineReader onClose={() => setIsArticleOpen(false)} />}

      {/* 准星：Canvas 外部，PointerLock 时显示 */}
      {pointerLocked && (
        <div
          style={{
            position: 'fixed',
            top: '50vh',
            left: '50vw',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            zIndex: 99999,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <svg
            width="40"
            height="40"
            viewBox="0 0 48 48"
            fill="none"
            stroke="rgba(255, 255, 255, 0.7)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: 'drop-shadow(0px 0px 3px rgba(0,0,0,0.8))' }}
          >
            <circle cx="24" cy="24" r="10" />
          </svg>
        </div>
      )}

      {/* 视觉小说播放器：Canvas 外部，平级渲染 */}
      {activeStory && (
        <VisualNovelPlayer
          story={currentStory[activeStory]}
          onClose={handleCloseStory}
        />
      )}
    </div>
  );
}

useGLTF.preload('/models/door.glb');
useGLTF.preload('/models/scene2.glb');