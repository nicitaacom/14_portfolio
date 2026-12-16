import "./globals.css"
import "./styles/theme-core.css"
import "./styles/theme-crazy-mechanics.css"
import "./styles/theme-halloween.css"
import "./styles/theme-new-year.css"

import type { Metadata } from "next"
import Script from "next/script"

import { SeasonalThemeLifecycle } from "@/components/SeasonalThemeLifecycle"
import { JOB_QUESTION_PATHS } from "@/consts/JOB_QUESTION_PATHS"
import { localeLoaders } from "@/locales/config"
import { resolveRequestLocale } from "@/locales/server"
import { resolveSeasonalTheme } from "@/utils/resolveSeasonalTheme"

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveRequestLocale()
  const { interfaceText } = (await localeLoaders[locale]()).default
  return {
    title: interfaceText.portfolioTitle,
    description: interfaceText.portfolioDescription,
    icons: { icon: "/favicon.png" },
  }
}

const seasonalThemesByMonth = Array.from({ length: 12 }, (_, monthIndex) => resolveSeasonalTheme(monthIndex + 1))
// The giveaway loads its own Ads tag only after the visitor opts in.
const privatePathSegments = [...JOB_QUESTION_PATHS.map(path => path.slice(1)), "admin-dashboard", "giveaway"]

const seasonalThemeInitScript = `
  (() => {
    const month = new Date().getMonth() + 1;
    const themesByMonth = ${JSON.stringify(seasonalThemesByMonth)};
    const theme = themesByMonth[month - 1] || "default";
    document.documentElement.dataset.theme = theme;
  })();
`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await resolveRequestLocale()
  return (
    <html lang={locale === "ua" ? "uk" : locale} data-theme="default" suppressHydrationWarning>
      <head>
        <Script id="seasonal-theme" strategy="beforeInteractive">
          {seasonalThemeInitScript}
        </Script>
        {/* Add Google Tag Manager script */}
        <Script
          id="google-tag-manager"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){
              var parts=w.location.pathname.split('/');
              if(${JSON.stringify(privatePathSegments)}.some(function(part){return parts.includes(part);}))return;
              w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','AW-11303856122');
            `,
          }}
        />
      </head>
      <body className="hide-scrollbar font-sans">
        <SeasonalThemeLifecycle />
        <noscript>
          {/* Fallback for browsers with disabled JavaScript */}
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=AW-11303856122"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}></iframe>
        </noscript>
        {children}
      </body>
    </html>
  )
}
