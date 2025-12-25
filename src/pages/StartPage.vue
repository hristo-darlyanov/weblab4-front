<template>
  <div class="page">
    <div class="grid" style="grid-template-columns: 1fr;">
      <div class="card">
        <div style="text-align:center; margin-bottom: 14px;">
          <div style="font-family: fantasy; color: red;">Дърлянов Христо Христов</div>
          <div style="opacity:.9;">P3219 • Вариант 9374</div>
        </div>

        <div style="text-align:center; font-size: 24px; font-weight: bold; margin-bottom: 14px;">
          {{ time }}
        </div>

        <form class="row" @submit.prevent="onLogin">
          <input v-model.trim="login" placeholder="Логин" autocomplete="username" />
          <input v-model="password" type="password" placeholder="Пароль" autocomplete="current-password" />
          <div class="err">{{ error }}</div>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <button class="btn" type="button" @click="onLogin">Войти</button>
            <button class="btn secondary" type="button" @click="onRegister">Регистрация</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, setToken } from '../api'

const router = useRouter()
const time = ref(new Date().toLocaleTimeString())
const login = ref('')
const password = ref('')
const error = ref('')

let t
onMounted(() => {
  t = setInterval(() => (time.value = new Date().toLocaleTimeString()), 8000)
})
onBeforeUnmount(() => clearInterval(t))
async function onRegister() {
  error.value = ''
  try {
    const res = await api.register(login.value, password.value)
    setToken(res.token)
    router.push('/app')
  } catch (e) {
    const msg = String(e.message || '')
    error.value = msg.includes('409') ? 'Пользователь уже существует' : 'Ошибка регистрации'
  }
}
async function onLogin() {
  error.value = ''
  try {
    const res = await api.login(login.value, password.value)
    setToken(res.token)
    router.push('/app')
  } catch {
    error.value = 'Неверный логин или пароль'
  }
}
</script>
