import { createRouter, createWebHistory } from 'vue-router'
import StartPage from './pages/StartPage.vue'
import MainPage from './pages/MainPage.vue'
import PremiumPage from './pages/PremiumPage.vue';
import PremiumLounge from "./pages/PremiumLounge.vue";
import { api } from './api'

const router = createRouter({
    history: createWebHistory(),
    routes: [
        { path: '/', component: StartPage },
        { path: '/app', component: MainPage },
        { path: '/premium', component: PremiumPage },
        { path: '/premium-lounge', component: PremiumLounge }
    ]
})

router.beforeEach(async (to) => {
    if (to.path !== '/app') return true
    try {
        await api.me()
        return true
    } catch {
        return '/'
    }
})

export default router
