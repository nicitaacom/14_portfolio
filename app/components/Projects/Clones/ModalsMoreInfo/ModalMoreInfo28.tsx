"use client"

import { useScopedI18n } from "@/locales/client"

import { trackedProjectsMap } from "@/data/repos"
import { ModalMoreInfo } from "@/components/Modals/ModalMoreInfo"

export default function ModalMoreInfo28() {
  const project = trackedProjectsMap["project-28-notion-clone"]

  const nameT = useScopedI18n("navbarProjects")
  const t = useScopedI18n("projectModal")

  return (
    <ModalMoreInfo
      modalQuery="28MoreInfo"
      label={nameT("p28")}
      siteUrl="https://github.com/nicitaacom/28_notion-clone"
      taskLabel={t("project28Task")}
      stack={project.stack}
      deadline={t("noDeadline")}
      collaborators={[{ description: t("wholeSite") }]}
    />
  )
}
