import type en from "@/locales/en"

export type ProjectAchievementKey = keyof typeof en.portfolioAchievements
export type ProjectAchievementGroups = Partial<
  Record<ProjectAchievementKey, Partial<Record<ProjectAchievementKey, string>>>
>
