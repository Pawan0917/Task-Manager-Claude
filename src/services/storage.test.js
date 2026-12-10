import { describe, it, expect, vi, afterEach } from 'vitest'
import { loadTasks, saveTasks, STORAGE_KEY } from './storage.js'

const valid = { id: 'a', title: 'Buy milk', completed: false, createdAt: 100 }

afterEach(() => {
  vi.restoreAllMocks()
})

describe('loadTasks', () => {
  it('returns an empty list when nothing is stored', () => {
    expect(loadTasks()).toEqual([])
  })

  it('round-trips saved tasks', () => {
    const tasks = [valid, { ...valid, id: 'b', title: 'Walk', completed: true }]
    saveTasks(tasks)
    expect(loadTasks()).toEqual(tasks)
  })

  it('returns an empty list for malformed JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(loadTasks()).toEqual([])
  })

  it('returns an empty list when the JSON is not an array', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ tasks: [valid] }))
    expect(loadTasks()).toEqual([])
  })

  it('keeps valid items and drops invalid ones', () => {
    const stored = [
      valid,
      null,
      'text',
      { ...valid, id: 5 },
      { ...valid, title: undefined },
      { ...valid, completed: 'yes' },
      { ...valid, createdAt: 'now' },
      { ...valid, createdAt: Infinity },
      { ...valid, id: 'ok', extra: 'dropped' },
    ]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
    expect(loadTasks()).toEqual([valid, { ...valid, id: 'ok' }])
  })

  it('returns an empty list when reading storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(loadTasks()).toEqual([])
  })
})

describe('saveTasks', () => {
  it('does not throw when writing storage fails', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() => saveTasks([valid])).not.toThrow()
  })
})
