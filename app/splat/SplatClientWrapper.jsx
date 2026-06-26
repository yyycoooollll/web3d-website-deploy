'use client'

import dynamic from 'next/dynamic'

// 双层隔离：在客户端组件内部再进行动态导入，彻底阻断 SSR 链路
const MemorySplatScene = dynamic(() => import('@/components/airaw/MemorySplatScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen w-full items-center justify-center bg-black text-white text-lg">
      Loading 3D Scene...
    </div>
  ),
})

export default function SplatClientWrapper() {
  return (
    <div className="w-full h-screen overflow-hidden">
      <MemorySplatScene />
    </div>
  )
}
