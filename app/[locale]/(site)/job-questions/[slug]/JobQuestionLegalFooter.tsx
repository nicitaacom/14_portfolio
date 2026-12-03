import { FiShield } from "react-icons/fi"

import { getScopedI18n } from "@/locales/server"

import styles from "./JobQuestionnaire.module.css"

const legalLink = "text-cta underline underline-offset-2"

export async function JobQuestionLegalFooter({ title }: { title: string }) {
  const t = await getScopedI18n("jobQuestionPrivacy")
  return (
    <footer
      id="job-question-privacy"
      tabIndex={-1}
      aria-labelledby="job-question-privacy-heading"
      className={`${styles.card} mt-md scroll-mt-[96px] text-sm leading-relaxed text-secondary-foreground`}>
      <h2 id="job-question-privacy-heading" className={styles.sectionHeading}>
        <FiShield aria-hidden="true" size={20} /> {title}
      </h2>
      <p>
        {t("retention", {
          law: (
            <a className={legalLink} href="https://www.gesetze-im-internet.de/stgb/__201.html?level=1">
              {"§ 201 StGB"}
            </a>
          ),
        })}
      </p>
      <p>
        {t("providers", {
          openai: (
            <a
              className={legalLink}
              href="https://help.openai.com/en/articles/8983778-chat-and-file-retention-in-chatgpt">
              {"OpenAI"}
            </a>
          ),
          anthropic: (
            <a
              className={legalLink}
              href="https://privacy.claude.com/en/articles/10023548-how-long-do-you-store-my-data">
              {"Anthropic"}
            </a>
          ),
        })}
      </p>
      <ul className="grid list-disc gap-xs pl-md">
        <li>
          <strong>{t("accessTitle")}</strong> {t("access")}
        </li>
        <li>
          <strong>{t("rectificationTitle")}</strong> {t("rectification")}
        </li>
        <li>
          <strong>{t("erasureTitle")}</strong> {t("erasure")}
        </li>
        <li>
          <strong>{t("responseTitle")}</strong>{" "}
          {t("response", {
            gdpr: (
              <a className={legalLink} href="https://eur-lex.europa.eu/eli/reg/2016/679/">
                {t("gdpr")}
              </a>
            ),
          })}
        </li>
      </ul>
      <p>
        {t("contact", {
          email: (
            <a className={legalLink} href="mailto:legal@nicitaa.com">
              {"legal@nicitaa.com"}
            </a>
          ),
          phone: <strong>0259</strong>,
        })}
      </p>
      <p>{t("employers")}</p>
    </footer>
  )
}
