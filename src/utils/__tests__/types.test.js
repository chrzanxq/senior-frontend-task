import { describe, it, expect } from 'vitest'
import { TYPE_COLORS, TYPE_LABELS } from '../types.js'

const EXPECTED_KEYS = ['process_stage', 'machine_element', 'machine_part', 'procedure', 'concept']

describe('TYPE_COLORS', () => {
  it('contains exactly the five node-type keys', () => {
    expect(Object.keys(TYPE_COLORS).sort()).toEqual(EXPECTED_KEYS.slice().sort())
  })

  it('all values are CSS hex colour strings', () => {
    for (const value of Object.values(TYPE_COLORS)) {
      expect(value).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })

  it('each type has a distinct colour', () => {
    const colours = Object.values(TYPE_COLORS)
    expect(new Set(colours).size).toBe(colours.length)
  })
})

describe('TYPE_LABELS', () => {
  it('contains exactly the five node-type keys', () => {
    expect(Object.keys(TYPE_LABELS).sort()).toEqual(EXPECTED_KEYS.slice().sort())
  })

  it('all values are non-empty strings', () => {
    for (const value of Object.values(TYPE_LABELS)) {
      expect(typeof value).toBe('string')
      expect(value.length).toBeGreaterThan(0)
    }
  })

  it('covers the same keys as TYPE_COLORS', () => {
    expect(Object.keys(TYPE_LABELS).sort()).toEqual(Object.keys(TYPE_COLORS).sort())
  })
})
