"use client"

import { publicReposMap, trackedProjectsMap } from "@/data/repos"
import { ModalMoreInfo } from "@/components/Modals/ModalMoreInfo"
import { useProjectAchievements } from "@/hooks/useProjectAchievements"
import { useScopedI18n } from "@/locales/client"
import webAvatar from "../../../../public/collaborations/web-avatar.jpg"
import { project26Achievements } from "@/data/project26Achievements"

export default function ModalMoreInfo26() {
  const project = trackedProjectsMap["project-26-hot-delivery"]

  const t = useScopedI18n("projectModal")

  const achievements = useProjectAchievements(project26Achievements)

  return (
    <ModalMoreInfo
      modalQuery="26MoreInfo"
      label="Hot Delivery"
      siteUrl={publicReposMap[26].url}
      taskLabel={t("project26Task")}
      stack={project.stack}
      deadline={t("twoWeeks")}
      collaborators={[
        {
          imgSrc: webAvatar.src,
          description: achievements,
        },
      ]}
    />
  )
}
