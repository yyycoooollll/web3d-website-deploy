import dynamic from 'next/dynamic'

const PureSplatCanvas = dynamic(() => import('@/components/airaw/PureSplatCanvas'), {
  ssr: false,
  loading: () => <div className="flex h-screen w-full items-center justify-center bg-black text-white">Loading 3D Scene...</div>,
})

export default function PureSplatPage() {
  return (
    <main className="w-full h-screen">
      <PureSplatCanvas />
    </main>
  )
}
