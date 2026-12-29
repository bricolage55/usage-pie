// 円グラフを細い横帯の集まりとして計算する（単位は文字のマス）

// 1マスの縦の長さは横の何倍か。円が縦長に見えたら大きく、横長に見えたら小さくする
export const ASPECT = 2.15
// 円の直径（行の高さを1とする）
export const HEIGHT = 0.58
export const WIDTH = HEIGHT * ASPECT

// 縁の内側の半径（円の半径を1とする）。小さくすると縁が太くなる
export const RIM = 0.86

const ROWS = 26
const STEPS = 72

export type Strip = { top: number; left: number; width: number; height: number }

// 真上から時計回りにpercentだけ塗った形。半径outerまでを塗る
export const stripsOf = (percent: number, outer = 1): Strip[] => {
  const share = Math.min(1, Math.max(0, percent / 100))
  const strips: Strip[] = []
  for (let row = 0; row < ROWS; row++) {
    const y = ((row + 0.5) / ROWS) * 2 - 1
    let start = -1
    for (let step = 0; step <= STEPS; step++) {
      const x = ((step + 0.5) / STEPS) * 2 - 1
      const turn = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1
      const radius = Math.hypot(x, y)
      const isFilled = step < STEPS && radius <= outer && turn < share
      if (isFilled && start < 0) {
        start = step
      } else if (!isFilled && start >= 0) {
        strips.push({
          top: (row / ROWS) * HEIGHT,
          left: (start / STEPS) * WIDTH,
          width: ((step - start) / STEPS) * WIDTH,
          // 帯のすき間が線に見えないよう、下の帯に少し重ねる
          height: (HEIGHT / ROWS) * (row < ROWS - 1 ? 1.25 : 1),
        })
        start = -1
      }
    }
  }
  return strips
}

const RIM_PARTS = 10

// 円の縁。上下は縦の短い帯、左右は横の短い帯で描く。
// 横帯だけで描くと、真上と真下が画面の1点より薄くなり、切れて見える
export const rimStrips = (): Strip[] => {
  const strips: Strip[] = []
  const reach = Math.SQRT1_2
  const size = (reach * 2) / RIM_PARTS
  const add = (x: number, y: number, width: number, height: number) =>
    strips.push({
      left: ((x + 1) / 2) * WIDTH,
      top: ((y + 1) / 2) * HEIGHT,
      width: (width / 2) * WIDTH,
      height: (height / 2) * HEIGHT,
    })
  for (let part = 0; part < RIM_PARTS; part++) {
    const from = -reach + part * size
    const middle = from + size / 2
    const outer = Math.sqrt(1 - middle * middle)
    const thick = outer - Math.sqrt(RIM * RIM - middle * middle)
    // となりの帯と少し重ねて、すき間を作らない
    const start = from - size * 0.15
    const length = size * 1.3
    add(start, -outer, length, thick)
    add(start, outer - thick, length, thick)
    add(-outer, start, thick, length)
    add(outer - thick, start, thick, length)
  }
  return strips
}
