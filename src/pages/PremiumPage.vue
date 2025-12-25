<template>
  <div class="page">
    <div class="grid" style="grid-template-columns: 1fr;">
      <section class="card">
        <div class="topline">
          <h2 style="margin:0;">Premium</h2>
          <button class="btn secondary" type="button" @click="goBack">Назад</button>
        </div>

        <div class="err" style="margin-top:10px;">{{ error }}</div>
        <div class="ok" style="margin-top:10px;" v-if="ok">{{ ok }}</div>

        <div class="plans">
          <div class="plan">
            <h3>Free</h3>
            <div class="muted">Лимит: 5 / день</div>
            <button class="btn" type="button" @click="buy('FREE')">Выбрать</button>
          </div>

          <div class="plan">
            <h3>Premium</h3>
            <div class="muted">Лимит: 10 / день</div>
            <button class="btn" type="button" @click="buy('PREMIUM')">Купить</button>
          </div>

          <div class="plan">
            <h3>Super Premium</h3>
            <div class="muted">Лимит: 20 / день</div>
            <button class="btn" type="button" @click="buy('SUPER_PREMIUM')">Купить</button>
          </div>

          <div class="plan">
            <h3>Allowance</h3>
            <div class="muted">Добавить +3 на сегодня</div>
            <button class="btn" type="button" @click="add3">+3 allowance</button>
          </div>
        </div>

        <div class="note" v-if="status" style="margin-top:12px;">
          <div>Текущая роль: <b>{{ status.role }}</b></div>
          <div>
            Сегодня: лимит <b>{{ status.baseLimit }}</b> + extra <b>{{ status.extra }}</b>,
            использовано <b>{{ status.used }}</b>,
            осталось <b>{{ status.remaining }}</b>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, setToken } from '../api'

const router = useRouter()
const error = ref('')
const ok = ref('')
const status = ref(null)

function goBack() {
  router.push('/app')
}

async function refreshStatus() {
  status.value = await api.status()
}

async function buy(role) {
  error.value = ''
  ok.value = ''
  try {
    const res = await api.upgrade(role)
    setToken(res.token)
    ok.value = `Роль обновлена: ${res.role}`
    await refreshStatus()
  } catch {
    error.value = 'Ошибка при обновлении роли'
  }
}

async function add3() {
  error.value = ''
  ok.value = ''
  try {
    await api.addAllowance3()
    ok.value = 'Добавлено +3 на сегодня'
    await refreshStatus()
  } catch {
    error.value = 'Ошибка при добавлении allowance'
  }
}

onMounted(async () => {
  try {
    await api.me()
    await refreshStatus()
  } catch {
    router.push('/')
  }
})
</script>

<style scoped>
.plans {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-top: 14px;
}
.plan {
  border: 2px solid #444;
  border-radius: 10px;
  padding: 14px;
  background: #0c0c0c;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.muted { opacity: .85; }
.err { color: #ff6961; }
.ok { color: #7CFC90; }
@media (max-width: 1258px) {
  .plans { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 686px) {
  .plans { grid-template-columns: 1fr; }
}
</style>
