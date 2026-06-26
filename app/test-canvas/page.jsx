import dynamic from 'next/dynamic'

const TestCanvasComponent = dynamic(() => import('@/components/airaw/TestCanvasComponent'), {
  ssr: false,
  loading: () => <div className="flex h-screen w-full items-center justify-center bg-black text-white">Loading 3D Scene...</div>,
})

export default function TestCanvasPage() {
  return (
    <main className="w-full h-screen">
      <TestCanvasComponent />
    </main>
  )
}
