'use client'

import { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Check, Coins, Sparkles } from 'lucide-react'
import { BadgeIcon } from '@/components/economy/badge-icon'
import { CheckoutModal } from '@/components/feroxy/checkout-modal'
import { FeroxyProgress } from '@/components/feroxy/feroxy-progress'
import { feroxyBadgeId } from '@/lib/badges'
import { fetchWallet, runEconomyAction } from '@/lib/economy-client'
import { FEROXY_PLANS, FEROXY_TIERS, JETON_FEROXY_PLANS, type FeroxyPlanId } from '@/lib/feroxy'
import { cn } from '@/lib/utils'

export function FeroxyPage() {
  const { data: wallet, mutate } = useSWR('wallet', fetchWallet, { revalidateOnFocus: false })
  const [checkoutPlan, setCheckoutPlan] = useState<FeroxyPlanId | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [pendingPlan, setPendingPlan] = useState<string | null>(null)
  const signedIn = Boolean(wallet)

  async function buyWithJeton(planId: string) {
    setPendingPlan(planId)
    setFeedback(null)
    const result = await runEconomyAction('feroxy_jeton', { plan: planId })
    setPendingPlan(null)
    setFeedback(result.message)
    if (result.ok) void mutate()
  }

  function openCheckout(plan: FeroxyPlanId) {
    if (!signedIn) {
      window.location.assign('/login')
      return
    }
    setCheckoutPlan(plan)
  }

  return (
    <>
      <header className="flex flex-col items-center gap-4 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-fuchsia-500/40 bg-fuchsia-500/10 px-3 py-1 text-xs font-medium text-fuchsia-300">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Premium membership
        </span>
        <h1 className="bg-gradient-to-r from-fuchsia-400 via-amber-200 to-emerald-300 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
          Feroxy
        </h1>
        <p className="max-w-xl text-pretty text-sm text-muted-foreground sm:text-base">
          Take your profile to the next level. Instant Coins, custom fonts, neon glow, and a Feroxy badge that evolves every month.
        </p>
      </header>

      {wallet?.feroxy.tier && (
        <section aria-labelledby="my-feroxy" className="flex flex-col gap-3">
          <h2 id="my-feroxy" className="text-lg font-semibold">
            Feroxy Durumun
          </h2>
          <FeroxyProgress status={wallet.feroxy} />
        </section>
      )}

      <section aria-labelledby="plans-title" className="flex flex-col gap-6">
        <h2 id="plans-title" className="sr-only">
          Planlar
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          {(['monthly', 'yearly'] as const).map((id) => {
            const plan = FEROXY_PLANS[id]
            const popular = id === 'yearly'
            return (
              <article
                key={id}
                className={cn(
                  'relative flex flex-col gap-5 rounded-3xl border bg-card p-6 sm:p-8',
                  popular ? 'border-fuchsia-500/60 shadow-[0_0_48px_-12px_rgb(217_70_239/0.55)]' : 'border-border',
                )}
              >
                {popular && (
                  <span className="absolute -top-3 right-6 rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400 px-3 py-1 text-xs font-bold text-black">
                    Most Popular
                  </span>
                )}
                <div className="flex flex-col gap-1">
                  <h3 className="text-xl font-semibold">{plan.label}</h3>
                  <p className="text-3xl font-bold tabular-nums">{plan.priceLabel}</p>
                  <p className="text-sm text-muted-foreground">
                    {`${plan.days}-day Feroxy + ${plan.bonus.toLocaleString('en-US')} Coins instantly`}
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <h4 className="text-sm font-semibold">What You Get</h4>
                  <ul className="flex flex-col gap-2.5">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => openCheckout(id)}
                  className={cn(
                    'mt-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    popular
                      ? 'bg-gradient-to-r from-fuchsia-500 to-amber-400 text-black hover:opacity-90'
                      : 'bg-primary text-primary-foreground hover:opacity-90',
                  )}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Buy Feroxy
                </button>
              </article>
            )
          })}
        </div>
        {wallet === null && (
          <p className="text-center text-sm text-muted-foreground">
            To buy,{' '}
            <Link href="/login" className="underline underline-offset-2 hover:text-foreground">
              log in
            </Link>{' '}
            veya{' '}
            <Link href="/register" className="underline underline-offset-2 hover:text-foreground">
              sign up
            </Link>
            .
          </p>
        )}
      </section>

      <section aria-labelledby="evolution-title" className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 id="evolution-title" className="text-xl font-semibold">
            Monthly Evolving Badge
          </h2>
          <p className="text-sm text-muted-foreground">
            Both monthly and yearly plans automatically level up your badge each month from its start date.
          </p>
        </div>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {FEROXY_TIERS.map((tier, index) => (
            <li key={tier.id} className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-4 text-center">
              <BadgeIcon id={feroxyBadgeId(tier.id)} size={56} />
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold">{tier.label}</span>
                <span className="text-xs text-muted-foreground">{tier.range}</span>
              </div>
              <span className="text-[11px] tabular-nums text-muted-foreground">{`Kademe ${index + 1} / ${FEROXY_TIERS.length}`}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="jeton-title" className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 id="jeton-title" className="text-xl font-semibold">
            Jeton ile Feroxy
          </h2>
          <p className="text-sm text-muted-foreground">
            Get short-term Feroxy with your site Coins. (Buying with Coins gives no instant Coin bonus.)
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {JETON_FEROXY_PLANS.map((plan) => {
            const affordable = (wallet?.coins ?? 0) >= plan.cost
            return (
              <li key={plan.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
                <div className="flex flex-col gap-1">
                  <h3 className="font-semibold">{plan.label}</h3>
                  <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                    <Coins className="h-4 w-4 text-primary" aria-hidden="true" />
                    {`${plan.cost.toLocaleString('tr-TR')} Jeton`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!signedIn || !affordable || pendingPlan !== null}
                  onClick={() => void buyWithJeton(plan.id)}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {signedIn ? (affordable ? 'Buy with Coins' : 'Not enough Coins') : 'You must log in'}
                </button>
              </li>
            )
          })}
        </ul>
        {feedback && (
          <p role="status" className="text-sm text-muted-foreground">
            {feedback}
          </p>
        )}
      </section>

      {checkoutPlan && (
        <CheckoutModal
          plan={checkoutPlan}
          onClose={() => setCheckoutPlan(null)}
          onPaid={() => void mutate()}
        />
      )}
    </>
  )
}
