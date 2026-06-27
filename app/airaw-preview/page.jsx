'use client'

import dynamic from 'next/dynamic'

const AIRawScene = dynamic(() => import('@/components/airaw/AIRawScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen w-full items-center justify-center bg-black">
      <div className="text-white/60 text-sm animate-pulse tracking-widest">LOADING</div>
    </div>
  ),
})

export default function AIRawPreviewPage() {
  return <AIRawScene />
}
