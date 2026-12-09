import { Shape } from 'three'

export const noRaycast = () => null

export const note = new Shape()
note.moveTo(0.04, -0.1)
note.bezierCurveTo(-0.04, -0.23, -0.23, -0.13, -0.12, -0.025)
note.quadraticCurveTo(-0.07, 0.025, 0.016, 0)
note.lineTo(0.016, 0.25)
note.quadraticCurveTo(0.17, 0.24, 0.18, 0.12)
note.quadraticCurveTo(0.12, 0.18, 0.065, 0.18)
note.lineTo(0.065, -0.075)
note.closePath()

export const heart = new Shape()
heart.moveTo(0, -0.23)
heart.bezierCurveTo(-0.51, 0.09, -0.29, 0.39, 0, 0.16)
heart.bezierCurveTo(0.29, 0.39, 0.51, 0.09, 0, -0.23)

export const star = new Shape()
for (let index = 0; index < 8; index++) {
  const angle = index * Math.PI / 4
  const radius = index % 2 === 0 ? 0.105 : 0.026
  star[index === 0 ? 'moveTo' : 'lineTo'](radius * Math.cos(angle), radius * Math.sin(angle))
}
star.closePath()
