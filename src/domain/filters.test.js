import { describe, it, expect } from 'vitest'
import { FILTERS, filterTasks } from './filters.js'

const tasks = [
  { id: '1', title: 'a', completed: false, createdAt: 1 },
  { id: '2', title: 'b', completed: true, createdAt: 2 },
  { id: '3', title: 'c', completed: false, createdAt: 3 },
]

describe('filterTasks', () => {
  it('returns every task for All', () => {
    expect(filterTasks(tasks, FILTERS.ALL)).toEqual(tasks)
  })

  it('returns only active tasks for Active', () => {
    expect(filterTasks(tasks, FILTERS.ACTIVE).map((t) => t.id)).toEqual(['1', '3'])
  })

  it('returns only completed tasks for Completed', () => {
    expect(filterTasks(tasks, FILTERS.COMPLETED).map((t) => t.id)).toEqual(['2'])
  })

  it('handles an empty list', () => {
    expect(filterTasks([], FILTERS.ACTIVE)).toEqual([])
  })

  it('falls back to all tasks for an unknown filter', () => {
    expect(filterTasks(tasks, 'bogus')).toEqual(tasks)
  })

  it('does not return the same array instance', () => {
    expect(filterTasks(tasks, FILTERS.ALL)).not.toBe(tasks)
  })
})
