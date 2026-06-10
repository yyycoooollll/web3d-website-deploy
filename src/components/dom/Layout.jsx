'use client'

import { useRef, useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'motion/react'
import gsap from 'gsap'
import useSceneStore from '@/store/sceneStore'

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
      {/* Audio Splash Screen - Entry Point */}
      <AnimatePresence>
        {showAudioSplash && (
          <motion.div
            key="audio-splash"
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            onClick={handleAudioSplashClick}
            onPointerUp={handleAudioSplashClick}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'black',
            }}
          >
            <button
              onClick={handleAudioSplashClick}
              style={{
                position: 'relative',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label="Play audio"
            >
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1 }}
                style={{
                  textAlign: 'center',
                }}
              >
                <p
                  style={{
                    fontSize: '16px',
                    fontFamily: 'ZiYueYingYinSong, serif',
                    letterSpacing: '0.12em',
                    color: 'rgba(255,255,255,0.6)',
                    textTransform: 'uppercase',
                    margin: 0,
                    marginBottom: '8px',
                  }}
                >
                  Click to play
                </p>
                <p
                  style={{
                    fontSize: '48px',
                    fontFamily: 'ZiYueYingYinSong, serif',
                    fontStyle: 'italic',
                    letterSpacing: '0.05em',
                    color: '#ffffff',
                    margin: 0,
                  }}
                >
                  audio
                </p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.3 }}
                transition={{ duration: 1.5, repeat: Infinity }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.2)',
                }}
              />
            </button>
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
    </div>
  )
}

export { Layout }
