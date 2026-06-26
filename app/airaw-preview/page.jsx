'use client'

import dynamic from 'next/dynamic'

const AIRawScene = dynamic(() => import('@/components/airaw/AIRawScene'), { ssr: false })

export default function AIRawPreviewPage() {
  return <AIRawScene />
}
