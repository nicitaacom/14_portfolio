"use client"

import { useId, useRef, useState } from "react"
import { FiFileText } from "react-icons/fi"

import { useDocumentDrag } from "@/hooks/useDocumentDrag"
import { getJobQuestionCvError } from "@/libs/jobQuestionCv"
import type { JobQuestionFormCopy } from "@/locales/jobQuestionForm"

import styles from "./JobQuestionCvUpload.module.css"

export function JobQuestionCvUpload({
  file,
  onChange,
  disabled,
  serverError,
  copy,
}: {
  file: File | null
  onChange: (file: File | null) => void
  disabled: boolean
  serverError?: string
  copy: JobQuestionFormCopy
}) {
  const id = useId()
  const selection = useRef(0)
  const { isDragging } = useDocumentDrag()
  const [problem, setProblem] = useState<"invalidCv" | "largeCv" | null>(null)
  const error = problem ?? (serverError === "largeCv" || serverError === "invalidCv" ? serverError : null)

  async function pick(files: File[]) {
    if (disabled || files.length === 0) return
    const request = ++selection.current
    const error =
      files.length === 1 ? await getJobQuestionCvError(files[0]).catch(() => "invalidCv" as const) : "invalidCv"
    if (request !== selection.current) return
    setProblem(error)
    if (!error) onChange(files[0])
  }

  return (
    <div className="grid min-w-0 gap-xs">
      <input
        id={id}
        type="file"
        accept=".pdf,application/pdf"
        className="peer sr-only"
        disabled={disabled}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
        aria-invalid={Boolean(error) || undefined}
        onChange={event => {
          void pick(Array.from(event.currentTarget.files ?? []))
          event.currentTarget.value = ""
        }}
      />
      <label
        htmlFor={id}
        data-dragging={isDragging && !disabled}
        className={`${styles.dropZone} grid min-h-[120px] cursor-pointer place-items-center px-sm py-md text-center text-sm text-[#d4d4d4] [overflow-wrap:anywhere] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cta`}
        onDragOver={event => event.preventDefault()}
        onDrop={event => {
          event.preventDefault()
          void pick(Array.from(event.dataTransfer.files))
        }}>
        <span className="grid justify-items-center gap-xs">
          <FiFileText aria-hidden="true" className="text-cta" size={24} />
          {file?.name ?? copy.dropCv}
        </span>
      </label>
      <div className="flex flex-wrap items-center justify-between gap-xs">
        <p id={`${id}-hint`} className="text-xs text-secondary-foreground">
          {copy.pdfOnly}
        </p>
        {file && (
          <button
            type="button"
            className="text-sm text-secondary underline underline-offset-2"
            onClick={() => {
              selection.current++
              setProblem(null)
              onChange(null)
            }}>
            {copy.removeCv}
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="questionnaire-feedback">
          {copy[error]}
        </p>
      )}
    </div>
  )
}
