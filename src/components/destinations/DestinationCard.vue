<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from '@/i18n'
import DestinationMedia from './DestinationMedia.vue'
import SeasonBadge from '@/components/common/SeasonBadge.vue'
import type { Destination } from '@/types/travel'

const props = defineProps<{
  destination: Destination
  wishlisted?: boolean
  /** Marks the card as being in its best season right now. */
  inSeason?: boolean
}>()

const emit = defineEmits<{
  toggleWishlist: [slug: string]
}>()

const { t, money, month, region, tag } = useI18n()

const vibes = computed(() => props.destination.tags.map(tag).join(', '))

const bestMonths = computed(() =>
  props.destination.bestMonths.map((m) => month(m, true)).join(', '),
)
</script>

<template>
  <article class="acme-card destination-card">
    <DestinationMedia :label="t('media.photoOf', { name: destination.name })" />

    <div class="acme-card__body stack">
      <div class="split">
        <h3>{{ destination.name }}</h3>
        <SeasonBadge v-if="inSeason" class="season" />
      </div>
      <p class="tiny muted">
        {{ destination.country }} · <span class="region">{{ region(destination.region) }}</span>
      </p>
      <p class="small">{{ destination.tagline }}</p>
      <p class="tiny muted tags">{{ vibes }}</p>
      <p class="tiny muted">{{ t('common.best') }} {{ bestMonths }}</p>
      <p class="small price num">
        <strong>{{ money(destination.dailyBudget) }}</strong><span class="muted">{{
          t('common.aDay')
        }}</span>
      </p>
    </div>

    <div class="acme-card__footer footer">
      <RouterLink class="small" :to="`/destinations/${destination.slug}`">
        {{ t('card.readGuide') }}
        <span class="acme-visually-hidden">{{
          t('deals.toPlace', { name: destination.name })
        }}</span>
      </RouterLink>
      <button
        class="acme-btn acme-btn--ghost acme-btn--sm wish"
        type="button"
        :aria-pressed="Boolean(wishlisted)"
        :aria-label="
          wishlisted
            ? t('card.removeAria', { name: destination.name })
            : t('card.saveAria', { name: destination.name })
        "
        @click="emit('toggleWishlist', destination.slug)"
      >
        {{ wishlisted ? t('card.saved') : t('card.save') }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.footer {
  justify-content: space-between;
}
</style>
