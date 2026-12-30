# Admin Dashboard Click Tracking

## Total dials from Google Drive

The **SMMA** tab displays total calls from cell `B381` of the restricted `accountability 2026.xlsx` workbook. Only the allowlisted admin signed in with the workbook owner's Google account can connect Drive or see the total.

1. Enable the Google Drive API on the Google Cloud project used by the Supabase Google provider. Keep the workbook's general access set to **Restricted**. [Google Drive API setup](https://developers.google.com/workspace/drive/api/quickstart/nodejs)
2. In **Supabase → Authentication → URL Configuration**, add `http://localhost:3014/api/admin/smma/google` for local development and the exact callback URL on the deployed portfolio's origin when deploying. The Google OAuth client continues to use the existing Supabase OAuth callback. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
3. Use the same OAuth client ID and secret as the Supabase Google provider in the server configuration.

```dotenv
GOOGLE_DIALS_CLIENT_ID=<Supabase Google provider client ID>
GOOGLE_DIALS_CLIENT_SECRET=<Supabase Google provider client secret>
```

4. Sign in through **/auth**, open **SMMA**, and choose **Connect Google Drive**. Grant read-only access from the workbook owner's account. The callback encrypts the provider refresh token using the existing server encryption key and saves it in Redis under the verified admin's ID.

SMMA uses the saved Google refresh token and OAuth client credentials to get a Google access token for the Drive request. It reads the saved values from the workbook's `CC` tab, with the linked tab ID and a unique matching worksheet as fallbacks. The report includes the yearly and overall totals, the rates in `B386:B389`, and the monthly tables in `O372:U385` and `O391:U405`. [Google token refresh](https://developers.google.com/identity/protocols/oauth2/web-server#offline)

The tab shares its look with **Job search** (`components/StatsUI.tsx`, `components/StatTrendChart.tsx`, `components/StatsDashboard.module.css`). `buildSMMAMonths` (`data/smmaStats.ts`) turns the monthly table into the charts and the green `+nn` / red `-nn` against the month before. A month in progress gets no change for its calls and appointments, and its calls per day are divided by the days so far.

With Google OAuth in **Testing**, reconnect through SMMA when the Drive grant expires after seven days. The account stays on the test-user list until it is removed. [Google refresh-token expiration](https://developers.google.com/identity/protocols/oauth2#expiration)

## Plan vs reality

The **Plan vs reality** tab shows 2 things per month: his own text about it, and the hours he coded.

```
open the tab -> useCodingHours -> getCodingHoursAction (admin only)
  getHoursFileCommits -> GitHub API: every commit of app/data/hours-and-applications.ts on production
                      -> raw.githubusercontent.com/<sha>: the file at that commit
  buildCodingHours    -> 1 record per month: hours of the month + difference with the month before

choose a month -> Edit -> type or paste -> Save changes
  setPlan -> localStorage.setItem("admin-dashboard-monthly-plans", JSON.stringify({ "2026-11": "Ожидание: ..." }))
  parseMonthlyPlan -> table: 1 goal per row, columns Ожидание | Реальность | Reverse engineer | Reverse engineer real
```

- The month of a commit is the 1st line of the file (`// 2026-11-01 until 2026-11-30`), never the commit date. A month with more commits counts once, with its newest commit.
- Hours of a month = the skill with the most added hours, not the sum: 1 hour of a Next.js project counts for HTML & CSS, Next.js and TypeScript at once.
- The 1st month, and a month after a gap, have no hours: there is no month right before them to compare with.
- GitHub allows 60 requests an hour without a token. The list of commits is requested once in 10 minutes, the file of a commit only once.
- The text is in localStorage of 1 browser. This repo is public, so his numbers never go into a code file.

## Sent emails from outreach-tool

The **SMMA** tab shows "Sent this month" (`month_sent`) and "Sent in total" (`sent`) from outreach-tool's `statsJSON` (user redis) above the calls report.

```
Connect outreach-tool (SentEmailsSection) -> POST /api/admin/smma/outreach-tool -> the tab jumps to
  <OUTREACH_TOOL_URL>/api/accounts/stats/connect?redirect_uri=<this site>/api/admin/smma/outreach-tool&state=...
  (top-level, so outreach-tool gets its eprt cookie)
    no eprt / not logged in -> back with ?error=login -> "Please login to outreach-tool"
    eprt found              -> back with ?token=<userId>.<HMAC> -> redis.set("smma:outreach-tool:<adminId>", token)

each /admin-dashboard open -> getOutreachToolSentEmails(adminId) -> POST <OUTREACH_TOOL_URL>/api/accounts/stats/get-sent { token }
  outreach-tool: token matches -> the eprt in user redis still refreshes with Google -> { sentStats: { sent, month_sent } }
  401 -> "Please login to outreach-tool" + Connect button
```

- The token opens the sent counts only. The eprt never leaves outreach-tool: auth-outreach-tool `/api/sendGmail` sends Gmail for whoever holds an eprt + ept.
- `OUTREACH_TOOL_URL` is a const in `app/libs/outreachToolSentEmails.ts`, never an env - outreach-tool holds no portfolio name, it sends the tab back to `redirect_uri`.

## How it works

`user clicks project link -> TrackedProjectLink sends analytics request -> API inserts one SQL row per click -> /admin-dashboard reads SQL data -> charts show clicks`

- Track only project card links: `demo`, `github`, `figma`, `youtube`
- Do not track `More info`
- Every valid project link click should create one row
- Day uses user timezone from `moment.tz.guess()`
- Dashboard read flow: `Component -> hook -> ProjectClicksSDK -> API -> DB`
- `Monthly` = last 30 days by day
- `Yearly` = last 12 months by month

## SQL to run in Supabase

```sql
-- =================================== 📊 project_link_clicks table ===================================

CREATE TABLE IF NOT EXISTS public.project_link_clicks (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  project_slug TEXT NOT NULL,
  project_name TEXT NOT NULL,
  project_group TEXT NOT NULL,

  link_type TEXT NOT NULL,
  destination_url TEXT NOT NULL,
  page_path TEXT NOT NULL DEFAULT '/',
  user_cookie_id VARCHAR(255) NOT NULL,

  CONSTRAINT project_link_clicks_link_type_check
    CHECK (link_type IN ('demo', 'github', 'figma', 'youtube'))
);

CREATE INDEX IF NOT EXISTS idx_project_link_clicks_created_at
  ON public.project_link_clicks (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_project_link_clicks_project_slug_created_at
  ON public.project_link_clicks (project_slug, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_project_link_clicks_project_group_created_at
  ON public.project_link_clicks (project_group, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_project_link_clicks_link_type_created_at
  ON public.project_link_clicks (link_type, created_at DESC);

DROP INDEX IF EXISTS idx_project_link_clicks_unique_daily_project_user;

-- 🔐 RLS Policies
ALTER TABLE public.project_link_clicks ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'project_link_clicks' AND policyname = 'Allow select for everyone') THEN
        CREATE POLICY "Allow select for everyone" ON public.project_link_clicks FOR SELECT USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'project_link_clicks' AND policyname = 'Allow insert for everyone') THEN
        CREATE POLICY "Allow insert for everyone" ON public.project_link_clicks FOR INSERT WITH CHECK (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'project_link_clicks' AND policyname = 'Allow update for everyone') THEN
        CREATE POLICY "Allow update for everyone" ON public.project_link_clicks FOR UPDATE USING (true) WITH CHECK (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'project_link_clicks' AND policyname = 'Allow delete for everyone') THEN
        CREATE POLICY "Allow delete for everyone" ON public.project_link_clicks FOR DELETE USING (true);
    END IF;
END
$$;

ALTER TABLE public.project_link_clicks FORCE ROW LEVEL SECURITY;

-- =================================== 📈 get_project_clicks_overview ===================================

CREATE OR REPLACE FUNCTION public.get_project_clicks_overview(p_window TEXT DEFAULT 'monthly')
RETURNS TABLE (
  project_slug TEXT,
  project_name TEXT,
  project_group TEXT,
  total_clicks BIGINT,
  demo_clicks BIGINT,
  github_clicks BIGINT,
  figma_clicks BIGINT,
  youtube_clicks BIGINT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH filtered AS (
    SELECT *
    FROM public.project_link_clicks
    WHERE created_at >= CASE
      WHEN p_window = 'yearly' THEN now() - interval '12 months'
      ELSE now() - interval '30 days'
    END
  )
  SELECT
    project_slug,
    max(project_name) AS project_name,
    max(project_group) AS project_group,
    count(*)::BIGINT AS total_clicks,
    count(*) FILTER (WHERE link_type = 'demo')::BIGINT AS demo_clicks,
    count(*) FILTER (WHERE link_type = 'github')::BIGINT AS github_clicks,
    count(*) FILTER (WHERE link_type = 'figma')::BIGINT AS figma_clicks,
    count(*) FILTER (WHERE link_type = 'youtube')::BIGINT AS youtube_clicks
  FROM filtered
  GROUP BY project_slug
  ORDER BY total_clicks DESC, project_slug ASC;
$$;

-- =================================== 📉 get_project_clicks_timeline ===================================

CREATE OR REPLACE FUNCTION public.get_project_clicks_timeline(
  p_project_slug TEXT,
  p_window TEXT DEFAULT 'monthly'
)
RETURNS TABLE (
  bucket_key TEXT,
  bucket_label TEXT,
  total_clicks BIGINT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH config AS (
    SELECT
      CASE
        WHEN p_window = 'yearly' THEN 'month'
        ELSE 'day'
      END AS bucket_unit,
      CASE
        WHEN p_window = 'yearly' THEN date_trunc('month', now()) - interval '11 months'
        ELSE date_trunc('day', now()) - interval '29 days'
      END AS start_at,
      CASE
        WHEN p_window = 'yearly' THEN date_trunc('month', now())
        ELSE date_trunc('day', now())
      END AS end_at
  ),
  series AS (
    SELECT
      generate_series(
        (SELECT start_at FROM config),
        (SELECT end_at FROM config),
        CASE
          WHEN (SELECT bucket_unit FROM config) = 'month' THEN interval '1 month'
          ELSE interval '1 day'
        END
      ) AS bucket_start
  ),
  aggregated AS (
    SELECT
      CASE
        WHEN p_window = 'yearly' THEN date_trunc('month', created_at)
        ELSE date_trunc('day', created_at)
      END AS bucket_start,
      count(*)::BIGINT AS total_clicks
    FROM public.project_link_clicks
    WHERE project_slug = p_project_slug
      AND created_at >= (SELECT start_at FROM config)
    GROUP BY 1
  )
  SELECT
    CASE
      WHEN p_window = 'yearly' THEN to_char(series.bucket_start, 'YYYY-MM')
      ELSE to_char(series.bucket_start, 'YYYY-MM-DD')
    END AS bucket_key,
    CASE
      WHEN p_window = 'yearly' THEN to_char(series.bucket_start, 'Mon')
      ELSE to_char(series.bucket_start, 'DD Mon')
    END AS bucket_label,
    COALESCE(aggregated.total_clicks, 0)::BIGINT AS total_clicks
  FROM series
  LEFT JOIN aggregated ON aggregated.bucket_start = series.bucket_start
  ORDER BY series.bucket_start ASC;
$$;
```
