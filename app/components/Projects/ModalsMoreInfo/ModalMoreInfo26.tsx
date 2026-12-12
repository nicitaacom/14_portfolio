"use client"

import Link from "next/link"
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
      contributionNote={
        <div className="mb-md text-sm font-semibold leading-relaxed">
          <p>
            {t("project26ProtectedTime")}{" "}
            <Link
              className="text-cta underline"
              href="https://www.youtube.com/watch?v=VTjGWCyE0R8&ab_channel=Audiomachine"
              target="_blank"
              rel="noopener noreferrer">
              {t("project26ProtectLink")}
            </Link>
          </p>
          <p>{t("project26ClosedForGood")}</p>
        </div>
      }
      collaborators={[
        {
          imgSrc: webAvatar.src,
          description: achievements,
        },
      ]}
    />
  )
}
