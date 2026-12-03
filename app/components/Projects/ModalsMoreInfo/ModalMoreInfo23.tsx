"use client"

import { ModalMoreInfo } from "@/components/Modals/ModalMoreInfo"
import { trackedProjectsMap } from "@/data/repos"
import { useProjectAchievements } from "@/hooks/useProjectAchievements"
import { useScopedI18n } from "@/locales/client"
import { project23Achievements } from "@/data/project23Achievements"

export default function ModalMoreInfo23() {
  const project = trackedProjectsMap["project-23-store"]

  const t = useScopedI18n("projectModal")

  const achievements = useProjectAchievements(project23Achievements)

  return (
    <ModalMoreInfo
      modalQuery="23MoreInfo"
      label="23_store"
      siteUrl="https://github.com/nicitaacom/23_store"
      taskLabel={t("project23Task")}
      stack={project.stack}
      deadline={t("oneMonth")}
      collaborators={[{ description: achievements }]}
    />
  )
}
