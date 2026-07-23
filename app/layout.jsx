import { Layout } from '@/components/dom/Layout'
import ResetSwCache from '@/components/dom/ResetSwCache'
import { FullscreenToggle } from '@/components/dom/FullscreenToggle'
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
        {/* To avoid FOUT with styled-components wrap Layout with StyledComponentsRegistry https://beta.nextjs.org/docs/styling/css-in-js#styled-components */}
        <ResetSwCache />
        <Layout>{children}</Layout>
        {/* 全局全屏切换控制器 — 固定定位，z-index 最高，不受路由/场景切换影响 */}
        <FullscreenToggle />
      </body>
    </html>
  )
}
