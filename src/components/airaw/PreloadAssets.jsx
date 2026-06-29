'use client'

import { useGLTF } from '@react-three/drei'

// ── 核心 3D 模型预加载 ──
// 在模块加载时即触发，浏览器会缓存到 HTTP cache
useGLTF.preload('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/door.glb')
useGLTF.preload('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/hometown.glb')
useGLTF.preload('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/scene2.glb')
useGLTF.preload('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/altar.glb')
useGLTF.preload('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/head.glb')
useGLTF.preload('https://my-web-assets-1390392581.cos.ap-guangzhou.myqcloud.com/shaman%20asserts/models/Shrine Room.glb')

/**
 * 空组件，仅用于触发模块级 preload。
 * 在 Layout 或主页面中导入即可。
 */
export default function PreloadAssets() {
  return null
}
