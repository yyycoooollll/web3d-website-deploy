import dynamic from 'next/dynamic'

const GSplatViewerCanvas = dynamic(() => import('@/components/airaw/GSplatViewerCanvas'), {
  ssr: false,
  loading: () => <div className="flex h-screen w-full items-center justify-center bg-black text-white">Loading 3D Scene...</div>,
})

export default function TestGSplatPage() {
  return (
    <main className="w-full h-screen">
      <GSplatViewerCanvas />
    </main>
  )
}
