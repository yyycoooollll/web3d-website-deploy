'use client'

import { useGLTF } from '@react-three/drei'

// ── 核心 3D 模型预加载 ──
// 在模块加载时即触发，浏览器会缓存到 HTTP cache
useGLTF.preload('/models/door.glb')
useGLTF.preload('/models/hometown.glb')
useGLTF.preload('/models/scene2.glb')
useGLTF.preload('/models/altar.glb')
useGLTF.preload('/models/head.glb')
useGLTF.preload('/models/Shrine Room.glb')

/**
 * 空组件，仅用于触发模块级 preload。
 * 在 Layout 或主页面中导入即可。
 */
export default function PreloadAssets() {
  return null
}
