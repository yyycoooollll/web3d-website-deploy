import { Layout } from '@/components/dom/Layout'
import ResetSwCache from '@/components/dom/ResetSwCache'
import { FullscreenToggle } from '@/components/dom/FullscreenToggle'
import { Analytics } from '@vercel/analytics/next'
import '@/global.css'

export const metadata = {
  title: 'Shaman — A Digital Journey into Hakka Folk Belief',
  description: 'A digital journey into Hakka folk belief, 2026 graduation artwork by Yunyou Ye',
}

export default function RootLayout({ children }) {
  return (
    <html lang='en' className='antialiased'>
      {/*
        <head /> will contain the components returned by the nearest parent
        head.tsx. Find out more at https://beta.nextjs.org/docs/api-reference/file-conventions/head
      */}
      <head />
      <body>
        <ResetSwCache />
        <Layout>{children}</Layout>
        <FullscreenToggle />
        <Analytics />
      </body>
    </html>
  )
}
