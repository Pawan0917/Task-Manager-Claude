import { describe, it, expect } from 'vitest'
import { sortNewestFirst } from './sorting.js'

const t = (id, createdAt) => ({ id, title: id, completed: false, createdAt })

describe('sortNewestFirst', () => {
  it('orders by createdAt descending', () => {
    const result = sortNewestFirst([t('a', 1), t('c', 3), t('b', 2)])
    expect(result.map((x) => x.id)).toEqual(['c', 'b', 'a'])
  })

  it('puts the later-inserted task first when timestamps are equal', () => {
    const result = sortNewestFirst([t('a', 5), t('b', 5), t('c', 5)])
    expect(result.map((x) => x.id)).toEqual(['c', 'b', 'a'])
  })

  it('does not mutate the input array', () => {
    const input = [t('a', 1), t('b', 2)]
    const snapshot = [...input]
    sortNewestFirst(input)
    expect(input).toEqual(snapshot)
  })

  it('handles an empty list', () => {
    expect(sortNewestFirst([])).toEqual([])
  })
})
