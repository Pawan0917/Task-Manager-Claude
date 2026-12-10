import { useCallback, useEffect, useReducer } from 'react'
import { createTask } from '../domain/task.js'
import { normalizeTitle, validateTitle } from '../domain/validation.js'
import { loadTasks, saveTasks } from '../services/storage.js'

export function tasksReducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      // Last line of defence against two rapid submits of the same title.
      const normalized = normalizeTitle(action.task.title)
      if (state.some((task) => normalizeTitle(task.title) === normalized)) return state
      return [...state, action.task]
    }
    case 'TOGGLE':
      return state.map((task) =>
        task.id === action.id ? { ...task, completed: !task.completed } : task,
      )
    case 'DELETE':
      return state.filter((task) => task.id !== action.id)
    default:
      return state
  }
}

export function useTasks() {
  const [tasks, dispatch] = useReducer(tasksReducer, undefined, loadTasks)

  // Also runs on mount and twice under StrictMode in development; the write is idempotent.
  useEffect(() => {
    saveTasks(tasks)
  }, [tasks])

  const addTask = useCallback(
    (title) => {
      const result = validateTitle(title, tasks)
      if (!result.valid) return { ok: false, error: result.error }
      dispatch({ type: 'ADD', task: createTask(result.value) })
      return { ok: true }
    },
    [tasks],
  )

  const toggleTask = useCallback((id) => dispatch({ type: 'TOGGLE', id }), [])
  const deleteTask = useCallback((id) => dispatch({ type: 'DELETE', id }), [])

  return { tasks, addTask, toggleTask, deleteTask }
}
