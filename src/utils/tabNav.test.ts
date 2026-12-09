/// <reference types="vitest/globals" />
import { nextTabIndex } from './tabNav'

describe('nextTabIndex', () => {
  it('ArrowRight from last wraps to first', () => expect(nextTabIndex(2, 3, 'ArrowRight')).toBe(0))
  it('ArrowRight moves forward', () => expect(nextTabIndex(0, 3, 'ArrowRight')).toBe(1))
  it('ArrowLeft from first wraps to last', () => expect(nextTabIndex(0, 3, 'ArrowLeft')).toBe(2))
  it('ArrowLeft moves back', () => expect(nextTabIndex(2, 3, 'ArrowLeft')).toBe(1))
  it('Home goes to first', () => expect(nextTabIndex(2, 3, 'Home')).toBe(0))
  it('End goes to last', () => expect(nextTabIndex(0, 3, 'End')).toBe(2))
  it('other keys keep the current tab', () => expect(nextTabIndex(1, 3, 'a')).toBe(1))
  it('single tab always 0', () => expect(nextTabIndex(0, 1, 'ArrowRight')).toBe(0))
  it('no tabs returns 0', () => expect(nextTabIndex(0, 0, 'End')).toBe(0))
})
