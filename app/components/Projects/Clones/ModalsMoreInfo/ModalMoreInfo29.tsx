"use client"

import { useScopedI18n } from "@/locales/client"
import { ModalMoreInfo } from "@/components/Modals/ModalMoreInfo"
import { trackedProjectsMap } from "@/data/repos"

export default function ModalMoreInfo29() {
  const project = trackedProjectsMap["project-29-ai-companion"]

  const nameT = useScopedI18n("navbarProjects")

  const t = useScopedI18n("projectModal")

  return (
    <ModalMoreInfo
      modalQuery="29MoreInfo"
      label={nameT("p29")}
      siteUrl="https://29-ai-companion.vercel.app/"
      taskLabel={t("project29Task")}
      stack={project.stack}
      deadline={t("twoWeeks")}
      collaborators={[{ description: t("wholeSite") }]}
    />
  )
}
