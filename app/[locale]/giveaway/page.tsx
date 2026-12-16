import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { FiArrowUpRight, FiTerminal, FiTrendingUp, FiZap } from "react-icons/fi"

import { LanguageDropdown } from "@/components/Navbar/LanguageDropdown"
import { inter } from "@/fonts"
import { localeLoaders } from "@/locales/config"
import { isLocale, localizePath } from "@/locales/helpers"
import { GiveawayForm } from "./GiveawayForm"
import styles from "./Giveaway.module.css"

type PageProps = { params: Promise<{ locale: string }> }

async function getGiveawayCopy(params: PageProps["params"]) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const { giveaway } = (await localeLoaders[locale]()).default
  return { locale, giveaway }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { giveaway } = await getGiveawayCopy(params)
  return { title: giveaway.title, description: giveaway.delivery }
}

export default async function GiveawayPage({ params }: PageProps) {
  const { locale, giveaway } = await getGiveawayCopy(params)

  return (
    <div className={`${inter.variable} ${styles.page}`}>
      <header className={styles.header}>
        <Link prefetch={false} href={localizePath("/", locale)}>
          <FiTerminal aria-hidden="true" />
          nicitaacom
        </Link>
        <LanguageDropdown />
      </header>
      <main className={styles.content}>
        <div className={styles.ticket}>
          <section className={styles.poster}>
            <h1>
              {giveaway.first} <span>{giveaway.second}</span>
            </h1>
            <p className={styles.fast}>
              <FiZap aria-hidden="true" />
              {giveaway.fast}
            </p>
            <p className={styles.usage}>
              <FiTrendingUp aria-hidden="true" />
              {giveaway.usage}
            </p>
          </section>
          <GiveawayForm />
        </div>
        <section className={styles.extras} aria-label={giveaway.forEveryone}>
          <a href="https://music.jokik.fi/" target="_blank" rel="noopener noreferrer">
            <span className={styles.music} aria-hidden="true" />
            <div>
              <h2>{giveaway.musicTitle}</h2>
              <p>{giveaway.musicDescription}</p>
            </div>
            <FiArrowUpRight aria-hidden="true" />
          </a>
          <a
            href="https://github.com/nicitaacom/Supamera/releases/tag/v1.0.12"
            target="_blank"
            rel="noopener noreferrer">
            <span className={styles.camera} aria-hidden="true" />
            <div>
              <h2>{giveaway.cameraTitle}</h2>
              <p>{giveaway.cameraDescription}</p>
            </div>
            <FiArrowUpRight aria-hidden="true" />
          </a>
        </section>
      </main>
    </div>
  )
}
