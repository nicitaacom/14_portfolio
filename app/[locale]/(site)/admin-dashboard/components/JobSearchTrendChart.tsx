"use client"

import { useId } from "react"
import { useReducedMotion } from "framer-motion"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import styles from "./JobSearchDashboardSection.module.css"

type JobSearchTrendPoint = { month: string; total: number; added: number | null }

export function JobSearchTrendChart({ label, points, monthlyChange, formatMonth, formatNumber, formatDelta }: {
  label: string
  points: JobSearchTrendPoint[]
  monthlyChange: string
  formatMonth: (month: string) => string
  formatNumber: (value: number) => string
  formatDelta: (value: number) => string
}) {
  const gradient = useId()
  const reducedMotion = useReducedMotion()
  const first = points[0]?.total ?? 0
  const last = points.at(-1)?.total ?? first
  const padding = Math.max(1, Math.ceil((last - first) * 0.1))
  const tick = { fill: "#a6acb4", fontSize: 12 }

  return (
    <ResponsiveContainer width="100%" height={174} minWidth={0}>
      <AreaChart data={points} aria-label={label} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} accessibilityLayer>
        <defs>
          <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--metric-accent)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--metric-accent)" stopOpacity={0.025} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#292d32" strokeDasharray="3 4" />
        <XAxis dataKey="month" tickFormatter={formatMonth} tick={tick} tickLine={false} axisLine={{ stroke: "#292d32" }} minTickGap={18} tickMargin={8} interval="preserveStartEnd" />
        <YAxis domain={[Math.max(0, first - padding), last + padding]} tickFormatter={formatNumber} tick={tick} tickCount={5} niceTicks="none" allowDecimals={false} tickLine={false} axisLine={false} width="auto" />
        <Tooltip cursor={{ stroke: "#68717a", strokeDasharray: "3 4" }} content={({ active, label: month }) => {
          const point = active && points.find(point => point.month === month)
          if (!point) return null

          return (
            <div className={styles.tooltip}>
              <span>{formatMonth(point.month)}</span>
              <strong>{formatNumber(point.total)}</strong>
              {point.added !== null && <span>{monthlyChange} <b>{formatDelta(point.added)}</b></span>}
            </div>
          )
        }} />
        <Area
          dataKey="total"
          name={label}
          type="linear"
          stroke="var(--metric-accent)"
          strokeWidth={2}
          fill={`url(#${gradient})`}
          dot={{ r: 3, fill: "var(--metric-accent)", stroke: "none" }}
          activeDot={{ r: 5, fill: "var(--metric-accent)", stroke: "#101216", strokeWidth: 2 }}
          isAnimationActive={!reducedMotion}
          animationDuration={500}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
