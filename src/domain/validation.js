export const MAX_TITLE_LENGTH = 100

export const ERROR_EMPTY = 'Task title cannot be empty.'
export const ERROR_TOO_LONG = `Task title must be ${MAX_TITLE_LENGTH} characters or fewer.`
export const ERROR_DUPLICATE = 'A task with this title already exists.'

export function normalizeTitle(title) {
  return (title ?? '').trim().toLowerCase()
}

/**
 * @param {string} title raw user input
 * @param {import('./task.js').Task[]} existingTasks all tasks, including completed ones
 * @returns {{ valid: true, value: string } | { valid: false, error: string }}
 */
export function validateTitle(title, existingTasks) {
  const trimmed = (title ?? '').trim()

  if (trimmed.length === 0) {
    return { valid: false, error: ERROR_EMPTY }
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return { valid: false, error: ERROR_TOO_LONG }
  }
  const normalized = trimmed.toLowerCase()
  if (existingTasks.some((task) => normalizeTitle(task.title) === normalized)) {
    return { valid: false, error: ERROR_DUPLICATE }
  }
  return { valid: true, value: trimmed }
}
