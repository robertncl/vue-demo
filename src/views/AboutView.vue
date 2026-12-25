<script setup lang="ts">
import { useI18n } from '@/i18n'

const { t } = useI18n()

const features = [
  'flights',
  'tools',
  'tracked',
  'explore',
  'languages',
  'catalog',
  'thisMonth',
  'shortlist',
  'planner',
  'money',
]
const built = ['built1', 'built2', 'built3', 'built4', 'built5', 'built6']
</script>

<template>
  <main class="page page--narrow about">
    <div class="stack">
      <h1>{{ t('about.title') }}</h1>
      <p class="lede">{{ t('about.lede') }}</p>
    </div>

    <section class="stack-4">
      <h2 id="about-what">{{ t('about.whatTitle') }}</h2>
      <div class="framed framed--stack">
        <table class="acme-table" aria-labelledby="about-what">
          <tbody>
            <tr v-for="key in features" :key="key">
              <th scope="row" class="label row-name">{{ t(`about.${key}Label`) }}</th>
              <td>{{ t(`about.${key}Body`) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="stack-4">
      <h2>{{ t('about.builtTitle') }}</h2>
      <ul class="built">
        <li v-for="key in built" :key="key">{{ t(`about.${key}`) }}</li>
      </ul>
    </section>

    <section class="stack">
      <h2>{{ t('about.dataTitle') }}</h2>
      <p>{{ t('about.dataBody') }}</p>
    </section>

    <section class="stack">
      <h2>{{ t('about.ratesTitle') }}</h2>
      <p>{{ t('about.ratesBody') }}</p>
    </section>

    <section class="stack">
      <h2>{{ t('about.flightsDataTitle') }}</h2>
      <p>{{ t('about.flightsDataBody') }}</p>
    </section>
  </main>
</template>

<style scoped>
.label {
  inline-size: 28%;
  font-weight: 600;
}

.built {
  display: grid;
  gap: var(--acme-space-2);
  margin: 0;
  padding-inline-start: var(--acme-space-5);
}
</style>
