"use server"

import { asAdmin } from "@/libs/asAdmin"
import { getHoursFileCommits } from "@/libs/hoursFileCommits"
import { buildCodingHours } from "../data/codingHoursStats"

/** null = not an admin, or the request to GitHub failed. */
export async function getCodingHoursAction() {
  return asAdmin(async () => {
    const hoursFiles = await getHoursFileCommits()
    return hoursFiles && buildCodingHours(hoursFiles)
  })
}
