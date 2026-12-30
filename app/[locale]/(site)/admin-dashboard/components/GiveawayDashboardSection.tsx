"use client"

import { memo, useCallback, useEffect, useState } from "react"
import { FiAward, FiExternalLink, FiMail } from "react-icons/fi"

import type { GiveawayEntry, GiveawayResults } from "@/libs/giveaway"
import { useCurrentLocale, useScopedI18n } from "@/locales/client"
import { chooseGiveawayWinnerAction, loadGiveawayAction } from "../actions/giveawayActions"
import { formatDateTime } from "../utils/adminFormatters"
import { adminUi, RefreshButton } from "./AdminUI"

const EntryRow = memo(function EntryRow({
  entry,
  winner,
  confirming,
  busy,
  onSelect,
  onConfirm,
}: {
  entry: GiveawayEntry
  winner: boolean
  confirming: boolean
  busy: boolean
  onSelect: (email: string | null) => void
  onConfirm: (email: string) => void
}) {
  const t = useScopedI18n("giveaway")
  const locale = useCurrentLocale()

  return (
    <li className="grid grid-cols-1 items-center gap-sm border-t border-[var(--3d-dot-c-383e43)] py-sm text-[12px] laptop:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto_minmax(160px,auto)]">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <strong className="font-medium">{entry.email}</strong>
        <time className={`block text-[11px] ${adminUi.muted}`} dateTime={entry.submittedAt}>
          {formatDateTime(entry.submittedAt, "", locale)}
        </time>
      </div>
      {entry.github ? (
        <a
          className="flex items-center gap-xs underline underline-offset-4 [overflow-wrap:anywhere]"
          href={entry.github}
          target="_blank"
          rel="noopener noreferrer">
          {entry.github.replace("https://", "")}
          <FiExternalLink className="shrink-0" aria-hidden="true" />
        </a>
      ) : (
        <span className={adminUi.muted}>{t("github")} —</span>
      )}
      <span>
        {t("dailyLabel")} · {t(entry.daily ? "yes" : "no")}
      </span>
      <div className="flex flex-wrap items-center gap-xs laptop:justify-end">
        {winner ? (
          <span className={adminUi.badge}>
            <FiAward aria-hidden="true" />
            {t("winner")}
          </span>
        ) : confirming ? (
          <>
            <button type="button" className={adminUi.button} disabled={busy} onClick={() => onConfirm(entry.email)}>
              {t("confirm")}
            </button>
            <button type="button" className={adminUi.button} disabled={busy} onClick={() => onSelect(null)}>
              {t("cancel")}
            </button>
          </>
        ) : (
          <button type="button" className={adminUi.button} disabled={busy} onClick={() => onSelect(entry.email)}>
            {t("choose")}
          </button>
        )}
      </div>
    </li>
  )
})

function useGiveawayHandlers() {
  const [results, setResults] = useState<GiveawayResults | null>(null)
  const [candidate, setCandidate] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<"load" | "save" | null>(null)

  const refresh = useCallback(async () => {
    setCandidate(null)
    setLoading(true)
    setError(null)
    try {
      const loadGiveawayActionResp = await loadGiveawayAction()
      setResults(loadGiveawayActionResp)
      if (!loadGiveawayActionResp) setError("load")
    } catch {
      setError("load")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const confirmWinner = useCallback(async (email: string) => {
    setSaving(true)
    setError(null)
    try {
      if (await chooseGiveawayWinnerAction(email)) {
        setResults(previous => previous && { ...previous, winner: email })
        setCandidate(null)
      } else {
        setError("save")
      }
    } catch {
      setError("save")
    } finally {
      setSaving(false)
    }
  }, [])

  return { results, candidate, setCandidate, loading, saving, error, refresh, confirmWinner }
}

export function GiveawayDashboardSection() {
  const t = useScopedI18n("giveaway")
  const admin = useScopedI18n("adminConsole")
  const [query, setQuery] = useState("")
  const { results, candidate, setCandidate, loading, saving, error, refresh, confirmWinner } = useGiveawayHandlers()
  const search = query.trim().toLowerCase()
  const entries = results?.entries.filter(
    ({ email, github }) => email.includes(search) || github?.toLowerCase().includes(search),
  )

  return (
    <div className={adminUi.stack}>
      {results?.winner && (
        <div className={`${adminUi.panel} ${adminUi.toolbar}`} role="status">
          <div className={`${adminUi.heading} [overflow-wrap:anywhere]`}>
            <FiAward className="shrink-0" aria-hidden="true" />
            {t("winner")} · {results.winner}
          </div>
          <a className={adminUi.button} href={`mailto:${encodeURIComponent(results.winner).replace("%40", "@")}`}>
            <FiMail aria-hidden="true" /> {t("send")}
          </a>
        </div>
      )}
      <section className={adminUi.panel} aria-busy={loading || saving}>
        <div className={adminUi.panelHeader}>
          <h2 className={adminUi.heading}>
            {t("entries")} <span className={adminUi.count}>{results?.entries.length ?? "—"}</span>
          </h2>
          <input
            type="search"
            aria-label={t("search")}
            placeholder={t("search")}
            className={`${adminUi.input} tablet:max-w-[320px]`}
            value={query}
            onChange={event => {
              setQuery(event.target.value)
              setCandidate(null)
            }}
          />
          <RefreshButton pending={loading || saving} onClick={refresh} />
        </div>
        {error && (
          <p role="alert" className={adminUi.error}>
            {error === "load" ? t("loadFailed") : admin("actionFailed")}
          </p>
        )}
        {entries && !entries.length && <p className={adminUi.empty}>{t(search ? "noMatches" : "empty")}</p>}
        <ul>
          {entries?.map(entry => (
            <EntryRow
              key={entry.email}
              entry={entry}
              winner={entry.email === results?.winner}
              confirming={entry.email === candidate}
              busy={saving || loading}
              onSelect={setCandidate}
              onConfirm={confirmWinner}
            />
          ))}
        </ul>
      </section>
    </div>
  )
}
