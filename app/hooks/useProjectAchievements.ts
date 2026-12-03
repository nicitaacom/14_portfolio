import type { GroupedAchievements } from "@/components/Modals/ModalMoreInfo"
import type { ProjectAchievementGroups, ProjectAchievementKey } from "@/interfaces/ProjectAchievementGroups"
import { useScopedI18n } from "@/locales/client"

export function useProjectAchievements(groups: ProjectAchievementGroups): GroupedAchievements {
  const t = useScopedI18n("portfolioAchievements")
  return Object.fromEntries(
    Object.entries(groups).map(([group, entries]) => [
      t(group as ProjectAchievementKey),
      Object.fromEntries(Object.entries(entries).map(([entry, url]) => [t(entry as ProjectAchievementKey), url])),
    ]),
  )
}
