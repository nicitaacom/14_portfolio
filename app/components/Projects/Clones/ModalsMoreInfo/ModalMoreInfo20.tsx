"use client"

import { useScopedI18n } from "@/locales/client"

import { trackedProjectsMap } from "@/data/repos"
import { ModalMoreInfo } from "@/components/Modals/ModalMoreInfo"

export default function ModalMoreInfo20() {
  const project = trackedProjectsMap["project-20-flowmazon-clone"]

  const t = useScopedI18n("projectModal")

  return (
    <ModalMoreInfo
      modalQuery="20MoreInfo"
      label="20_flowmazon-clone"
      siteUrl="https://github.com/nicitaacom/20_flowmazon-clone"
      taskLabel={t("project20Task")}
      stack={project.stack}
      deadline={t("noDeadline")}
      collaborators={[{ description: t("wholeSite") }]}
    />
  )
}
