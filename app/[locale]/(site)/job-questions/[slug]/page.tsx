import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { readPublicJobQuestionLink } from "@/libs/jobQuestionsDatabase"
import { getOutreachCountryLabels } from "@/libs/jobQuestionOutreach"
import { DEFAULT_LOCALE } from "@/locales/config"
import { isLocale } from "@/locales/helpers"
import { jobQuestionFormCopy } from "@/locales/jobQuestionForm"

import { JobQuestionForm, JobQuestionFormStatus } from "./JobQuestionForm"
import { JobQuestionLegalFooter } from "./JobQuestionLegalFooter"
import styles from "./JobQuestionnaire.module.css"

type Props = { params: Promise<{ locale: string; slug: string }> }

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const copy = jobQuestionFormCopy[isLocale(locale) ? locale : DEFAULT_LOCALE]
  return { title: copy.metadataTitle, robots: { index: false, follow: false } }
}

export default async function JobQuestionsPage({ params }: Props) {
  const { slug, locale } = await params
  if (!isLocale(locale)) notFound()

  const copy = jobQuestionFormCopy[locale]
  const link = await readPublicJobQuestionLink(slug).catch(() => undefined)
  if (link === null) notFound()

  return (
    <main
      lang={locale === "ua" ? "uk" : locale}
      className={`${styles.page} mx-auto w-full max-w-[820px] px-sm pb-lg tablet:px-md`}>
      {link === undefined ? (
        <section className={styles.card}>
          <h1 className={styles.title}>{copy.temporaryTitle}</h1>
          <p className="text-sm text-secondary-foreground">{copy.tryLater}</p>
        </section>
      ) : link.status === "completed" ? (
        <JobQuestionFormStatus status="completed" />
      ) : (
        <JobQuestionForm key={slug} form={link.question_set} slug={slug} countryLabels={getOutreachCountryLabels(locale)} />
      )}
      <JobQuestionLegalFooter title={copy.privacy} />
    </main>
  )
}
