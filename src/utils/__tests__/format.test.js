import { describe, it, expect } from 'vitest'
import { fmtTime } from '../format.js'

describe('fmtTime', () => {
  it('returns null for null input', () => {
    expect(fmtTime(null)).toBeNull()
  })

  it('returns null for undefined input', () => {
    expect(fmtTime(undefined)).toBeNull()
  })

  it('formats zero seconds', () => {
    expect(fmtTime(0)).toBe('0:00')
  })

  it('pads single-digit seconds', () => {
    expect(fmtTime(5)).toBe('0:05')
  })

  it('formats 59 seconds without rolling over', () => {
    expect(fmtTime(59)).toBe('0:59')
  })

  it('formats exactly one minute', () => {
    expect(fmtTime(60)).toBe('1:00')
  })

  it('formats a typical transcript timestamp', () => {
    expect(fmtTime(312)).toBe('5:12')
  })

  it('handles durations beyond one hour', () => {
    expect(fmtTime(3661)).toBe('61:01')
  })

  it('truncates fractional seconds', () => {
    expect(fmtTime(90.9)).toBe('1:30')
  })
})
