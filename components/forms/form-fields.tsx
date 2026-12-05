'use client'

import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import type { SaveState } from '@/lib/types'
import { cn } from '@/lib/utils'

export const inputClass =
  'w-full rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 aria-invalid:border-destructive disabled:opacity-60'

type MessageProps = {
  error?: string
  hint?: string
  success?: string
}

type FieldProps = MessageProps & {
  label: string
}

export function FieldMessage({ id, error, hint, success }: MessageProps & { id: string }) {
  const message = error ?? success ?? hint
  if (!message) return null

  return (
    <p
      id={id}
      aria-live="polite"
      className={cn(
        'text-xs leading-5',
        error ? 'text-destructive' : success ? 'text-success' : 'text-muted-foreground',
      )}
    >
      {message}
    </p>
  )
}

export function TextField({
  label,
  error,
  hint,
  success,
  id,
  className,
  ...inputProps
}: FieldProps & ComponentProps<'input'>) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const messageId = `${fieldId}-message`
  const hasMessage = Boolean(error || hint || success)

  return (
    <div className="space-y-2">
      <label htmlFor={fieldId} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={hasMessage ? messageId : undefined}
        className={cn(inputClass, className)}
        {...inputProps}
      />
      <FieldMessage id={messageId} error={error} hint={hint} success={success} />
    </div>
  )
}

export function TextAreaField({
  label,
  error,
  hint,
  id,
  className,
  ...textareaProps
}: FieldProps & ComponentProps<'textarea'>) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const messageId = `${fieldId}-message`
  const hasMessage = Boolean(error || hint)

  return (
    <div className="space-y-2">
      <label htmlFor={fieldId} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      <textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={hasMessage ? messageId : undefined}
        className={cn(inputClass, 'resize-y', className)}
        {...textareaProps}
      />
      <FieldMessage id={messageId} error={error} hint={hint} />
    </div>
  )
}

export function PasswordField({
  label,
  error,
  hint,
  id,
  className,
  ...inputProps
}: FieldProps & Omit<ComponentProps<'input'>, 'type'>) {
  const [visible, setVisible] = useState(false)
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const messageId = `${fieldId}-message`
  const hasMessage = Boolean(error || hint)

  return (
    <div className="space-y-2">
      <label htmlFor={fieldId} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      <div
        className={cn(
          'flex items-center rounded-xl border border-input bg-background transition focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50',
          error && 'border-destructive',
        )}
      >
        <input
          id={fieldId}
          type={visible ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
          className={cn(
            'min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none',
            className,
          )}
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Şifreyi gizle' : 'Şifreyi göster'}
          aria-controls={fieldId}
          className="mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
      <FieldMessage id={messageId} error={error} hint={hint} />
    </div>
  )
}

export function FormAlert({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-xl border px-4 py-3 text-sm leading-6',
        tone === 'error'
          ? 'border-destructive/40 bg-destructive/10 text-destructive'
          : 'border-border bg-secondary text-secondary-foreground',
      )}
    >
      {children}
    </p>
  )
}

export function SaveStatus({ state }: { state: SaveState }) {
  if (!state.message) return null
  return <FormAlert tone={state.status === 'error' ? 'error' : 'success'}>{state.message}</FormAlert>
}
