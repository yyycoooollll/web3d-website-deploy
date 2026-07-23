import ClientProviders from './ClientProviders'
import '@/global.css'

export const metadata = {
  title: 'Shaman — A Digital Journey into Hakka Folk Belief',
  description: 'A digital journey into Hakka folk belief, 2026 graduation artwork by Yunyou Ye',
}

export default function RootLayout({ children }) {
  return (
    <html lang='en' className='antialiased'>
      <head />
      <body>
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  )
}
