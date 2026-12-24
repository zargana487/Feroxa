'use client'

import { useRef, useState, type FormEvent } from 'react'
import { Loader2, Package, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  ADMIN_CARD,
  ADMIN_DANGER_BUTTON,
  ADMIN_EMPTY,
  ADMIN_INPUT,
  ADMIN_LABEL,
  ADMIN_PRIMARY,
  ADMIN_ROW_BUTTON,
  ADMIN_SECONDARY,
} from '@/components/admin/admin-ui'
import type { AdminSnapshot } from '@/lib/admin'
import { runAdminAction } from '@/lib/admin-client'
import {
  PRODUCT_PRICE_TRY_MAX,
  PRODUCT_TITLE_MAX,
  STOCK_STATUSES,
  STOCK_STATUS_LABELS,
  STORE_CATEGORIES,
  formatEurFromTry,
  formatTry,
  isStockStatus,
  isStoreCategory,
  type StockStatus,
  type StoreCategory,
  type StoreProduct,
} from '@/lib/store'
import { cn } from '@/lib/utils'

type Feedback = { tone: 'ok' | 'error'; text: string } | null

type ProductManagerProps = {
  products: StoreProduct[]
  onSnapshot: (snapshot: AdminSnapshot) => void
  onUnauthorized: () => void
}

const STOCK_TONE: Record<StockStatus, string> = {
  in_stock: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
  out_of_stock: 'border-red-400/30 bg-red-400/10 text-red-200',
  preorder: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
}

export function ProductManager({ products, onSnapshot, onUnauthorized }: ProductManagerProps) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<StoreCategory>('Oyun')
  const [price, setPrice] = useState('')
  const [stockStatus, setStockStatus] = useState<StockStatus>('in_stock')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const titleRef = useRef<HTMLInputElement>(null)

  const parsedPrice = Number(price.replace(',', '.'))
  const hasValidPrice = Number.isFinite(parsedPrice) && parsedPrice > 0

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setCategory('Oyun')
    setPrice('')
    setStockStatus('in_stock')
  }

  function startEdit(product: StoreProduct) {
    setEditingId(product.id)
    setTitle(product.title)
    setCategory(product.category)
    setPrice(String(product.priceTry))
    setStockStatus(product.stockStatus)
    setFeedback(null)
    window.requestAnimationFrame(() => {
      titleRef.current?.focus()
      titleRef.current?.scrollIntoView({ block: 'center' })
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (trimmedTitle.length < 2) {
      setFeedback({ tone: 'error', text: 'Ürün başlığı en az 2 karakter olmalı.' })
      titleRef.current?.focus()
      return
    }
    if (!hasValidPrice) {
      setFeedback({ tone: 'error', text: "Geçerli bir TRY fiyatı gir. Fiyat 0'dan büyük olmalı." })
      return
    }

    const editing = editingId !== null
    setPending(editing ? 'update' : 'create')
    setFeedback(null)
    const result = await runAdminAction({
      action: editing ? 'product_update' : 'product_create',
      id: editingId ?? undefined,
      title: trimmedTitle,
      category,
      priceTry: parsedPrice,
      stockStatus,
    })
    setPending(null)

    if (!result.ok) {
      if (result.unauthorized) onUnauthorized()
      setFeedback({ tone: 'error', text: result.message })
      return
    }

    onSnapshot(result.snapshot)
    resetForm()
    setFeedback({
      tone: 'ok',
      text: editing ? `${trimmedTitle} ürünü güncellendi.` : `${trimmedTitle} mağazaya eklendi.`,
    })
  }

  async function remove(product: StoreProduct) {
    if (!window.confirm(`"${product.title}" ürünü mağazadan silinsin mi?`)) return

    setPending(product.id)
    setFeedback(null)
    const result = await runAdminAction({ action: 'product_delete', id: product.id })
    setPending(null)

    if (!result.ok) {
      if (result.unauthorized) onUnauthorized()
      setFeedback({ tone: 'error', text: result.message })
      return
    }

    onSnapshot(result.snapshot)
    if (editingId === product.id) resetForm()
    setFeedback({ tone: 'ok', text: `${product.title} ürünü silindi.` })
  }

  return (
    <section aria-labelledby="product-manager-title" className={cn(ADMIN_CARD, 'overflow-hidden')}>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-200">
            <Package className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 id="product-manager-title" className="text-base font-semibold tracking-tight">
              Ürün Ekle / Düzenle
            </h2>
            <p className="max-w-xl text-sm leading-5 text-muted-foreground text-pretty">
              Mağazaya yeni ürün ekle; mevcut ürünleri düzenle veya sil. Fiyatlar TRY olarak kaydedilir.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[11px] tabular-nums text-muted-foreground">
          {`${products.length} ürün`}
        </span>
      </header>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <form onSubmit={submit} aria-label="Ürün ekleme ve düzenleme formu" className="flex flex-col gap-4">
          {editingId && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-400/5 px-3 py-2 text-xs text-amber-200">
              <span className="inline-flex items-center gap-1.5">
                <Pencil className="size-3.5" aria-hidden="true" />
                Ürün düzenleniyor
              </span>
              <button
                type="button"
                onClick={() => {
                  resetForm()
                  setFeedback(null)
                }}
                className="font-medium underline underline-offset-2 hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-ring"
              >
                Vazgeç
              </button>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label htmlFor="product-title" className={ADMIN_LABEL}>
              Başlık
            </label>
            <input
              ref={titleRef}
              id="product-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Örn. Feroxy 1 Aylık"
              maxLength={PRODUCT_TITLE_MAX}
              autoComplete="off"
              disabled={pending !== null}
              className={ADMIN_INPUT}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="product-category" className={ADMIN_LABEL}>
              Kategori
            </label>
            <select
              id="product-category"
              value={category}
              onChange={(event) => {
                if (isStoreCategory(event.target.value)) setCategory(event.target.value)
              }}
              disabled={pending !== null}
              className={ADMIN_INPUT}
            >
              {STORE_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="product-price" className={ADMIN_LABEL}>
              Fiyat (TRY)
            </label>
            <input
              id="product-price"
              type="number"
              inputMode="decimal"
              min="0.01"
              max={PRODUCT_PRICE_TRY_MAX}
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="0,00"
              disabled={pending !== null}
              className={ADMIN_INPUT}
            />
            <p className="text-xs leading-5 text-muted-foreground">
              {hasValidPrice
                ? `Mağazada ${formatTry(parsedPrice)} · ≈ ${formatEurFromTry(parsedPrice)} olarak görünür.`
                : 'EUR karşılığı mağazada otomatik hesaplanır.'}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="product-stock" className={ADMIN_LABEL}>
              Stok Durumu
            </label>
            <select
              id="product-stock"
              value={stockStatus}
              onChange={(event) => {
                if (isStockStatus(event.target.value)) setStockStatus(event.target.value)
              }}
              disabled={pending !== null}
              className={ADMIN_INPUT}
            >
              {STOCK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STOCK_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={pending !== null || title.trim().length === 0 || price.trim().length === 0}
              className={ADMIN_PRIMARY}
            >
              {pending === 'create' || pending === 'update' ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : editingId ? (
                <Pencil className="size-4" aria-hidden="true" />
              ) : (
                <Plus className="size-4" aria-hidden="true" />
              )}
              {editingId ? 'Ürünü Güncelle' : 'Ürün Ekle'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  resetForm()
                  setFeedback(null)
                }}
                disabled={pending !== null}
                className={ADMIN_SECONDARY}
              >
                Temizle
              </button>
            )}
          </div>

          {feedback && (
            <p
              role={feedback.tone === 'error' ? 'alert' : 'status'}
              className={cn(
                'rounded-xl border px-3 py-2.5 text-sm leading-5',
                feedback.tone === 'error'
                  ? 'border-red-500/25 bg-red-500/5 text-red-200'
                  : 'border-emerald-500/25 bg-emerald-500/5 text-emerald-200',
              )}
            >
              {feedback.text}
            </p>
          )}
        </form>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Mağaza Ürünleri</h3>
            <span className="text-xs text-muted-foreground">Düzenleme formu solda açılır.</span>
          </div>

          {products.length === 0 ? (
            <p className={ADMIN_EMPTY}>Henüz ürün yok. Soldaki formdan ilk ürünü ekleyebilirsin.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
              {products.map((product) => (
                <li key={product.id} className="flex flex-wrap items-start justify-between gap-3 px-3.5 py-3">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{product.title}</span>
                      <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                        {product.category}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-mono text-sm font-semibold text-foreground">
                        {formatTry(product.priceTry)}
                      </span>
                      <span className="tabular-nums">{`≈ ${formatEurFromTry(product.priceTry)}`}</span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium',
                          STOCK_TONE[product.stockStatus],
                        )}
                      >
                        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                        {STOCK_STATUS_LABELS[product.stockStatus]}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(product)}
                      disabled={pending !== null}
                      aria-label={`${product.title} ürününü düzenle`}
                      className={ADMIN_ROW_BUTTON}
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Düzenle
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(product)}
                      disabled={pending !== null}
                      aria-label={`${product.title} ürününü sil`}
                      className={ADMIN_DANGER_BUTTON}
                    >
                      {pending === product.id ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      )}
                      Sil
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
