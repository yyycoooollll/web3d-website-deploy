import dynamic from 'next/dynamic'

const TestDebugGLCanvas = dynamic(() => import('@/components/airaw/TestDebugGLCanvas'), {
  ssr: false,
  loading: () => <div className="flex h-screen w-full items-center justify-center bg-black text-white">Loading 3D Scene...</div>,
})

export default function TestDebugGLPage() {
  return (
    <main className="w-full h-screen">
      <TestDebugGLCanvas />
    </main>
  )
}
