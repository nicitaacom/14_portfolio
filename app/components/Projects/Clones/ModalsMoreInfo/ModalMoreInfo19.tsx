"use client"

import { useScopedI18n } from "@/locales/client"

import { trackedProjectsMap } from "@/data/repos"
import { ModalMoreInfo } from "@/components/Modals/ModalMoreInfo"

export default function ModalMoreInfo19() {
  const project = trackedProjectsMap["project-19-spotify-clone"]

  const t = useScopedI18n("projectModal")

  return (
    <ModalMoreInfo
      modalQuery="19MoreInfo"
      label="19_spotify-clone"
      siteUrl="https://github.com/Nicitaa/15_HooBank"
      taskLabel={t("project19Task")}
      stack={project.stack}
      deadline={t("noDeadline")}
      collaborators={[{ description: t("wholeSite") }]}
    />
  )
}
