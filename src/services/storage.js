export const STORAGE_KEY = 'taskManager.tasks.v1'

function isValidTask(item) {
  return (
    item !== null &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.completed === 'boolean' &&
    typeof item.createdAt === 'number' &&
    Number.isFinite(item.createdAt)
  )
}

// Stored data is untrusted: any failure or bad shape yields an empty list instead of an error.
export function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidTask).map(({ id, title, completed, createdAt }) => ({
      id,
      title,
      completed,
      createdAt,
    }))
  } catch {
    return []
  }
}

// Persistence is optional: write failures (private mode, quota) are ignored and the app keeps working in memory.
export function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  } catch {
    // ignore
  }
}
