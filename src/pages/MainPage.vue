<template>
  <div class="page">
    <div class="grid">
      <section class="card">
        <h2>Ввод данных</h2>

        <div class="row">
          <div class="label">X</div>
          <div class="btnrow">
            <button v-for="v in xs" :key="v" class="chip" :class="{ active: x===v }" @click="x=v">{{ v }}</button>
          </div>
        </div>

        <div class="row">
          <div class="label">Y</div>
          <input v-model="yStr" placeholder="-3 … 3" />
        </div>

        <div class="row">
          <div class="label">R</div>
          <div class="btnrow">
            <button v-for="v in rs" :key="v" class="chip" :class="{ active: r===v }" @click="setR(v)">{{ v }}</button>
          </div>
        </div>

        <div class="err">{{ error }}</div>
        <div class="credits" v-if="credits">
          Кредиты сегодня: <b>{{ credits.remaining }}</b> / {{ credits.baseLimit + credits.extra }}
          (использовано {{ credits.used }})
        </div>
        <button class="btn" @click="submit">Отправить</button>
      </section>

      <section class="card">
        <h2>График области</h2>
        <div class="graphwrap">
          <canvas ref="canvas" @click="onCanvasClick"></canvas>
        </div>
      </section>

      <section class="card wide">
        <div class="topline">
          <h2 style="margin:0;">Результаты</h2>
          <button class="btn secondary" @click="logout">Выйти</button>
          <button class="btn secondary" @click="goToPremium">Premium</button>
          <button
              class="btn secondary"
              @click="goToLounge"
          >
            Premium Lounge
          </button>
        </div>

        <div class="tablewrap">
          <table>
            <thead>
            <tr>
              <th>X</th><th>Y</th><th>R</th><th>Попадание</th><th>Время (мс)</th><th>Момент</th>
            </tr>
            </thead>
            <tbody>
            <tr v-for="(row,i) in results" :key="i">
              <td>{{ row.x }}</td>
              <td>{{ row.y }}</td>
              <td>{{ row.r }}</td>
              <td>{{ row.hit ? 'Да' : 'Нет' }}</td>
              <td>{{ row.executionTimeMs }}</td>
              <td>{{ row.timestamp }}</td>
            </tr>
            </tbody>
          </table>
        </div>

        <div class="count">Всего записей: <b>{{ results.length }}</b></div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api, clearToken } from '../api'

const router = useRouter()

const xs = [-4,-3,-2,-1,0,1,2,3,4]
const rs = [-4,-3,-2,-1,0,1,2,3,4]

const x = ref(0)
const r = ref(1)
const yStr = ref('')
const error = ref('')
const results = ref([])
const scale = ref(null)
const me = ref(null)

const canvas = ref(null)
const domainMax = 5

const credits = ref(null)

async function refreshCredits() {
  try {
    credits.value = await api.status()
  } catch {
    credits.value = null
  }
}

function parseLocaleFloat(s) {
  const n = parseFloat(String(s ?? '').trim().replace(',', '.'))
  return Number.isFinite(n) ? n : NaN
}

function validate() {
  const y = parseLocaleFloat(yStr.value)
  if (!Number.isFinite(y)) return 'Y должен быть числом'
  if (y < -3 || y > 3) return 'Y вне диапазона (-3..3)'
  return ''
}

async function load() {
  results.value = await api.results()
  await refreshCredits()
  await nextTick()
  drawAll()
}

async function submit() {
  error.value = ''
  const msg = validate()
  if (msg) { error.value = msg; return }

  const y = parseLocaleFloat(yStr.value)
  try {
    await api.check(x.value, y, r.value)
    await load()
  } catch (e) {
    error.value = e?.message || 'Ошибка отправки данных'
    await refreshCredits()
  }
}

function setR(v) {
  r.value = v
  nextTick(drawAll)
}

async function logout() {
  clearToken()
  router.push('/')
}

function goToPremium() {
  router.push('/premium')
}

function recalcCanvas() {
  const c = canvas.value
  if (!c) return null

  const parent = c.parentElement
  const cssSize = Math.max(260, Math.min(520, parent ? parent.clientWidth : 520))

  const dpr = window.devicePixelRatio || 1
  c.style.width = cssSize + 'px'
  c.style.height = cssSize + 'px'
  c.width = Math.round(cssSize * dpr)
  c.height = Math.round(cssSize * dpr)

  const ctx = c.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const unit = cssSize / (domainMax * 2)
  const cx = cssSize / 2
  const cy = cssSize / 2

  const s = { c, ctx, size: cssSize, unit, cx, cy, dpr }
  scale.value = s
  return s
}

function drawRegion(s) {
  const { ctx } = s
  const sign = r.value < 0 ? -1 : 1
  const R = Math.abs(r.value)

  const toPx = (x) => s.cx + sign * x * s.unit
  const toPy = (y) => s.cy - sign * y * s.unit

  ctx.save()
  ctx.fillStyle = 'rgba(186,37,235,0.3)'
  ctx.strokeStyle = 'rgba(235,37,126,0.8)'
  ctx.lineWidth = 2

  // Rectangle: x in [-R/2, 0], y in [-R, 0]
  const x1 = -R / 2, x2 = 0
  const y1 = -R, y2 = 0

  ctx.beginPath()
  ctx.moveTo(toPx(x1), toPy(y2))
  ctx.lineTo(toPx(x2), toPy(y2))
  ctx.lineTo(toPx(x2), toPy(y1))
  ctx.lineTo(toPx(x1), toPy(y1))
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Quarter circle: x>=0, y<=0, radius R centered at origin
  const cx = toPx(0)
  const cy = toPy(0)
  const rad = R * s.unit

  const start = sign === 1 ? 0 : Math.PI
  const end   = sign === 1 ? Math.PI / 2 : (Math.PI * 1.5)

  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.arc(cx, cy, rad, start, end, false)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Triangle: (0,0), (R,0), (0,R/2)
  ctx.beginPath()
  ctx.moveTo(toPx(0), toPy(0))
  ctx.lineTo(toPx(R), toPy(0))
  ctx.lineTo(toPx(0), toPy(R / 2))
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

function drawPoints(s) {
  const { ctx } = s
  const sign = r.value < 0 ? -1 : 1

  const toPx = (x) => s.cx + sign * x * s.unit
  const toPy = (y) => s.cy - sign * y * s.unit

  const currentR = r.value

  for (const row of results.value) {
    if (Math.abs(row.r - currentR) > 1e-9) continue

    const px = toPx(row.x)
    const py = toPy(row.y)

    ctx.beginPath()
    ctx.arc(px, py, 4, 0, Math.PI * 2)
    ctx.fillStyle = row.hit ? '#16a34a' : '#dc2626'
    ctx.fill()
  }
}

function drawAxes(s) {
  const { ctx, size, unit, cx, cy } = s
  const sign = r.value < 0 ? -1 : 1
  const R = Math.abs(r.value)

  const toPx = (x) => cx + sign * x * unit
  const toPy = (y) => cy - sign * y * unit

  ctx.clearRect(0, 0, size, size)

  ctx.save()
  ctx.strokeStyle = '#e5e7eb33'
  ctx.lineWidth = 1
  for (let k = -domainMax; k <= domainMax; k++) {
    const gx = cx + k * unit
    const gy = cy - k * unit
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, size); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(size, gy); ctx.stroke()
  }
  ctx.restore()

  ctx.save()
  ctx.strokeStyle = '#ffadad'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, cy); ctx.lineTo(size, cy)
  ctx.moveTo(cx, 0); ctx.lineTo(cx, size)
  ctx.stroke()
  ctx.restore()

  ctx.save()
  ctx.fillStyle = '#ffacac'
  ctx.strokeStyle = '#ffadad'
  ctx.lineWidth = 2
  ctx.font = '12px sans-serif'

  const labels = [-R, -R / 2, R / 2, R].filter(v => Math.abs(v) > 1e-9)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  for (const v of labels) {
    const xTick = toPx(v)
    ctx.beginPath()
    ctx.moveTo(xTick, cy - 5)
    ctx.lineTo(xTick, cy + 5)
    ctx.stroke()
    ctx.fillText(String(v), xTick, cy + 6)
  }

  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  for (const v of labels) {
    const yTick = toPy(v)
    ctx.beginPath()
    ctx.moveTo(cx - 5, yTick)
    ctx.lineTo(cx + 5, yTick)
    ctx.stroke()
    ctx.fillText(String(v), cx - 6, yTick)
  }

  ctx.restore()
}

function onResize() {
  recalcCanvas()
  drawAll()
}

function drawAll() {
  const s = scale.value || recalcCanvas()
  if (!s) return
  drawAxes(s)
  drawRegion(s)
  drawPoints(s)
}

async function onCanvasClick(ev) {
  const s = scale.value
  if (!s) return

  const rect = s.c.getBoundingClientRect()

  const cssX = ev.clientX - rect.left
  const cssY = ev.clientY - rect.top

  const sign = r.value < 0 ? -1 : 1

  let xx = sign * (cssX - s.cx) / s.unit
  let yy = sign * (s.cy - cssY) / s.unit

  xx = Math.max(-4, Math.min(4, xx))
  yy = Math.max(-3, Math.min(3, yy))

  try {
    await api.check(Number(xx.toFixed(2)), Number(yy.toFixed(2)), r.value)
    await load()
  } catch (e) {
    error.value = e?.message || 'Ошибка отправки клика'
    await refreshCredits()
  }
}

function goToLounge() {
  router.push('/premium-lounge')
}

onMounted(async () => {
  try {
    me.value = await api.me()
  } catch {
    router.push('/')
    return
  }
  await refreshCredits()
  await load()
  recalcCanvas()
  drawAll()
  window.addEventListener('resize', onResize)
})


watch(r, () => nextTick(drawAll))
</script>
