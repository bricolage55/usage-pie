import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limit } from '../types'

const limits = atom({ plugin: 'usage-pie', key: 'limits' } as const, [])

// 文字の大きさは変えられないので、もともと小さい文字を使う（₅は下付きの5、wはweek）
const WINDOWS = [
  { kind: 'five_hour', label: '₅' },
  { kind: 'seven_day', label: 'w' },
] as const

// 入力欄の右端から左へ寄せる幅（文字数）
const RIGHT = 2

// 70%から黄、90%から赤
const colorOf = (percent: number) =>
  percent >= 90 ? '#ef4444' : percent >= 70 ? '#eab308' : '#3b82f6'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    const { rateLimits } = await $.session.usage()
    if (rateLimits.length > 0) {
      await update($, limits, (): Limit[] => rateLimits)
    }
    return result
  })

  on('session.measure', async ($, e, next) => {
    if (e.rateLimits.length > 0) {
      await update($, limits, (): Limit[] => e.rateLimits)
    }
    return next(e)
  })

  // 幅0の升から、入力欄のすぐ上の右端へ浮かせる
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.floatRows < 1) {
      return next(e)
    }

    const known = await read($, limits)
    const now = await $.clock.now()
    const { Box, Client } = $.ui.resolve(e)

    const meters = WINDOWS.map(({ kind, label }) => {
      const limit = known.find(l => l.kind === kind)
      const resetsAt = limit?.resetsAt ? Date.parse(limit.resetsAt) : NaN
      // まだ数字がないか、戻る時刻を過ぎて古くなった数字は出さない
      const isFresh = limit !== undefined && !(resetsAt <= now)
      return { kind, label, percent: isFresh ? Math.round(limit.percentUsed) : null }
    })

    return (
      <Box width={0}>
        <Box
          position="absolute"
          anchor="above"
          right={RIGHT}
          width={Math.min(44, Math.max(1, e.props.floatColumns - RIGHT))}
          justifyContent="flex-end"
        >
          <Box gap={1} flexShrink={0}>
            {meters.map(m => (
              <Client
                key={m.kind}
                module="./meter.tsx"
                width={4}
                height={2}
                props={{ label: m.label, percent: m.percent, color: colorOf(m.percent ?? 0) }}
              />
            ))}
          </Box>
        </Box>
      </Box>
    )
  })
}
