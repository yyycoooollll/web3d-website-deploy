'use client'

import { useProgress } from '@react-three/drei'
import { useEffect, useState, useRef } from 'react'

/**
 * 沉浸式叙事 Loading 过渡界面
 * - 使用 drei 的 useProgress 获取 Three.js 真实加载进度
 * - 接受 preloadProgress / preloadComplete 显示资产预加载进度
 * - 极简黑底 + 宋体文字，契合民俗历史氛围
 * - 两个加载都完成后延迟 800ms 再淡出
 */
export default function LoadingScreen({ onComplete, preloadProgress = 100, preloadComplete = true }) {
  const { progress, loaded, total } = useProgress()
  const [visible, setVisible] = useState(true)
  const [fadeOut, setFadeOut] = useState(false)
  const hasCompleted = useRef(false)

  // 当 Three.js 加载 + 资产预加载 都完成时才淡出
  const allDone = progress === 100 && preloadComplete

  useEffect(() => {
    if (allDone && !hasCompleted.current) {
      hasCompleted.current = true
      const timer = setTimeout(() => {
        setFadeOut(true)
        setTimeout(() => {
          setVisible(false)
          onComplete?.()
        }, 900)
      }, 800)
      return () => clearTimeout(timer)
    }
  }, [allDone, onComplete])

  if (!visible) return null

  // 显示 Three.js 和资产预加载中较慢的那个进度
  const displayProgress = Math.round(Math.min(progress, preloadProgress))
  const isPreloading = !preloadComplete
  const preloadLabel = isPreloading ? `资源 ${preloadProgress}%` : `${displayProgress}%`
  // 根据进度选择不同的叙事文案
  const getNarrative = (p) => {
    if (p < 25) return 'North'
    if (p < 50) return 'South'
    if (p < 75) return 'East'
    return 'West'
  }

  return (
    <div
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-black pointer-events-none"
      style={{
        opacity: fadeOut ? 0 : 1,
        transition: 'opacity 0.9s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* 微弱的径向光晕 */}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.03) 0%, transparent 70%)',
        }}
      />

      {/* 叙事文字 */}
      <div className="relative z-10 flex flex-col items-center gap-8 w-[90%] max-w-[400px]">
        <p
          className="font-serif text-[clamp(0.75rem,2.5vw,1.2rem)] tracking-[0.3em] text-white/50 text-center break-words"
          style={{
            fontFamily: "'CC0-OradanoMingChaoTi-2', 'ZiYueYingYinSong-2', 'Songti SC', 'Noto Serif SC', serif",
            textShadow: '0 0 24px rgba(255,255,255,0.08)',
          }}
        >
          {getNarrative(displayProgress)}
        </p>

        {/* 进度条 —— 极细线条 */}
        <div className="w-[clamp(120px,40vw,200px)] h-[1px] bg-white/5">
          <div
            className="h-full bg-white/30 transition-all duration-500 ease-out"
            style={{
              width: `${displayProgress}%`,
              boxShadow: '0 0 6px rgba(255,255,255,0.15)',
            }}
          />
        </div>

        {/* 进度数字 */}
        <span
          className="text-[clamp(8px,1.4vw,11px)] tracking-[0.25em] text-white/15"
          style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
        >
          {preloadLabel}
        </span>
      </div>

      {/* 底部装饰线 */}
      <div className="absolute bottom-12 left-1/2 -translate-x-1/2">
        <div className="h-px w-12 bg-white/[0.04]" />
      </div>
    </div>
  )
}

