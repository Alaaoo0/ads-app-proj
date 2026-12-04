import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang="ar" dir="rtl">
      <Head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#09090b" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        
        {/* Open Graph Tags for WhatsApp Sharing */}
        <meta property="og:title" content="سوق الإعلانات - أفضل الأغراض المعروضة" />
        <meta property="og:description" content="تصفح أفضل الإعلانات، تواصل معنا مباشرة عبر واتساب، وانزل إعلانك بسهولة." />
        <meta property="og:image" content="https://cdn-icons-png.flaticon.com/512/1170/1170576.png" />
        <meta property="og:type" content="website" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
