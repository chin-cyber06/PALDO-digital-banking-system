import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import StatusBadge from '~/components/base/StatusBadge.vue'

const STATUSES = ['completed', 'pending', 'failed', 'reversed', 'cancelled']

describe('StatusBadge', () => {
  it('shows the status word', async () => {
    const wrapper = await mountSuspended(StatusBadge, { props: { status: 'completed' } })
    expect(wrapper.text()).toContain('completed')
  })

  it('adds the status as a CSS class', async () => {
    const wrapper = await mountSuspended(StatusBadge, { props: { status: 'failed' } })
    expect(wrapper.classes()).toContain('failed')
  })

  it.each(STATUSES)('shows an icon together with the word for %s', async (status) => {
    const wrapper = await mountSuspended(StatusBadge, { props: { status } })
    expect(wrapper.text().length).toBeGreaterThan(status.length)
  })

  it('hides the icon from screen readers', async () => {
    const wrapper = await mountSuspended(StatusBadge, { props: { status: 'pending' } })
    expect(wrapper.find('[aria-hidden="true"]').exists()).toBe(true)
  })

  it('shows a fallback icon for an unknown status', async () => {
    const wrapper = await mountSuspended(StatusBadge, { props: { status: 'unknown' } })
    expect(wrapper.text()).toContain('unknown')
    expect(wrapper.text().length).toBeGreaterThan('unknown'.length)
  })
})