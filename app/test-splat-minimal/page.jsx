import dynamic from 'next/dynamic'

const SplatMinimalCanvas = dynamic(() => import('@/components/airaw/SplatMinimalCanvas'), {
  ssr: false,
  loading: () => <div className="flex h-screen w-full items-center justify-center bg-black text-white">Loading 3D Scene...</div>,
})

export default function TestSplatMinimalPage() {
  return (
    <main className="w-full h-screen">
      <SplatMinimalCanvas />
    </main>
  )
}
