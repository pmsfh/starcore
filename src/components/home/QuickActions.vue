<script setup lang="ts">
// QuickActions：首页快速操作入口（v0.54 从 HomeView 拆出）
import { t } from '@/i18n'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { NAV_ITEMS } from '@/data/navigation'
import { useBreakpoint } from '@/composables/useBreakpoint'
import OnboardingBubble from '@/components/ui/OnboardingBubble.vue'
import Icon from '@/components/ui/Icon.vue'

defineProps<{
  /** 当前应显示的引导 step（null 表示不显示） */
  activeStep?: string | null
}>()
const emit = defineEmits<{
  dismiss: []
  skip: []
}>()

const router = useRouter()
const { isDesktop } = useBreakpoint()

// 快速操作入口：按 id 白名单从 NAV_ITEMS 派生（图标/路径同源），入口色为首页专属映射
type QuickEntry = { id: string; color: string; label?: string }

// 桌面端：四个主页面（侧栏之外的首页直达）
const DESKTOP_ENTRIES: QuickEntry[] = [
  { id: 'build', color: 'var(--color-core)' },
  // 「科技树」在首页入口沿用既有「科技」文案（v0.54 起口径，避免可见文案变化）
  { id: 'tech', color: 'var(--color-plasma)', label: t('home.quick.tech') },
  { id: 'map', color: 'var(--color-quantum)' },
  { id: 'army', color: 'var(--color-alert)' },
]
// 移动端：底栏已常驻建造/科技/星图/部队，首页入口改放底栏主位没有的三页
// （遗物 / 奇点重启 / 成就，均在底栏「更多」内），避免与底栏重复
const MOBILE_ENTRIES: QuickEntry[] = [
  { id: 'relic', color: 'var(--color-plasma)' },
  { id: 'prestige', color: 'var(--color-amber)' },
  { id: 'achievements', color: 'var(--color-quantum)' },
]
const quickActions = computed(() =>
  (isDesktop.value ? DESKTOP_ENTRIES : MOBILE_ENTRIES).map(({ id, color, label }) => {
    const item = NAV_ITEMS.find((n) => n.id === id)!
    return { ...item, color, label: label ?? item.label }
  })
)
</script>

<template>
  <!-- 快速操作入口：Hero 下方一行等宽紧凑按钮（桌面 4 个 / 移动 3 个，列数随入口数） -->
  <section class="quick-actions" :aria-label="t('home.quick.aria')">
    <!-- onboarding: 快速操作引导 -->
    <OnboardingBubble
      v-if="activeStep === 'home-quick'"
      class="ob-quick"
      :title="t('home.quick.aria')"
      :text="isDesktop ? t('home.quick.onboarding') : t('home.quick.onboardingMobile')"
      @dismiss="emit('dismiss')"
      @skip="emit('skip')"
    />
    <button
      v-for="action in quickActions"
      :key="action.id"
      class="quick-action-btn btn-secondary sm"
      :style="{ '--c': action.color }"
      @click="router.push(action.path)"
    >
      <Icon :name="action.icon" size="md" />
      <span>{{ action.label }}</span>
    </button>
  </section>
</template>

<style scoped>
/* 快速操作入口 */
.quick-actions {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: var(--space-2);
  position: relative;
}
.quick-action-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-1);
  border: 1px solid var(--color-border-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-t-secondary);
  font-size: var(--text-xs);
  font-weight: 500;
  transition: all var(--duration-fast) var(--ease-out);
  cursor: pointer;
}
.quick-action-btn svg {
  color: var(--c, var(--color-t-secondary));
}
.quick-action-btn:hover {
  border-color: var(--c, var(--color-core));
  color: var(--color-t-primary);
  background: var(--color-elevated);
}
.quick-action-btn:active {
  transform: scale(0.95);
}

/* onboarding 气泡定位（变体类承载定位与层级，v0.97）， */
.ob-quick {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  width: min(260px, 80vw);
  margin-bottom: var(--space-2);
  z-index: var(--z-onboarding);
}
</style>
