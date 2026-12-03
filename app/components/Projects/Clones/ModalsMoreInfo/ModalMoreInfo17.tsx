"use client"

import { useScopedI18n } from "@/locales/client"

import { trackedProjectsMap } from "@/data/repos"
import { ModalMoreInfo } from "@/components/Modals/ModalMoreInfo"

export default function ModalMoreInfo17() {
  const project = trackedProjectsMap["project-17-messenger-clone"]

  const t = useScopedI18n("projectModal")

  return (
    <ModalMoreInfo
      modalQuery="17MoreInfo"
      label="17_messenger-clone"
      siteUrl="https://github.com/nicitaacom/17_messenger-clone"
      taskLabel={t("project17Task")}
      stack={project.stack}
      deadline={t("noDeadline")}
      collaborators={[{ description: t("wholeSite") }]}
    />
  )
}
