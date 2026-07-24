import { Layout } from '@/components/dom/Layout'
import ResetSwCache from '@/components/dom/ResetSwCache'
import { FullscreenToggle } from '@/components/dom/FullscreenToggle'
import { Analytics } from '@vercel/analytics/next'
import Script from 'next/script'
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
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-PWVX5PZEKZ" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-PWVX5PZEKZ');`}
        </Script>
      </body>
    </html>
  )
}
