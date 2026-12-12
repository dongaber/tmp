<script setup lang="ts">
/**
 * Запись на просмотр готового дома — модальный диалог на нативном <dialog>.
 *
 * Поля: имя, телефон, объект, дата (необязательно), комментарий
 * (необязательно), согласие на обработку данных. Отправка — POST /api/requests
 * с type: completed_house_visit и completedHouseId.
 * Визит не подтверждается автоматически: после отправки сообщаем, что
 * менеджер свяжется для согласования. В списке объектов — только дома,
 * владельцы которых согласны на показ.
 */
import { computed, nextTick, reactive, ref, useId, watch } from 'vue'
import {
  COMPLETED_HOUSE_VISIT,
  type CompletedHouse,
  type LeadResponse,
} from '#shared/types/completed-house'
import { COMPLETED_HOUSES_COPY } from '~/data/completed-houses'

const COPY = COMPLETED_HOUSES_COPY.visit

const open = defineModel<boolean>('open', { required: true })
const props = withDefaults(
  defineProps<{
    house: CompletedHouse | null
    houses: CompletedHouse[]
    demo?: boolean
    tone?: 'light' | 'dark'
  }>(),
  { demo: false, tone: 'light' },
)

const uid = useId()
const dialog = ref<HTMLDialogElement | null>(null)
const nameInput = ref<HTMLInputElement | null>(null)
const resultHeading = ref<HTMLElement | null>(null)
let opener: HTMLElement | null = null

const visitable = computed(() => props.houses.filter((h) => h.visitAvailable))

const form = reactive({
  completedHouseId: '',
  name: '',
  phone: '',
  preferredDate: '',
  comment: '',
  consent: false,
  website: '',
})
const errors = reactive<{ name?: string; phone?: string; consent?: string }>({})
const status = ref<'idle' | 'sending' | 'success' | 'error'>('idle')
const demoResult = ref(false)

const today = computed(() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})

watch(open, async (v) => {
  await nextTick()
  const d = dialog.value
  if (!d) return
  if (v && !d.open) {
    opener = document.activeElement as HTMLElement | null
    status.value = 'idle'
    form.completedHouseId = props.house?.id ?? visitable.value[0]?.id ?? ''
    Object.assign(errors, { name: undefined, phone: undefined, consent: undefined })
    d.showModal()
    document.documentElement.style.overflow = 'hidden'
    nameInput.value?.focus()
  } else if (!v && d.open) d.close()
}, { immediate: true })

function onClose() {
  open.value = false
  if (!document.querySelector('dialog[open]')) document.documentElement.style.overflow = ''
  if (opener?.isConnected) opener.focus({ preventScroll: true })
  opener = null
}

function validate() {
  errors.name = form.name.trim() ? undefined : COPY.errors.name
  const digits = form.phone.replace(/\D/g, '').length
  errors.phone = digits >= 10 && digits <= 15 ? undefined : COPY.errors.phone
  errors.consent = form.consent ? undefined : COPY.errors.consent
  return !errors.name && !errors.phone && !errors.consent
}

async function submit() {
  if (status.value === 'sending') return
  if (!validate()) {
    await nextTick()
    dialog.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }
  status.value = 'sending'
  try {
    const res = await $fetch<LeadResponse>('/api/requests', {
      method: 'POST',
      body: {
        type: COMPLETED_HOUSE_VISIT,
        completedHouseId: form.completedHouseId,
        name: form.name,
        phone: form.phone,
        preferredDate: form.preferredDate || undefined,
        comment: form.comment || undefined,
        consent: true,
        demo: props.demo || undefined,
        website: form.website || undefined,
      },
    })
    demoResult.value = res.demo
    status.value = 'success'
    form.comment = ''
    form.preferredDate = ''
  } catch {
    status.value = 'error'
  }
  await nextTick()
  resultHeading.value?.focus()
}
</script>

<template>
  <dialog
    ref="dialog"
    class="chv"
    :class="`chv--${tone}`"
    :aria-labelledby="`${uid}-title`"
    @close="onClose"
    @click="(e) => e.target === dialog && dialog?.close()"
  >
    <div class="chv__panel">
      <button type="button" class="chv__close" @click="dialog?.close()">
        <span aria-hidden="true">×</span>
        <span class="doma-sr-only">{{ COPY.close }}</span>
      </button>

      <template v-if="status === 'success'">
        <h2 :id="`${uid}-title`" ref="resultHeading" class="chv__title" tabindex="-1">{{ COPY.successTitle }}</h2>
        <p class="chv__lead">{{ COPY.success }}</p>
        <p v-if="demoResult" class="chv__demo">{{ COPY.demoNote }}</p>
        <button type="button" class="chv__submit" @click="dialog?.close()">{{ COPY.close }}</button>
      </template>

      <form v-else class="chv__form" novalidate @submit.prevent="submit">
        <h2 :id="`${uid}-title`" class="chv__title">{{ COPY.title }}</h2>
        <p class="chv__lead">{{ COPY.lead }}</p>

        <div class="chv__field">
          <label :for="`${uid}-house`">{{ COPY.house }}</label>
          <select :id="`${uid}-house`" v-model="form.completedHouseId" name="completedHouseId" required>
            <option v-for="h in visitable" :key="h.id" :value="h.id">{{ h.title }} — {{ h.locality }}</option>
          </select>
        </div>

        <div class="chv__row">
          <div class="chv__field">
            <label :for="`${uid}-name`">{{ COPY.name }}</label>
            <input
              :id="`${uid}-name`"
              ref="nameInput"
              v-model="form.name"
              name="name"
              type="text"
              autocomplete="name"
              maxlength="120"
              required
              :aria-invalid="errors.name ? 'true' : undefined"
              :aria-describedby="errors.name ? `${uid}-name-err` : undefined"
            >
            <p v-if="errors.name" :id="`${uid}-name-err`" class="chv__error">{{ errors.name }}</p>
          </div>
          <div class="chv__field">
            <label :for="`${uid}-phone`">{{ COPY.phone }}</label>
            <input
              :id="`${uid}-phone`"
              v-model="form.phone"
              name="phone"
              type="tel"
              inputmode="tel"
              autocomplete="tel"
              maxlength="40"
              placeholder="+7"
              required
              :aria-invalid="errors.phone ? 'true' : undefined"
              :aria-describedby="errors.phone ? `${uid}-phone-err` : undefined"
            >
            <p v-if="errors.phone" :id="`${uid}-phone-err`" class="chv__error">{{ errors.phone }}</p>
          </div>
        </div>

        <div class="chv__field">
          <label :for="`${uid}-date`">{{ COPY.date }} <span class="chv__opt">— {{ COPY.optional }}</span></label>
          <input :id="`${uid}-date`" v-model="form.preferredDate" name="preferredDate" type="date" :min="today">
        </div>

        <div class="chv__field">
          <label :for="`${uid}-comment`">{{ COPY.comment }} <span class="chv__opt">— {{ COPY.optional }}</span></label>
          <textarea :id="`${uid}-comment`" v-model="form.comment" name="comment" rows="3" maxlength="2000" />
        </div>

        <!-- ловушка для ботов -->
        <div class="chv__hp" aria-hidden="true">
          <label :for="`${uid}-website`">Сайт</label>
          <input :id="`${uid}-website`" v-model="form.website" name="website" type="text" tabindex="-1" autocomplete="off">
        </div>

        <div class="chv__field">
          <label class="chv__consent">
            <input
              v-model="form.consent"
              type="checkbox"
              name="consent"
              required
              :aria-invalid="errors.consent ? 'true' : undefined"
              :aria-describedby="errors.consent ? `${uid}-consent-err` : undefined"
            >
            <span>{{ COPY.consent }}</span>
          </label>
          <p v-if="errors.consent" :id="`${uid}-consent-err`" class="chv__error">{{ errors.consent }}</p>
        </div>

        <p v-if="status === 'error'" ref="resultHeading" class="chv__error chv__error--form" role="alert" tabindex="-1">
          {{ COPY.error }}
        </p>

        <button type="submit" class="chv__submit" :disabled="status === 'sending' || !form.completedHouseId">
          {{ status === 'sending' ? COPY.sending : COPY.submit }}
        </button>
      </form>
    </div>
  </dialog>
</template>

<style scoped>
.chv {
  --chv-bg: #f5f3ee;
  --chv-fg: #242824;
  --chv-muted: rgb(36 40 36 / 0.6);
  --chv-line: rgb(36 40 36 / 0.22);
  --chv-field: #fff;
  --chv-error: #a3361b;

  inline-size: min(34rem, calc(100vw - 1.5rem));
  max-block-size: calc(100dvh - 1.5rem);
  padding: 0;
  border: 0;
  border-radius: 16px;
  background: var(--chv-bg);
  color: var(--chv-fg);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
  overscroll-behavior: contain;
}

.chv--dark {
  --chv-bg: #262d23;
  --chv-fg: #f5f3ee;
  --chv-muted: rgb(245 243 238 / 0.64);
  --chv-line: rgb(245 243 238 / 0.24);
  --chv-field: #1d221b;
  --chv-error: #f0a58a;
}

.chv::backdrop {
  background: rgb(14 15 15 / 0.5);
}

.chv[open] {
  animation: chv-in 0.3s ease;
}

@keyframes chv-in {
  from { opacity: 0; transform: translateY(12px); }
}

.chv__panel {
  position: relative;
  display: grid;
  gap: 1rem;
  padding: clamp(1.25rem, 1rem + 1.5vw, 2.25rem);
}

.chv__form {
  display: grid;
  gap: 1rem;
}

.chv__close {
  position: absolute;
  inset-block-start: 0.5rem;
  inset-inline-end: 0.5rem;
  inline-size: 44px;
  block-size: 44px;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 1.75rem;
  cursor: pointer;
}

.chv__title {
  margin: 0;
  padding-inline-end: 2.5rem;
  font-size: var(--doma-fs-lg);
  font-weight: 700;
  letter-spacing: -0.03em;
  outline: none;
}

.chv__lead {
  margin: 0;
  color: var(--chv-muted);
  font-size: var(--doma-fs-sm);
  line-height: 1.5;
}

.chv__demo {
  margin: 0;
  padding: 0.6rem 0.75rem;
  border: 1px dashed var(--chv-line);
  border-radius: 8px;
  font-size: var(--doma-fs-xs);
}

.chv__row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1rem;
}

.chv__field {
  display: grid;
  gap: 0.35rem;
  min-inline-size: 0;
}

.chv__field > label {
  font-size: var(--doma-fs-xs);
  font-weight: 700;
}

.chv__opt {
  color: var(--chv-muted);
  font-weight: 500;
}

.chv input:not([type='checkbox']),
.chv select,
.chv textarea {
  inline-size: 100%;
  min-block-size: 48px;
  padding: 0.7rem 0.85rem;
  border: 1px solid var(--chv-line);
  border-radius: 8px;
  background: var(--chv-field);
  color: inherit;
  font: inherit;
  font-size: max(16px, var(--doma-fs-sm));
}

.chv textarea {
  resize: vertical;
}

.chv [aria-invalid='true'] {
  border-color: var(--chv-error) !important;
}

.chv input:focus-visible,
.chv select:focus-visible,
.chv textarea:focus-visible,
.chv button:focus-visible {
  outline: 2px solid var(--chv-fg);
  outline-offset: 2px;
}

.chv__consent {
  display: flex;
  gap: 0.6rem;
  align-items: flex-start;
  font-size: var(--doma-fs-xs);
  line-height: 1.45;
  cursor: pointer;
}

.chv__consent input {
  flex: none;
  inline-size: 1.15rem;
  block-size: 1.15rem;
  margin: 0.1rem 0 0;
  accent-color: var(--chv-fg);
}

.chv__error {
  margin: 0;
  color: var(--chv-error);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
}

.chv__error--form {
  outline: none;
}

.chv__hp {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.chv__submit {
  justify-self: start;
  min-block-size: 50px;
  padding: 0 1.6rem;
  border: 0;
  border-radius: 999px;
  background: var(--chv-fg);
  color: var(--chv-bg);
  font: 700 var(--doma-fs-sm) / 1 inherit;
  cursor: pointer;
}

.chv__submit:disabled {
  opacity: 0.6;
  cursor: progress;
}

@media (prefers-reduced-motion: reduce) {
  .chv[open] {
    animation: none;
  }
}
</style>
