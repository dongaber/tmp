// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  runtimeConfig: {
    public: {
      // Переключатель концепций Hero в production скрыт.
      // Для стенда сравнения можно включить: NUXT_PUBLIC_HERO_SWITCHER=true
      heroSwitcher: false,
    },
  },

  routeRules: {
    // Страница сравнения концепций — служебная, не индексируется.
    '/hero-preview': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  },
})
