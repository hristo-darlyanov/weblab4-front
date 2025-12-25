<template>
  <div class="page">
    <div class="grid" style="grid-template-columns: 1fr;">
      <section class="card">
        <div class="topline">
          <h2 style="margin:0;">Premium Lounge</h2>
          <button class="btn secondary" type="button" @click="goBack">Назад</button>
        </div>

        <div class="err" v-if="error" style="margin-top:10px;">{{ error }}</div>

        <div v-if="data" style="margin-top:12px;">
          <div class="ok">{{ data.message }}</div>
          <div style="margin-top:8px;">Пользователь: <b>{{ data.login }}</b></div>
          <div>Роль: <b>{{ data.role }}</b></div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'

const router = useRouter()
const data = ref(null)
const error = ref('')

function goBack() {
  router.push('/app')
}

onMounted(async () => {
  try {
    data.value = await api.lounge()
  } catch (e) {
    error.value = e?.message || 'Нет доступа'
    router.push('/app')
  }
})
</script>

<style scoped>
.err { color: #ff6961; }
.ok { color: #7CFC90; }
</style>
