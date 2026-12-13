import { createRouter, createWebHashHistory } from 'vue-router'
import GridBoard from './components/GridBoard.vue'
import GridWorkspace from './components/GridWorkspace.vue'
import TierBoard from './components/TierBoard.vue'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/tier',
      alias: '/',
      name: 'tier',
      component: TierBoard,
      meta: {
        title: '年度动画分组',
        description: '搜索动画，拖拽到不同档位，整理你的年度榜单。',
      },
    },
    {
      path: '/grid',
      component: GridWorkspace,
      redirect: { name: 'favorites' },
      meta: { grid: true },
      children: [
        {
          path: 'favorites',
          name: 'favorites',
          component: GridBoard,
          props: { mode: 'favorites' },
          meta: {
            title: '动画生涯喜好表',
            description: '点击格子搜索动画，选出每个类别最喜欢的一部。',
          },
        },
        {
          path: 'top20',
          name: 'top20',
          component: GridBoard,
          props: { mode: 'top20' },
          meta: {
            title: '年度动画 Top 20',
            description: '按名次填入最喜欢的 20 部动画，生成年度榜单。',
          },
        },
        {
          path: 'custom',
          name: 'custom',
          component: GridBoard,
          props: { mode: 'custom' },
          meta: {
            title: '自定义动画格子',
            description: '用自己选的类别生成格子，再填入喜欢的动画。',
          },
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'tier' } },
  ],
  scrollBehavior(to, from, savedPosition) {
    return savedPosition || { top: 0 }
  },
})

function updateFavicon(isGrid) {
  const base = import.meta.env.BASE_URL || '/'
  const href = `${base.endsWith('/') ? base : base + '/'}${isGrid ? 'favicon-grid.svg' : 'favicon-tier.svg'}`
  let link = document.querySelector('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  link.type = 'image/svg+xml'
  if (link.getAttribute('href') !== href) {
    link.setAttribute('href', href)
  }
}

router.afterEach((to, from, failure) => {
  if (failure) return
  document.title = to.meta.title
  document.body.classList.toggle('grid-mode', Boolean(to.meta.grid))
  updateFavicon(Boolean(to.meta.grid))
})

export default router
