"use client"

import type { ReactNode } from "react"
import type { IconType } from "react-icons"
import styles from "./StatsDashboard.module.css"

// the parts the "Job search" and "SMMA" tabs share, so both keep the same look
export type TStatTone = "lime" | "cyan" | "purple"

interface StatChangeProps {
  value: number | null
  format: (value: number) => string
  label?: string
}

/** +nn green, -nn red, 0 gray - next to a card's big number. */
function StatDelta({ value, format, label }: StatChangeProps) {
  if (value === null) return null

  return (
    <span className={styles.delta} data-zero={value === 0} data-negative={value < 0} title={label}>
      {label && <span className="sr-only"> {label} </span>}
      {format(value)}
    </span>
  )
}

/** The same change, small, next to a table value. */
export function StatChange({ value, format, label }: StatChangeProps) {
  if (value === null) return null

  return (
    <sup className={styles.historyChange} data-positive={value > 0} data-negative={value < 0} title={label}>
      {label && <span className="sr-only"> {label} </span>}
      {format(value)}
    </sup>
  )
}

export function StatHeading({ label, icon: Icon, tone }: { label: string; icon: IconType; tone?: TStatTone }) {
  return (
    <th scope="col" data-tone={tone}>
      <span className={styles.historyHeading}><Icon aria-hidden="true" />{label}</span>
    </th>
  )
}

export function StatCardHeader({ icon: Icon, label, children }: { icon: IconType; label: string; children: ReactNode }) {
  return (
    <header className={styles.chartHeader}>
      <span className={styles.metricIcon}><Icon aria-hidden="true" /></span>
      <div>
        <h2>{label}</h2>
        {children}
      </div>
    </header>
  )
}

export function StatValue({ value, change }: { value: string; change: StatChangeProps }) {
  return (
    <p className={styles.metricValue}>
      <span>{value}</span>
      <StatDelta {...change} />
    </p>
  )
}

export function StatSummary({ items }: { items: readonly { label: string; value: string; warning?: string }[] }) {
  return (
    <dl className={styles.summary}>
      {items.map(({ label, value, warning }) => (
        <div key={label} data-invalid={Boolean(warning)}>
          <dt>{label}</dt>
          <dd>{value}{warning && <small>{warning}</small>}</dd>
        </div>
      ))}
    </dl>
  )
}
