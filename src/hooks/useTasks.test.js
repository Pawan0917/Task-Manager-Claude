import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTasks, tasksReducer } from './useTasks.js'
import { STORAGE_KEY } from '../services/storage.js'
import { ERROR_DUPLICATE, ERROR_EMPTY } from '../domain/validation.js'

afterEach(() => {
  vi.restoreAllMocks()
})

const stored = { id: 's1', title: 'Stored task', completed: false, createdAt: 50 }

describe('useTasks', () => {
  it('starts empty when nothing is stored', () => {
    const { result } = renderHook(() => useTasks())
    expect(result.current.tasks).toEqual([])
  })

  it('loads initial tasks from storage', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([stored]))
    const { result } = renderHook(() => useTasks())
    expect(result.current.tasks).toEqual([stored])
  })

  it('adds a valid task and returns ok', () => {
    const { result } = renderHook(() => useTasks())
    let outcome
    act(() => {
      outcome = result.current.addTask('  Buy milk ')
    })
    expect(outcome).toEqual({ ok: true })
    expect(result.current.tasks).toHaveLength(1)
    expect(result.current.tasks[0]).toMatchObject({ title: 'Buy milk', completed: false })
  })

  it('returns the error and leaves state unchanged on invalid input', () => {
    const { result } = renderHook(() => useTasks())
    let outcome
    act(() => {
      outcome = result.current.addTask('   ')
    })
    expect(outcome).toEqual({ ok: false, error: ERROR_EMPTY })
    expect(result.current.tasks).toEqual([])
  })

  it('rejects a case-insensitive duplicate', () => {
    const { result } = renderHook(() => useTasks())
    act(() => {
      result.current.addTask('Buy milk')
    })
    let outcome
    act(() => {
      outcome = result.current.addTask('  BUY MILK ')
    })
    expect(outcome).toEqual({ ok: false, error: ERROR_DUPLICATE })
    expect(result.current.tasks).toHaveLength(1)
  })

  it('toggles a task twice back to its original state without touching createdAt', () => {
    const { result } = renderHook(() => useTasks())
    act(() => {
      result.current.addTask('Buy milk')
    })
    const original = result.current.tasks[0]
    act(() => result.current.toggleTask(original.id))
    expect(result.current.tasks[0].completed).toBe(true)
    expect(result.current.tasks[0].createdAt).toBe(original.createdAt)
    act(() => result.current.toggleTask(original.id))
    expect(result.current.tasks[0]).toEqual(original)
  })

  it('deletes a task', () => {
    const { result } = renderHook(() => useTasks())
    act(() => {
      result.current.addTask('One')
      result.current.addTask('Two')
    })
    const [first] = result.current.tasks
    act(() => result.current.deleteTask(first.id))
    expect(result.current.tasks.map((t) => t.title)).toEqual(['Two'])
  })

  it('treats deleting an unknown id as a no-op', () => {
    const { result } = renderHook(() => useTasks())
    act(() => {
      result.current.addTask('One')
    })
    const before = result.current.tasks
    act(() => result.current.deleteTask('missing'))
    expect(result.current.tasks).toEqual(before)
  })

  it('writes changes to storage', () => {
    const { result } = renderHook(() => useTasks())
    act(() => {
      result.current.addTask('Persist me')
    })
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    expect(saved).toHaveLength(1)
    expect(saved[0].title).toBe('Persist me')
  })

  it('keeps working in memory when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    const { result } = renderHook(() => useTasks())
    act(() => {
      result.current.addTask('Still works')
    })
    expect(result.current.tasks).toHaveLength(1)
  })
})

describe('tasksReducer', () => {
  it('ignores an ADD whose title duplicates an existing task', () => {
    const state = [stored]
    const next = tasksReducer(state, {
      type: 'ADD',
      task: { id: 'x', title: ' STORED TASK ', completed: false, createdAt: 99 },
    })
    expect(next).toBe(state)
  })

  it('returns state unchanged for an unknown action', () => {
    const state = [stored]
    expect(tasksReducer(state, { type: 'NOPE' })).toBe(state)
  })
})
