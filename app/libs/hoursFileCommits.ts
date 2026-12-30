const REPO = "nicitaacom/14_portfolio"
const BRANCH = "production"
const HOURS_FILE = "app/data/hours-and-applications.ts"
const COMMITS_URL = `https://api.github.com/repos/${REPO}/commits?path=${HOURS_FILE}&sha=${BRANCH}&per_page=100`

// without a token GitHub allows 60 requests an hour, so the list of commits is requested once in 10 minutes
const COMMITS_REVALIDATE_SECONDS = 600

async function getFileAtCommit(sha: string) {
  const url = `https://raw.githubusercontent.com/${REPO}/${sha}/${HOURS_FILE}`
  // a commit never changes, so its file is requested only once
  const response = await fetch(url, { cache: "force-cache", signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`${url} responded with ${response.status}`)
  return response.text()
}

/** hours-and-applications.ts at every commit, newest first. null = the request to GitHub failed. */
export async function getHoursFileCommits(): Promise<string[] | null> {
  try {
    const response = await fetch(COMMITS_URL, {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: COMMITS_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw new Error(`${COMMITS_URL} responded with ${response.status}`)

    const commits = (await response.json()) as { sha: string }[]
    return await Promise.all(commits.map(({ sha }) => getFileAtCommit(sha)))
  } catch (error) {
    console.error("[hoursFileCommits]", error)
    return null
  }
}
