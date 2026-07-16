'use client'

import { useRef, useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'motion/react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, Html } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import useSceneStore from '@/store/sceneStore'
import useAssetPreloader from '@/hooks/useAssetPreloader'
import HeadParticleBackground from '@/components/airaw/HeadParticleBackground'
import CameraController from '@/components/airaw/CameraController'
import DustText from '@/components/airaw/DustText'
import ActionHint from '@/components/airaw/ActionHint'
import AltarModel from '@/components/airaw/AltarModel'
import InteractivePOI from '@/components/airaw/InteractivePOI'
import ArtifactOverlay from '@/components/airaw/ArtifactOverlay'
import FadeTransition from '@/components/airaw/FadeTransition'
import PreloadAssets from '@/components/airaw/PreloadAssets'
import LoadingScreen from '@/components/airaw/LoadingScreen'
import { altarArtifacts } from '@/data/AltarData'

const Scene = dynamic(() => import('@/components/canvas/Scene'), { ssr: false })

function AltarDebugView({ onArtifactArrive, onExit }) {
  const { camera } = useThree();
  const [camPos, setCamPos] = useState([0, 0, 3]);
  const [camRotDeg, setCamRotDeg] = useState([0, 0, 0]);
  const initialCamRef = useRef(null);

  useEffect(() => { window.__altarCamera = camera; return () => { window.__altarCamera = null; }; }, [camera]);

  // 记录最初始相机位置，退出按键始终回到此处
  useEffect(() => {
    if (!initialCamRef.current) {
      initialCamRef.current = { pos: camera.position.clone(), rot: camera.rotation.clone() };
    }
  }, [camera]);

  useEffect(() => {
    const id = setInterval(() => {
      setCamPos([camera.position.x, camera.position.y, camera.position.z]);
      setCamRotDeg([
        THREE.MathUtils.radToDeg(camera.rotation.x),
        THREE.MathUtils.radToDeg(camera.rotation.y),
        THREE.MathUtils.radToDeg(camera.rotation.z),
      ]);
    }, 200);
    return () => clearInterval(id);
  }, [camera]);

  const handleArrive = (artifact) => {
    if (artifact && onArtifactArrive) {
      // 始终保存到最初的初始相机位置
      if (initialCamRef.current) {
        window.__altarSavedCam = { pos: initialCamRef.current.pos.clone(), rot: initialCamRef.current.rot.clone() };
      }
      onArtifactArrive(artifact);
    }
  };

  return (
    <>
      <color attach="background" args={['#000000']} />
      <ambientLight intensity={2.8} />
      <pointLight position={[3, 4, 5]} intensity={6.9} color="#fff2c9" />
      <AltarModel position={[0.35, -1.14, -0.75]} rotation={[-2 * Math.PI / 180, -38 * Math.PI / 180, 0]} scale={0.7} enablePick />
      <OrbitControls />

      {altarArtifacts.map((artifact, idx) => (
        <InteractivePOI
          key={artifact.id}
          id={artifact.id}
          name={artifact.name}
          colorIndex={idx}
          position={artifact.poiPosition}
          camTargetPos={artifact.camTargetPos}
          camTargetRot={artifact.camTargetRot}
          artifact={artifact}
          onArrive={handleArrive}
        />
      ))}

      {/* 相机调试已隐藏 */}
      {false && (
        <Html fullscreen style={{ pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', bottom: 16, left: 16, background: 'rgba(0,0,0,0.75)', color: '#0f0', fontFamily: 'monospace', fontSize: 13, padding: '8px 14px', borderRadius: 6 }}>
            相机位置: [{camPos[0].toFixed(2)}, {camPos[1].toFixed(2)}, {camPos[2].toFixed(2)}]<br />
            相机旋转: [{camRotDeg[0].toFixed(1)}°, {camRotDeg[1].toFixed(1)}°, {camRotDeg[2].toFixed(1)}°]
          </div>
        </Html>
      )}
    </>
  );
}

const Layout = ({ children }) => {
  const ref = useRef()
  const pathname = usePathname()
  const { sceneState, showClickTip, whiteScreenOpacity, onMapDissolveComplete, setAudioUnlocked, splashResetCounter } = useSceneStore()
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const textParallaxRef = useRef({ x: 0, y: 0 })
  const animationFrameRef = useRef(null)
  const [showAudioSplash, setShowAudioSplash] = useState(true)
  const [showMainContent, setShowMainContent] = useState(false)
  const [whiteOverlay, setWhiteOverlay] = useState(0)
  const bgmRef = useRef(null)
  const clickSfxRef = useRef(null)
  const hasStartedRef = useRef(false)
  const [isStarted, setIsStarted] = useState(false)
  const [textStage, setTextStage] = useState(0)
  const [isDissolving, setIsDissolving] = useState(false)
  const [debugAltar, setDebugAltar] = useState(false)
  const [activeArtifact, setActiveArtifact] = useState(null)
  const [altarSceneActive, setAltarSceneActive] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [targetScene, setTargetScene] = useState(null)

  // 资源预加载：所有资产下载完毕才能继续
  const { progress: preloadProgress, complete: preloadComplete } = useAssetPreloader()

  // 场景切换：外部调用 window.__enterAltar() 触发黑屏转场
  const switchScene = (scene) => {
    setTargetScene(scene);
    setIsTransitioning(true);
  };
  const handleFadeComplete = () => {
    if (targetScene === 'altar') setAltarSceneActive(true);
    else setAltarSceneActive(false);
    setIsTransitioning(false);
  };
  useEffect(() => { window.__enterAltar = () => switchScene('altar'); return () => { window.__enterAltar = null; }; }, []);
  const headphoneRef = useRef(null)

  // 监听 splashResetCounter：回到网页最开始
  useEffect(() => {
    if (splashResetCounter === 0) return;
    // 停止 BGM
    if (bgmRef.current) {
      try {
        bgmRef.current.pause();
        bgmRef.current.currentTime = 0;
      } catch (e) { /* ignore */ }
    }
    // 重置所有 Layout 状态
    setShowAudioSplash(true);
    setShowMainContent(false);
    setIsStarted(false);
    setTextStage(0);
    setIsDissolving(false);
    hasStartedRef.current = false;
    setAltarSceneActive(false);
    setIsTransitioning(false);
    setTargetScene(null);
    setActiveArtifact(null);
    setDebugAltar(false);
  }, [splashResetCounter]);

  // 耳机图标沙化消失
  useEffect(() => {
    if (isStarted && headphoneRef.current) {
      gsap.to(headphoneRef.current, {
        duration: 1.5,
        x: () => (Math.random() - 0.5) * 200,
        y: () => (Math.random() - 0.5) * 200 - 80,
        rotation: () => (Math.random() - 0.5) * 90,
        opacity: 0,
        scale: 0,
        filter: 'blur(12px) brightness(1.3) contrast(1.1)',
        ease: 'power2.inOut',
      });
    }
  }, [isStarted]);

  // 仅解锁音频，不跳转场景
  const unlockAudio = () => {
    if (hasStartedRef.current) return
    hasStartedRef.current = true

    const mainAudio = new Audio('/audio/bgm_main.m4a')
    mainAudio.loop = true
    mainAudio.volume = 1.0
    mainAudio.play().catch((e) => console.warn('[Layout] main play blocked:', e))
    bgmRef.current = mainAudio
    window.__mainBgmAudio = mainAudio

    setAudioUnlocked(true)

    const clickSfx = new Audio('/audio/multimedia_button_click_018.mp3')
    clickSfx.volume = 0.6
    clickSfxRef.current = clickSfx
    window.__clickSfx = clickSfx
  }

  // 多阶段文字点击 → 依次消散并展示下一段文字，最后进入下一环
  const handleProceed = () => {
    if (isDissolving) return
    setIsDissolving(true)
    setTimeout(() => {
      if (textStage === 2) {
        // 最后一段文字消散 → 进入主内容
        setShowMainContent(true)
        setShowAudioSplash(false)
        setWhiteOverlay(0)
      } else {
        setTextStage((s) => s + 1)
        setIsDissolving(false)
      }
    }, 2000)
  }

  // 判断是否为测试路由，不显示默认 Scene
  const isTestRoute = pathname?.includes('/test-') || pathname?.includes('/direct-splat') || pathname?.includes('/pure-splat') || pathname?.includes('/splat-demo')

  useEffect(() => {
    console.log('[Layout] Pathname:', pathname, 'isTestRoute:', isTestRoute);
  }, [pathname, isTestRoute])

  // 全局鼠标点击音效
  useEffect(() => {
    const handleClick = () => {
      if (clickSfxRef.current) {
        clickSfxRef.current.currentTime = 0;
        clickSfxRef.current.play().catch(() => { });
      }
    };
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  // 禁用右键菜单
  useEffect(() => {
    const preventContext = (e) => e.preventDefault();
    window.addEventListener('contextmenu', preventContext);
    return () => window.removeEventListener('contextmenu', preventContext);
  }, []);

  // Cleanup BGM on unmount
  useEffect(() => {
    return () => {
      if (bgmRef.current) {
        try {
          gsap.to(bgmRef.current, {
            volume: 0.0,
            duration: 1,
            onComplete() {
              bgmRef.current.pause()
            },
          })
        } catch (e) { }
      }
    }
  }, [])

  // 鼠标移动监听
  useEffect(() => {
    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1
      const y = (e.clientY / window.innerHeight) * 2 - 1

      // 计算视差偏移（范围：-15px 到 15px）
      textParallaxRef.current.x = -x * 15
      textParallaxRef.current.y = y * 15

      setMousePos({ x: textParallaxRef.current.x, y: textParallaxRef.current.y })
    }

    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  return (
    <div
      ref={ref}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >      {/* Altar 视图（调试入口 + 场景切换共用） */}
      {(debugAltar || altarSceneActive) && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, backgroundColor: '#000' }}>
          <Canvas camera={{ position: [0, 0, 3], fov: 50, near: 0.01, zoom: 1.8 }}>
            <AltarDebugView
              onArtifactArrive={setActiveArtifact}
              onExit={() => switchScene('scene2')}
            />
          </Canvas>
          {!altarSceneActive && (
            <button
              onClick={() => { setDebugAltar(false); setActiveArtifact(null); }}
              style={{ position: 'absolute', top: 16, right: 16, zIndex: 100000, background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '6px 16px', cursor: 'pointer', fontSize: 13 }}
            >
              关闭调试
            </button>
          )}
          {altarSceneActive && (
            <button
              onClick={() => switchScene('scene2')}
              style={{ position: 'absolute', top: 16, right: 16, zIndex: 100000, background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '6px 16px', cursor: 'pointer', fontSize: 13 }}
            >
              返回场景
            </button>
          )}
          {activeArtifact && (
            <>
              <ArtifactOverlay artifact={activeArtifact} onClose={() => setActiveArtifact(null)} />
              <button
                onClick={() => {
                  const cam = window.__altarCamera;
                  const saved = window.__altarSavedCam;
                  if (cam && saved) {
                    gsap.to(cam.position, { x: saved.pos.x, y: saved.pos.y, z: saved.pos.z, duration: 1.5, ease: 'power2.inOut' });
                    gsap.to(cam.rotation, { x: saved.rot.x, y: saved.rot.y, z: saved.rot.z, duration: 1.5, ease: 'power2.inOut' });
                  }
                  setActiveArtifact(null);
                }}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  zIndex: 100001,
                  background: 'rgba(255,255,255,0.12)',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.25)',
                  borderRadius: 20,
                  padding: '6px 24px',
                  cursor: 'pointer',
                  fontSize: 14,
                  letterSpacing: 2,
                }}
              >
                退出
              </button>
            </>
          )}
        </div>
      )}
      {/* Audio Splash Screen - Entry Point with 3D Particle Background */}
      <AnimatePresence>
        {showAudioSplash && (
          <motion.div
            key="audio-splash"
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9999,
              backgroundColor: 'black',
            }}
          >
            {/* Altar 调试入口按钮 (暂时隐藏)
            <button
              onClick={(e) => { e.stopPropagation(); setDebugAltar(true); }}
              style={{
                position: 'absolute',
                top: 16,
                left: 16,
                zIndex: 100,
                background: 'rgba(255,255,255,0.08)',
                color: 'rgba(255,255,255,0.5)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 8,
                padding: '4px 12px',
                cursor: 'pointer',
                fontSize: 12,
                pointerEvents: 'auto',
              }}
            >
              Altar 调试
            </button>
            */}

            {/* Layer 1: 3D Head Particle Background */}
            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1 }}>
              <LoadingScreen preloadProgress={preloadProgress} preloadComplete={preloadComplete} />
              <Canvas>
                <PreloadAssets />
                <CameraController isStarted={isStarted} />
                <ambientLight intensity={2.5} />
                <HeadParticleBackground isStarted={isStarted} />
              </Canvas>
            </div>

            {/* Layer 2: Stage 1 Click Target — 预加载未完成时禁用点击 */}
            {!isStarted && (
              <div
                onClick={preloadComplete ? () => { unlockAudio(); setIsStarted(true); } : undefined}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  zIndex: 2,
                  cursor: preloadComplete ? 'pointer' : 'default',
                  pointerEvents: preloadComplete ? 'auto' : 'none',
                }}
              />
            )}

            {/* Stage 2: 全屏点击推进文字阶段 */}
            {isStarted && !isDissolving && textStage < 3 && (
              <div
                onClick={handleProceed}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  zIndex: 4,
                  cursor: 'pointer',
                  pointerEvents: 'auto',
                }}
              />
            )}

            {/* 耳机图标：模型居中下方，渐显 */}
            <motion.img
              ref={headphoneRef}
              src="/icons/headphone.png"
              alt="headphone"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8, duration: 1.2, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                left: '50%',
                top: '60%',
                transform: 'translate(-50%, -50%)',
                width: '200px',
                height: 'auto',
                zIndex: 3,
                pointerEvents: 'none',
                filter: 'brightness(1.3) contrast(1.1)',
              }}
            />

            {/* 图标下方文字 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.0, duration: 1.4, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                left: '50%',
                top: '70%',
                transform: 'translateX(-50%)',
                zIndex: 3,
                pointerEvents: 'none',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1px',
              }}
            >
              <div style={{ margin: 0, fontFamily: 'Alata, sans-serif', fontSize: '20px', color: '#FFFFFF', letterSpacing: '1px' }}>
                <DustText isStarted={isStarted}>Use headphones for the best experience</DustText>
              </div>
              <div style={{ margin: 0, fontFamily: 'Noto Serif SC, serif', fontSize: '20px', color: '#FFFFFF', letterSpacing: '1px' }}>
                <DustText isStarted={isStarted}>佩戴耳机以获得更好的体验</DustText>
              </div>
              <div style={{ margin: 0, fontFamily: 'Alef, sans-serif', fontSize: '15px', color: '#C0C1BD', marginTop: '4px' }}>
                <DustText isStarted={isStarted}>This precious family memory that I want to write it down.</DustText>
              </div>
              <div style={{ margin: 0, fontFamily: 'Noto Serif SC, serif', fontSize: '15px', color: '#C0C1BD' }}>
                <DustText isStarted={isStarted}>这是一段珍贵的家族记忆，我想要把它记录下来</DustText>
              </div>
              <div style={{ margin: 0, fontFamily: 'Signatura, cursive', fontSize: '28px', fontWeight: 600, color: '#8E4C43', marginTop: '12px' }}>
                <DustText isStarted={isStarted}>2026 Graduation artwork by Yunyou Ye</DustText>
              </div>
              <div style={{ margin: 0, fontFamily: 'Alef, sans-serif', fontSize: '15px', color: '#FFFFFF' }}>
                <DustText isStarted={isStarted}>Intereactive web</DustText>
              </div>
            </motion.div>

            {/* Stage 1 交互提示：加载中显示进度，完成后显示点击提示 */}
            {!isStarted && (
              preloadComplete ? (
                <ActionHint
                  text="点击任意位置继续"
                  style={{ position: 'absolute', top: '67%', left: '50%', transform: 'translate(-50%, 0)', zIndex: 3 }}
                />
              ) : (
                <div style={{
                  position: 'absolute', top: '67%', left: '50%', transform: 'translate(-50%, 0)',
                  zIndex: 3, textAlign: 'center', pointerEvents: 'none',
                }}>
                  {/* 进度条 */}
                  <div style={{
                    width: '220px', height: '2px', background: 'rgba(255,255,255,0.08)',
                    borderRadius: 1, margin: '0 auto 10px', overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${preloadProgress}%`, height: '100%',
                      background: 'linear-gradient(90deg, rgba(255,255,255,0.15), rgba(255,255,255,0.4))',
                      borderRadius: 1,
                      transition: 'width 0.3s ease',
                    }} />
                  </div>
                  {/* 进度文字 */}
                  <span style={{
                    color: 'rgba(255,255,255,0.35)', fontSize: '12px',
                    letterSpacing: '3px', fontFamily: 'Inter, sans-serif',
                  }}>
                    资源加载中 {preloadProgress}%
                  </span>
                </div>
              )
            )}

            {/* 第二阶段文字（原文）：运镜完成后右侧居中渐显 */}
            {isStarted && textStage === 0 && (
              <div
                onClick={handleProceed}
                style={{
                  position: 'absolute',
                  right: '6%',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  zIndex: 5,
                  cursor: isDissolving ? 'default' : 'pointer',
                  maxWidth: '704px',
                  textAlign: 'left',
                }}
              >
                <div style={{
                  margin: 0,
                  fontFamily: 'Noto Serif SC, serif',
                  fontSize: '32px',
                  lineHeight: '46px',
                  color: '#FFFFFF',
                  textIndent: '2em',
                }}>
                  <DustText isStarted={isDissolving}>在一楼的杂物间里，供奉着一座神坛，神坛因奶奶而起，据奶奶说，玉皇大帝、太上老君等众神住在那里。</DustText>
                </div>
                <div style={{
                  margin: 0,
                  marginTop: '8px',
                  fontFamily: 'Noto Serif SC, serif',
                  fontSize: '32px',
                  lineHeight: '46px',
                  color: '#FFFFFF',
                  textIndent: '2em',
                }}>
                  <DustText isStarted={isDissolving}>从我幼时记忆里，这个家族里的生活就和这个神坛有着切不断的联系。</DustText>
                </div>

                {!isDissolving && (
                  <ActionHint
                    text="点击继续"
                    style={{ marginTop: '20px' }}
                  />
                )}
              </div>
            )}

            {/* 故事段落一 */}
            {textStage === 1 && (
              <div
                onClick={handleProceed}
                style={{
                  position: 'absolute',
                  right: '6%',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  zIndex: 5,
                  cursor: isDissolving ? 'default' : 'pointer',
                  maxWidth: '704px',
                  textAlign: 'left',
                }}
              >
                <div style={{
                  margin: 0,
                  fontFamily: 'Noto Serif SC, serif',
                  fontSize: '32px',
                  lineHeight: '46px',
                  color: '#FFFFFF',
                  textIndent: '2em',
                }}>
                  <DustText isStarted={isDissolving}>一位四十多岁的女人，深受疾病不愈的困扰，找到奶奶这来问仙。奶奶算出是一位吃药身亡的鬼魂跟着她，于是便烧纸钱将其送走。许久后女人前来道谢，已经面色红润、胖了不少。</DustText>
                </div>

                {!isDissolving && (
                  <ActionHint
                    text="点击继续"
                    style={{ marginTop: '20px' }}
                  />
                )}
              </div>
            )}

            {/* 故事段落二 */}
            {textStage === 2 && (
              <div
                onClick={handleProceed}
                style={{
                  position: 'absolute',
                  right: '6%',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  zIndex: 5,
                  cursor: isDissolving ? 'default' : 'pointer',
                  maxWidth: '704px',
                  textAlign: 'left',
                }}
              >
                <div style={{
                  margin: 0,
                  fontFamily: 'Noto Serif SC, serif',
                  fontSize: '32px',
                  lineHeight: '46px',
                  color: '#FFFFFF',
                  textIndent: '2em',
                }}>
                  <DustText isStarted={isDissolving}>一位被鬼魂缠身的大叔，因面容枯槁、走路打颤来寻奶奶。奶奶算出是他已故多年的叔叔想找他作伴，便为他做了收魂仪式，备好了桃条、竹叶、茅草、米、鸡蛋，让他带一件贴身衣服来；仪式后供奉三天，再让他把米和鸡蛋蒸了吃，用那些植物沾水洗澡。许久后大叔前来道谢，已经恢复正常，过年还特意来探望奶奶。</DustText>
                </div>

                {!isDissolving && (
                  <ActionHint
                    text="点击继续"
                    style={{ marginTop: '20px' }}
                  />
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* White Fade Overlay */}
      <motion.div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 9998,
          backgroundColor: 'white',
          opacity: whiteOverlay,
          pointerEvents: 'none',
        }}
      />

      {showMainContent && children}
      {showMainContent && !isTestRoute && (
        <Scene
          onMapDissolveComplete={onMapDissolveComplete}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            pointerEvents: 'auto',
          }}
          eventSource={ref}
          eventPrefix='client'
        />
      )}
      {showMainContent && isTestRoute && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1 }}>
          {children}
        </div>
      )}

      {(sceneState === 'intro' || sceneState === 'map') && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 40,
            background:
              'radial-gradient(circle at center, rgba(255, 255, 255, 0) 38%, rgba(0, 0, 0, 0.22) 68%, rgba(0, 0, 0, 0.62) 88%, rgba(0, 0, 0, 1) 100%)',
          }}
        />
      )}

      {/* 地图灰色蒙版 */}
      {sceneState === 'map' && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 44,
            backgroundColor: 'rgba(96, 96, 96, 0.36)',
            backdropFilter: 'blur(1.5px)',
          }}
        />
      )}

      {/* Click 提示 */}
      {showClickTip && (
        <div
          style={{
            position: 'fixed',
            bottom: '20%',
            left: '50%',
            transform: 'translateX(-50%)',
            fontSize: '12px',
            color: '#666',
            opacity: 1,
            transition: 'opacity 0.6s ease-in-out',
            cursor: 'pointer',
            letterSpacing: '2px',
            fontWeight: 300,
            zIndex: 100,
            pointerEvents: 'auto',
          }}
        >
          Click to continue
        </div>
      )}

      {/* 地图文字层 - 鼠标视差效果 */}
      {sceneState === 'map' && (
        <div
          style={{
            position: 'fixed',
            top: `calc(50% + ${mousePos.y}px)`,
            left: `calc(50% + ${mousePos.x}px)`,
            transform: 'translate(-50%, -50%)',
            fontSize: '34px',
            color: '#ffffff',
            textAlign: 'center',
            opacity: 1,
            transition: 'none',
            pointerEvents: 'none',
            zIndex: 50,
            fontFamily: 'ZiYueYingYinSong, serif',
            fontStyle: 'italic',
            letterSpacing: '0.03em',
            lineHeight: 1.6,
            maxWidth: '90%',
            whiteSpace: 'nowrap',
          }}
        >
          我的奶奶，是一位和平县的客家人
        </div>
      )}

      {/* 白屏转场 */}
      {whiteScreenOpacity > 0 && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: '#ffffff',
            opacity: whiteScreenOpacity,
            pointerEvents: 'none',
            zIndex: 9999,
          }}
        />
      )}
      {/* 场景切换黑屏转场 */}
      <FadeTransition isFading={isTransitioning} onFadeComplete={handleFadeComplete} />
    </div>
  )
}

export { Layout }
