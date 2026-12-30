"use client"

import { useId, type ReactNode } from "react"
import type { IconType } from "react-icons"
import {
  FiAtSign,
  FiBarChart2,
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiChevronDown,
  FiCircle,
  FiCode,
  FiDatabase,
  FiFileText,
  FiGlobe,
  FiGrid,
  FiHash,
  FiHome,
  FiLink,
  FiLock,
  FiMapPin,
  FiMessageCircle,
  FiMonitor,
  FiPhone,
  FiSettings,
  FiShield,
  FiType,
  FiUser,
  FiUsers,
} from "react-icons/fi"
import { LuCalculator, LuGraduationCap } from "react-icons/lu"

import { Checkbox } from "@/components/Modals/ScheduleAppointment/components/Checkbox"
import {
  JOB_QUESTION_TEXT_LIMIT,
  JOB_QUESTION_TEXTAREA_LIMIT,
  REGISTRATION_EMAIL_ID,
  REGISTRATION_PASSWORD_ID,
  YES_NO_CHOICES,
  type JobQuestion,
  type JobQuestionIcon,
} from "@/libs/jobQuestions"

type Props = {
  question: JobQuestion
  builtIn: boolean
  value: string | string[] | undefined
  error?: string
  choicesClassName?: string
  requiredText: string
  selectPlaceholder: string
  renderChoiceLabel?: (choice: string) => ReactNode
  onChange: (value: string | string[]) => void
}

const fieldClass =
  "site-input workshop-input min-h-[44px] w-full min-w-0 border pe-sm py-xs text-base text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cta"
export const choiceCheckboxClass =
  "min-h-[44px] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cta"

const iconsByType: Record<JobQuestion["type"], IconType> = {
  text: FiType,
  textarea: FiFileText,
  number: FiHash,
  email: FiAtSign,
  password: FiLock,
  phone: FiPhone,
  url: FiLink,
  date: FiCalendar,
  select: FiChevronDown,
  radio: FiCircle,
  yes_no: FiCircle,
  checkboxes: FiCheckSquare,
}

const iconsByField: Partial<Record<string, IconType>> = {
  "contact:fastest": FiMessageCircle,
  "profile:first_name": FiUser,
  "profile:last_name": FiUser,
  "profile:preferred_name": FiUser,
  "profile:salutation": FiUser,
  "profile:gender": FiUser,
  "profile:pronouns": FiUser,
  "profile:country_of_residence": FiGlobe,
  "profile:city_of_residence": FiMapPin,
  "profile:state_region": FiMapPin,
  "profile:street_address": FiHome,
  "profile:house_number": FiHash,
  "profile:postal_code": FiMapPin,
  "profile:language_skills": FiGlobe,
  "profile:work_models": FiBriefcase,
  "profile:citizenship": FiGlobe,
  "profile:work_authorization_type": FiShield,
  "profile:visa_sponsorship": FiShield,
  "profile:education_history": LuGraduationCap,
  "profile:past_experience": FiBriefcase,
  "outreach:country": FiGlobe,
  "outreach:areas": FiMapPin,
}

const customIcons: Record<JobQuestionIcon, IconType> = {
  briefcase: FiBriefcase,
  calendar: FiCalendar,
  calculator: LuCalculator,
  chart: FiBarChart2,
  code: FiCode,
  database: FiDatabase,
  documents: FiFileText,
  globe: FiGlobe,
  graduation: LuGraduationCap,
  "id-card": FiUser,
  laptop: FiMonitor,
  link: FiLink,
  "map-pin": FiMapPin,
  message: FiMessageCircle,
  people: FiUsers,
  settings: FiSettings,
  shield: FiShield,
  spreadsheet: FiGrid,
}

export function JobQuestionField({
  question,
  builtIn,
  value,
  error,
  choicesClassName,
  requiredText,
  selectPlaceholder,
  renderChoiceLabel,
  onChange,
}: Props) {
  const id = useId()
  const errorId = `${id}-error`
  const helpId = `${id}-help`
  const { label, required, type, helpText } = question
  const Icon = builtIn
    ? (iconsByField[question.id] ?? iconsByType[type])
    : question.icon && Object.hasOwn(customIcons, question.icon)
      ? customIcons[question.icon]
      : undefined
  const describedBy = [helpText && helpId, error && errorId].filter(Boolean).join(" ")
  const accessibility = { "aria-invalid": error ? true : undefined, "aria-describedby": describedBy || undefined }
  const textValue = typeof value === "string" ? value : ""
  const requiredMark = required && <span aria-hidden="true"> *</span>
  const helpMessage = helpText && (
    <p id={helpId} className="text-xs text-secondary-foreground">
      {helpText}
    </p>
  )
  const errorMessage = error && (
    <p id={errorId} className="questionnaire-feedback">
      {error}
    </p>
  )

  if (type === "radio" || type === "yes_no" || type === "checkboxes") {
    const choices = "choices" in question ? question.choices : YES_NO_CHOICES
    const selected = Array.isArray(value) ? value : []
    return (
      <fieldset className="min-w-0" {...accessibility}>
        <legend className="mb-xs text-sm font-medium [overflow-wrap:anywhere]">
          {Icon && <Icon aria-hidden="true" className="me-xs inline-block align-text-bottom text-cta" size={16} />}
          {label}
          {requiredMark}
          {type === "checkboxes" && required && <span className="sr-only">{requiredText}</span>}
        </legend>
        {helpMessage}
        <div className={choicesClassName ?? (type === "yes_no" ? "grid grid-cols-2 gap-sm" : "grid gap-xs")}>
          {choices.map((choice, index) => {
            if (type === "checkboxes") {
              const checked = selected.includes(choice)
              return (
                <Checkbox
                  key={choice}
                  isChecked={checked}
                  label={renderChoiceLabel?.(choice) ?? choice}
                  className={choiceCheckboxClass}
                  labelClassName="[overflow-wrap:anywhere]"
                  onChange={() => onChange(checked ? selected.filter(item => item !== choice) : [...selected, choice])}
                  {...accessibility}
                />
              )
            }

            const optionId = `${id}-${index}`
            const checked = textValue === choice
            return (
              <label
                key={choice}
                htmlFor={optionId}
                className={`switch-tab flex min-h-[44px] min-w-0 cursor-pointer items-center gap-xs px-sm py-xs ${checked ? "switch-tab-active" : ""}`}>
                <input
                  id={optionId}
                  className="switch-tab-input"
                  type="radio"
                  name={id}
                  value={choice}
                  checked={checked}
                  required={required}
                  onChange={() => onChange(choice)}
                  {...accessibility}
                />
                <span className="switch-tab-marker" aria-hidden="true" />
                <span className="text-sm [overflow-wrap:anywhere]">{renderChoiceLabel?.(choice) ?? choice}</span>
              </label>
            )
          })}
        </div>
        {errorMessage}
      </fieldset>
    )
  }

  const LeadingIcon = type === "textarea" ? undefined : Icon
  const common = {
    ...accessibility,
    id,
    name: question.id,
    required,
    value: textValue,
    className: `${fieldClass} ${LeadingIcon ? "ps-[3.5rem]" : "ps-sm"}`,
  }
  return (
    <div className="grid min-w-0 gap-xs">
      <label htmlFor={id} className="text-sm font-medium [overflow-wrap:anywhere]">
        {type === "textarea" && Icon && (
          <Icon aria-hidden="true" className="me-xs inline-block align-text-bottom text-cta" size={16} />
        )}
        {label}
        {requiredMark}
      </label>
      {helpMessage}
      <div className="relative">
        {LeadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute start-px top-px z-10 grid h-[42px] w-[44px] place-items-center rounded-ss-[7px] border-e border-cta/40 bg-cta/10 text-cta">
            <LeadingIcon size={20} />
          </span>
        )}
        {type === "textarea" ? (
          <textarea
            {...common}
            rows={5}
            maxLength={JOB_QUESTION_TEXTAREA_LIMIT}
            onChange={event => onChange(event.target.value)}
          />
        ) : type === "select" ? (
          <select
            {...common}
            className={`${common.className} themed-select`}
            onChange={event => onChange(event.target.value)}>
            <option value="">{selectPlaceholder}</option>
            {question.choices.map(choice => (
              <option key={choice} value={choice}>
                {renderChoiceLabel?.(choice) ?? choice}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...common}
            type={type === "phone" ? "tel" : type}
            autoComplete={
              question.id === REGISTRATION_PASSWORD_ID
                ? "new-password"
                : question.id === REGISTRATION_EMAIL_ID
                  ? "email"
                  : type === "password"
                    ? "off"
                    : undefined
            }
            maxLength={JOB_QUESTION_TEXT_LIMIT}
            step={type === "number" ? "any" : undefined}
            onChange={event => onChange(event.target.value)}
          />
        )}
      </div>
      {errorMessage}
    </div>
  )
}
