import type { ClientModule } from 'claude-code'

import type { Strip } from './pie'
import { HEIGHT, RIM, WIDTH, rimStrips, stripsOf } from './pie'

export type MeterProps = {
  label: string
  // 数字がまだない時、期限切れの時はnull
  percent: number | null
  color: string
}

// 円グラフ1つ分。上の行はカーソルを乗せた間だけ使い、普段は空けておく
const Meter: ClientModule<MeterProps, boolean> = (props, surface) => {
  const { Box, Text } = surface.elements
  const { label, percent, color } = props
  const isHovered = surface.state === true

  surface.onPointer(event => {
    const next = event.type !== 'leave'
    if (next !== (surface.state === true)) {
      surface.setState(next)
    }
  })

  const paint = (strips: Strip[], fill: string) =>
    strips.map(s => (
      <Box
        position="absolute"
        top={s.top}
        left={s.left}
        width={s.width}
        height={s.height}
        backgroundColor={fill}
      />
    ))

  return (
    <Box flexDirection="column" alignItems="flex-end" width="100%">
      <Text>{isHovered ? (percent === null ? '—' : `${percent}%`) : ' '}</Text>
      <Box gap={1} height={1} alignItems="center" flexShrink={0}>
        {/* この場所では文字の大きさを変えられないので、入力欄の枠と同じ薄い色で控えめにする */}
        <Text color="promptBorder">{label}</Text>
        {percent === null ? (
          <Text color="promptBorder">—</Text>
        ) : (
          <Box width={WIDTH} height={HEIGHT} flexShrink={0}>
            {/* 透明な所はカーソルに反応しないので、目に見えない薄さの板を敷く */}
            <Box
              position="absolute"
              top={0}
              left={0}
              width={WIDTH}
              height={HEIGHT}
              backgroundColor="rgba(0, 0, 0, 0.01)"
            />
            {paint(stripsOf(percent, (RIM + 1) / 2), color)}
            {/* 縁は中身と同じ色（青、70%から黄、90%から赤） */}
            {paint(rimStrips(), color)}
          </Box>
        )}
      </Box>
    </Box>
  )
}

export default Meter
