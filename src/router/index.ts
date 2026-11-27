import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/splash' },
  {
    path: '/splash',
    name: 'Splash',
    component: () => import('@/views/SplashPage.vue'),
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginPage.vue'),
  },
  { path: '/app', redirect: '/app/home' },
  {
    path: '/app/home',
    name: 'Home',
    component: () => import('@/views/HomePage.vue'),
  },
  {
    path: '/app/transfer-orders',
    name: 'TransferOrders',
    component: () => import('@/views/TransferOrdersPage.vue'),
  },
  {
    path: '/app/transfer-orders/:id/receive',
    name: 'ReceiveItems',
    component: () => import('@/views/ReceiveItemsPage.vue'),
  },
  {
    path: '/app/pull-out',
    name: 'PullOut',
    component: () => import('@/views/PullOutPage.vue'),
  },
  {
    path: '/app/pull-out/review',
    name: 'PullOutReview',
    component: () => import('@/views/PullOutReviewPage.vue'),
  },
  {
    path: '/app/to-history',
    name: 'TOHistory',
    component: () => import('@/views/TOHistoryPage.vue'),
  },
  {
    path: '/app/po-history',
    name: 'POHistory',
    component: () => import('@/views/POHistoryPage.vue'),
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// After a new deployment, old chunk filenames no longer exist on the server.
// Nginx returns index.html (SPA fallback) which the browser rejects as wrong MIME.
// Hard-navigating to the target route fetches the fresh index.html + new chunks.
router.onError((error, to) => {
  if (error.message.includes('dynamically imported module')) {
    window.location.assign(to.fullPath);
  }
});

export default router;
