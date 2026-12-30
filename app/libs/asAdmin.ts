import { AdminAnalyticsAccessError, withAdminAnalyticsAccess } from "@/libs/adminAnalyticsAccess"
import supabaseServer from "@/libs/supabaseServer"

/** Runs the operation for a signed-in admin. Anybody else gets null. */
export async function asAdmin<T>(operation: () => Promise<T>) {
  const client = await supabaseServer()
  try {
    return await withAdminAnalyticsAccess(() => client.auth.getUser(), process.env.ADMIN_USER_ID_ARR, operation)
  } catch (error) {
    if (error instanceof AdminAnalyticsAccessError) return null
    throw error
  }
}
