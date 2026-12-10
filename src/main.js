import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router.js'
import emitter from './utils/eventBus'

const app = createApp(App)

app.config.globalProperties.$bus = emitter
app.use(router)

app.mount('#app')
