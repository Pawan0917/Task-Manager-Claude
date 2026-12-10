/**
 * @typedef {Object} Task
 * @property {string}  id         unique, immutable
 * @property {string}  title      trimmed, 1..100 chars
 * @property {boolean} completed  false on creation
 * @property {number}  createdAt  epoch ms
 */

let idCounter = 0

export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  idCounter += 1
  return `${Date.now().toString(36)}-${idCounter}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * @param {string} title already validated and trimmed
 * @returns {Task}
 */
export function createTask(title) {
  return {
    id: generateId(),
    title,
    completed: false,
    createdAt: Date.now(),
  }
}
