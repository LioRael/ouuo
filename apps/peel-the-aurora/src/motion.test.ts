import { expect, it } from 'vitest'
import { demonstration, drag } from './motion'

it('starts closed, lifts, rebounds and stops after six seconds', () => {
  expect(demonstration(0.7)).toBe(0)
  expect(demonstration(3.5)).toBeGreaterThan(0.8)
  expect(demonstration(4.68)).toBeLessThan(0)
  expect(demonstration(6)).toBe(0)
})

it('separates diagonal pull from twist and bounds both', () => {
  expect(drag(0.5, 0, -1, -1)).toEqual({ target: 0, bias: 0 })
  expect(drag(0, 0, 1, 1)).toEqual({ target: 1, bias: 0 })
  expect(drag(0, 0, 0, 2)).toEqual({ target: 1, bias: 0.255 })
  expect(drag(0.4, 0, 0.2, -0.2)).toEqual({ target: 0.4, bias: -0.192 })
})
