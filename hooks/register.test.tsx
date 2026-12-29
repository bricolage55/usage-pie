import { expect, mock, test } from 'claude-code/testing'

import { HEIGHT, RIM, WIDTH, rimStrips, stripsOf } from './pie'

const BAND = {
  plugin: 'usage-pie',
  component: 'BesidePrompt',
  surface: 'desktop',
  props: {
    maxColumns: 0,
    floatRows: 10,
    floatColumns: 80,
    isWorking: false,
    view: {},
  },
} as const

const NOW = Date.parse('2026-12-28T03:00:00Z')

// 画面に出る文字を、左から順につなげたもの（空けてある上の行は除く）
type Query = { type: 'Text'; in: string }
const words = async (ui: { findAll: (q: Query) => Promise<{ text: string }[]> }) => {
  const five = await ui.findAll({ type: 'Text', in: 'five_hour' })
  const week = await ui.findAll({ type: 'Text', in: 'seven_day' })
  return [...five, ...week].map(x => x.text.trim()).filter(Boolean).join(' ')
}

const usage = (five: number, week: number, weekReset = '2027-01-02T00:00:00Z') => ({
  context: { window: 200000 },
  rateLimits: [
    { kind: 'five_hour', percentUsed: five, resetsAt: '2026-12-28T06:00:00Z' },
    { kind: 'seven_day', percentUsed: week, resetsAt: weekReset },
  ],
  changed: ['rateLimits' as const],
})

test('数字が来る前は「—」', async ($, on) => {
  mock.clock(on, { now: NOW })
  const ui = await $.ui.mount(BAND)
  expect(await words(ui)).toBe('₅ — w —')
  await ui.unmount()
})

test('円を描き、期限切れは「—」に戻す', async ($, on) => {
  mock.clock(on, { now: NOW })
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.measure(usage(8, 92))
  const ui = await $.ui.mount(BAND)
  expect(await words(ui)).toBe('₅ w')
  expect((await ui.find({ type: 'Text', text: 'w', in: 'seven_day' }))?.props).toMatchObject({ color: 'promptBorder' })
  // 縁も中身と同じ色
  const rim = rimStrips().length
  const five = JSON.stringify(await ui.drawn({ in: 'five_hour' }))
  const week = JSON.stringify(await ui.drawn({ in: 'seven_day' }))
  expect(five.split('#3b82f6').length - 1).toBe(stripsOf(8, (RIM + 1) / 2).length + rim)
  expect(week.split('#ef4444').length - 1).toBe(stripsOf(92, (RIM + 1) / 2).length + rim)
  await $.session.measure(usage(50, 92, '2026-12-28T02:00:00Z'))
  expect(await words(ui)).toBe('₅ w —')
  await ui.unmount()
})

test('カーソルを乗せた円だけ%を出し、離すと消える', async ($, on) => {
  mock.clock(on, { now: NOW })
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.measure(usage(17, 100))
  const ui = await $.ui.mount(BAND)
  await ui.pointer({ in: 'five_hour', type: 'move', x: 4, y: 1 })
  expect(await words(ui)).toBe('17% ₅ w')
  await ui.pointer({ in: 'five_hour', type: 'leave', x: 4, y: 1 })
  expect(await words(ui)).toBe('₅ w')
  await ui.pointer({ in: 'seven_day', type: 'enter', x: 4, y: 1 })
  expect(await words(ui)).toBe('₅ 100% w')
  await ui.unmount()
})

test('塗った広さが%と合う（ずれは1%以内）', () => {
  const area = (percent: number) => stripsOf(percent, (RIM + 1) / 2).reduce((sum, s) => sum + s.width, 0)
  for (let percent = 0; percent <= 100; percent++) {
    expect(Math.abs((area(percent) / area(100)) * 100 - percent)).toBeLessThan(1)
  }
  for (const s of stripsOf(100)) {
    expect(s.left >= 0 && s.left + s.width <= WIDTH + 1e-9).toBe(true)
    expect(s.top >= 0 && s.top + s.height <= HEIGHT + 1e-9).toBe(true)
  }
})

test('縁は一周つながり、どこも同じくらいの厚み', () => {
  const strips = rimStrips()
  const middle = (1 + RIM) / 2
  for (let degree = 0; degree < 360; degree++) {
    const angle = (degree * Math.PI) / 180
    const x = ((middle * Math.sin(angle) + 1) / 2) * WIDTH
    const y = ((1 - middle * Math.cos(angle)) / 2) * HEIGHT
    const isInked = strips.some(
      s => x >= s.left && x <= s.left + s.width && y >= s.top && y <= s.top + s.height,
    )
    expect(isInked).toBe(true)
  }
  const thinnest = Math.min(...strips.map(s => Math.min(s.width / WIDTH, s.height / HEIGHT)))
  expect(thinnest).toBeGreaterThan((1 - RIM) / 2 - 1e-9)
})
