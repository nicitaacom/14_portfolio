import { localeLoaders } from "@/locales/config"
import { resolveRequestLocale } from "@/locales/server"

export default async function NotFound() {
  const locale = await resolveRequestLocale()
  const { notFound } = (await localeLoaders[locale]()).default
  return (
    <main className="site-not-found absolute inset-0 flex items-center justify-center px-md">
      <div className="site-not-found-card relative">
        <span className="site-not-found-mark hidden" aria-hidden="true">
          404
        </span>
        <h1 className="text-lg whitespace-nowrap">{notFound.title}</h1>
      </div>
    </main>
  )
}
