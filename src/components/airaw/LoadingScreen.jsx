'use client'

import { useProgress } from '@react-three/drei'
import { useEffect, useState, useRef } from 'react'

/**
 * 沉浸式叙事 Loading 过渡界面
 * - 使用 drei 的 useProgress 获取 Three.js 真实加载进度
 * - 极简黑底 + 宋体文字，契合民俗历史氛围
 * - 完成后延迟 800ms 再淡出
 */
export default function LoadingScreen({ onComplete }) {
  const { progress, loaded, total } = useProgress()
  const [visible, setVisible] = useState(true)
  const [fadeOut, setFadeOut] = useState(false)
  const hasCompleted = useRef(false)

  useEffect(() => {
    if (progress === 100 && !hasCompleted.current) {
      hasCompleted.current = true
      // 延迟 800ms 后开始淡出
      const timer = setTimeout(() => {
        setFadeOut(true)
        // 淡出动画结束后卸载
        setTimeout(() => {
          setVisible(false)
          onComplete?.()
        }, 900)
      }, 800)
      return () => clearTimeout(timer)
    }
  }, [progress, onComplete])

  if (!visible) return null

  const displayProgress = Math.round(progress)
  // 根据进度选择不同的叙事文案
  const getNarrative = (p) => {
    if (p < 30) return '正在唤醒记忆...'
    if (p < 60) return '时空之门缓缓开启...'
    if (p < 90) return '尘埃落定，旧影浮现...'
    return '一切就绪，即将揭晓'
  }

  return (
    <div
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-black"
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
      <div className="relative z-10 flex flex-col items-center gap-8">
        <p
          className="font-serif text-[15px] tracking-[0.3em] text-white/50"
          style={{
            fontFamily: "'CC0-OradanoMingChaoTi-2', 'ZiYueYingYinSong-2', 'Songti SC', 'Noto Serif SC', serif",
            textShadow: '0 0 24px rgba(255,255,255,0.08)',
          }}
        >
          {getNarrative(displayProgress)}
        </p>

        {/* 进度条 —— 极细线条 */}
        <div className="w-48 h-[1px] bg-white/5">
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
          className="text-[10px] tracking-[0.25em] text-white/15"
          style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
        >
          {displayProgress}%
        </span>
      </div>

      {/* 底部装饰线 */}
      <div className="absolute bottom-12 left-1/2 -translate-x-1/2">
        <div className="h-px w-12 bg-white/[0.04]" />
      </div>
    </div>
  )
}

