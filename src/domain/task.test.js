import { describe, it, expect, vi, afterEach } from 'vitest'
import { createTask, generateId } from './task.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('createTask', () => {
  it('creates an active task with the given title and a numeric timestamp', () => {
    const task = createTask('Buy milk')
    expect(task.title).toBe('Buy milk')
    expect(task.completed).toBe(false)
    expect(typeof task.createdAt).toBe('number')
    expect(typeof task.id).toBe('string')
  })

  it('generates unique ids', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => createTask('x').id))
    expect(ids.size).toBe(1000)
  })
})

describe('generateId fallback', () => {
  it('still returns unique ids when crypto.randomUUID is unavailable', () => {
    vi.stubGlobal('crypto', {})
    const ids = new Set(Array.from({ length: 1000 }, () => generateId()))
    expect(ids.size).toBe(1000)
    expect([...ids].every((id) => typeof id === 'string' && id.length > 0)).toBe(true)
  })
})
