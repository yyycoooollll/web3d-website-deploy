'use client'

import { useRef, useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'motion/react'
import { Canvas } from '@react-three/fiber'
import gsap from 'gsap'
import useSceneStore from '@/store/sceneStore'
import HeadParticleBackground from '@/components/airaw/HeadParticleBackground'
import CameraController from '@/components/airaw/CameraController'

const Scene = dynamic(() => import('@/components/canvas/Scene'), { ssr: false })

const Layout = ({ children }) => {
  const ref = useRef()
  const pathname = usePathname()
  const { sceneState, showClickTip, whiteScreenOpacity, onMapDissolveComplete, setAudioUnlocked } = useSceneStore()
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

  // 判断是否为测试路由，不显示默认 Scene
  const isTestRoute = pathname?.includes('/test-') || pathname?.includes('/direct-splat') || pathname?.includes('/pure-splat') || pathname?.includes('/splat-demo')

  useEffect(() => {
    console.log('[Layout] Pathname:', pathname, 'isTestRoute:', isTestRoute);
  }, [pathname, isTestRoute])

  // Handle audio splash screen click
  const handleAudioSplashClick = () => {
    if (hasStartedRef.current) return
    hasStartedRef.current = true
    setShowMainContent(true)
    setShowAudioSplash(false)
    setWhiteOverlay(0)

    // 必须在用户手势中直接 play() 解锁浏览器 AudioContext
    const mainAudio = new Audio('/audio/bgm_main.m4a')
    mainAudio.loop = true
    mainAudio.volume = 1.0
    mainAudio.play().catch((e) => console.warn('[Layout] main play blocked:', e))
    bgmRef.current = mainAudio
    window.__mainBgmAudio = mainAudio

    setAudioUnlocked(true)

    // 预加载点击音效
    const clickSfx = new Audio('/audio/multimedia_button_click_018.mp3')
    clickSfx.volume = 0.6
    clickSfxRef.current = clickSfx
  }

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
        overflow: 'auto',
        touchAction: 'auto',
      }}
    >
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
            {/* Layer 1: 3D Head Particle Background */}
            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1 }}>
              <Canvas>
                <CameraController isStarted={isStarted} />
                <ambientLight intensity={2.5} />
                <HeadParticleBackground isStarted={isStarted} />
              </Canvas>
            </div>

            {/* Layer 2: Click Target Overlay */}
            <div
              onClick={() => setIsStarted(true)}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                zIndex: 2,
                cursor: 'pointer',
                pointerEvents: 'auto',
              }}
            />

            {/* 耳机图标：模型居中下方，渐显 */}
            <motion.img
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
              <p style={{ margin: 0, fontFamily: 'Alata, sans-serif', fontSize: '20px', color: '#FFFFFF', letterSpacing: '1px' }}>
                Use headphones for the best experience
              </p>
              <p style={{ margin: 0, fontFamily: 'Noto Serif SC, serif', fontSize: '20px', color: '#FFFFFF', letterSpacing: '1px' }}>
                佩戴耳机以获得更好的体验
              </p>
              <p style={{ margin: 0, fontFamily: 'Alef, sans-serif', fontSize: '15px', color: '#C0C1BD', marginTop: '4px' }}>
                This precious family memory that I want to write it down.
              </p>
              <p style={{ margin: 0, fontFamily: 'Noto Serif SC, serif', fontSize: '15px', color: '#C0C1BD' }}>
                这是一段珍贵的家族记忆，我想要把它记录下来
              </p>
              <p style={{ margin: 0, fontFamily: 'Signatura, cursive', fontSize: '28px', fontWeight: 600, color: '#8E4C43', marginTop: '12px' }}>
                2026 Graduation artwork by{' '}
                <span style={{ color: '#FFFFFF' }}>Yunyou Ye</span>
              </p>
              <p style={{ margin: 0, fontFamily: 'Alef, sans-serif', fontSize: '15px', color: '#FFFFFF' }}>
                Intereactive web
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Font-face for Signatura */}
      <style>{`
        @font-face {
          font-family: 'Signatura';
          src: url('/fonts/Signatura-Monoline-3.ttf') format('truetype');
        }
      `}</style>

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
    </div>
  )
}

export { Layout }
