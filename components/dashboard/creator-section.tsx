import type { ReactNode } from 'react'
import { AiBackgroundGenerator } from '@/components/dashboard/ai-background-generator'
import { CustomEffectBuilder } from '@/components/dashboard/custom-effect-builder'
import { PrestigeBadges } from '@/components/dashboard/prestige-badges'
import type { Profile, WalletSnapshot } from '@/lib/types'

type CreatorSectionProps = {
  profile: Profile
  wallet: WalletSnapshot
  onSaved: () => void
}

export function CreatorSection({ profile, wallet, onSaved }: CreatorSectionProps) {
  return (
    <div className="flex flex-col gap-12">
      <CreatorBlock
        title="AI Background Generator"
        description="Describe a scene, generate a 1920 x 1080 image, and apply it to your public profile."
      >
        <AiBackgroundGenerator profileId={profile.id} onSaved={onSaved} />
      </CreatorBlock>

      <CreatorBlock
        title="Custom Effect Builder"
        description="Design a particle effect for your profile and preview it live."
      >
        <CustomEffectBuilder profile={profile} onSaved={onSaved} />
      </CreatorBlock>

      <CreatorBlock
        title="Prestige Badges"
        description="Choose which of your badges appear next to your username."
      >
        <PrestigeBadges
          profileId={profile.id}
          badges={wallet.badges}
          hidden={profile.hidden_badges ?? []}
          onSaved={onSaved}
        />
      </CreatorBlock>
    </div>
  )
}

type CreatorBlockProps = {
  title: string
  description: string
  children: ReactNode
}

function CreatorBlock({ title, description, children }: CreatorBlockProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>
      {children}
    </section>
  )
}
