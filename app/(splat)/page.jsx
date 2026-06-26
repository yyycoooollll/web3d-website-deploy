import dynamic from 'next/dynamic'

const MemorySplatScene = dynamic(() => import('@/components/airaw/MemorySplatScene'), {
  ssr: false,
  loading: () => <div className="flex h-screen w-full items-center justify-center bg-black text-white">Loading 3D Scene...</div>,
})

export default function SplatTest() {
    return (
        <div style={{ width: '100%', height: '100vh', overflow: 'hidden' }}>
            <MemorySplatScene />
        </div>
    )
}
