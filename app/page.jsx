'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import useSceneStore from '@/store/sceneStore'
import styles from './page.module.css'

const AIRawScene = dynamic(() => import('@/components/airaw/AIRawScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen w-full items-center justify-center bg-black">
      <div className="text-white/60 text-sm animate-pulse tracking-widest">LOADING</div>
    </div>
  ),
})

export default function Page() {
  const [animationStage, setAnimationStage] = useState('map')
  const { setOnMapDissolveComplete, sceneState } = useSceneStore()

  useEffect(() => {
    setOnMapDissolveComplete(() => {
      useSceneStore.getState().unlockNode('map_dissolved');
      setAnimationStage('ai_effect');
    })
    return () => {
      setOnMapDissolveComplete(null)
    }
  }, [setOnMapDissolveComplete])

  useEffect(() => {
    if (sceneState === 'ai_effect') {
      setAnimationStage('ai_effect')
    }
  }, [sceneState])

  return (
    <div className={styles.root}>
      {animationStage === 'ai_effect' && (
        <div className={styles.aiOverlay}>
          <AIRawScene />
        </div>
      )}
    </div>
  )
}
