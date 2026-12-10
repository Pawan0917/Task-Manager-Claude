import { describe, it, expect } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { STORAGE_KEY } from './services/storage.js'

async function addTasks(user, ...titles) {
  const input = screen.getByLabelText('New task')
  for (const title of titles) {
    await user.type(input, `${title}{Enter}`)
  }
}

const titlesInList = () =>
  screen.queryAllByRole('listitem').map((li) => within(li).getByRole('checkbox').closest('label').textContent)

describe('App: add, validation, order', () => {
  it('adds a task, clears the input, and keeps focus in it', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Buy milk')
    expect(titlesInList()).toEqual(['Buy milk'])
    const input = screen.getByLabelText('New task')
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
  })

  it('adds with the Add button as well as Enter', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('New task'), 'Via button')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(titlesInList()).toEqual(['Via button'])
  })

  it('shows newest tasks first', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'First', 'Second', 'Third')
    expect(titlesInList()).toEqual(['Third', 'Second', 'First'])
  })

  it('rejects whitespace, keeps the input, focuses it, and clears the error on typing', async () => {
    const user = userEvent.setup()
    render(<App />)
    const input = screen.getByLabelText('New task')
    await user.type(input, '   ')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Task title cannot be empty.')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveFocus()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    await user.type(input, 'x')
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
    expect(input).not.toHaveAttribute('aria-invalid')
  })

  it('rejects a case-insensitive duplicate', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Buy milk', '  BUY MILK ')
    expect(screen.getByRole('alert')).toHaveTextContent('A task with this title already exists.')
    expect(titlesInList()).toEqual(['Buy milk'])
  })

  it('rejects a title over 100 characters', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'a'.repeat(101))
    expect(screen.getByRole('alert')).toHaveTextContent('100 characters or fewer')
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})

describe('App: toggle and filters', () => {
  it('toggles completion and shows the active count', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'One', 'Two')
    expect(screen.getByText('2 tasks left')).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'One' }))
    expect(screen.getByRole('checkbox', { name: 'One' })).toBeChecked()
    expect(screen.getByText('1 task left')).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'One' }))
    expect(screen.getByRole('checkbox', { name: 'One' })).not.toBeChecked()
  })

  it('filters All, Active, and Completed with aria-pressed and empty states', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('No tasks yet.')).toBeInTheDocument()
    await addTasks(user, 'One', 'Two')
    await user.click(screen.getByRole('checkbox', { name: 'One' }))

    await user.click(screen.getByRole('button', { name: 'Active' }))
    expect(screen.getByRole('button', { name: 'Active' })).toHaveAttribute('aria-pressed', 'true')
    expect(titlesInList()).toEqual(['Two'])

    await user.click(screen.getByRole('button', { name: 'Completed' }))
    expect(titlesInList()).toEqual(['One'])

    await user.click(screen.getByRole('button', { name: 'All' }))
    expect(titlesInList()).toEqual(['Two', 'One'])
  })

  it('moves focus to the next task checkbox when a toggle removes the item from the view', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'A', 'B', 'C')
    await user.click(screen.getByRole('button', { name: 'Active' }))
    // visible order: C, B, A
    await user.click(screen.getByRole('checkbox', { name: 'C' }))
    expect(screen.getByRole('checkbox', { name: 'B' })).toHaveFocus()
  })

  it('moves focus to the previous checkbox when the last visible item leaves the view', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'A', 'B')
    await user.click(screen.getByRole('button', { name: 'Active' }))
    // visible order: B, A
    await user.click(screen.getByRole('checkbox', { name: 'A' }))
    expect(screen.getByRole('checkbox', { name: 'B' })).toHaveFocus()
  })

  it('moves focus to the filter button when the view becomes empty', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Only')
    await user.click(screen.getByRole('button', { name: 'Active' }))
    await user.click(screen.getByRole('checkbox', { name: 'Only' }))
    expect(screen.getByText('No active tasks.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Active' })).toHaveFocus()
  })
})

describe('App: delete with confirmation', () => {
  it('opens a dialog naming the task and deletes on Confirm', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Buy milk')
    await user.click(screen.getByRole('button', { name: 'Delete task: Buy milk' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAccessibleName('Delete this task?')
    expect(dialog).toHaveTextContent('Buy milk')
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    expect(screen.getByLabelText('New task')).toHaveFocus()
  })

  it('keeps the task and returns focus to the Delete button on Cancel', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Buy milk')
    const deleteButton = screen.getByRole('button', { name: 'Delete task: Buy milk' })
    await user.click(deleteButton)
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(titlesInList()).toEqual(['Buy milk'])
    expect(deleteButton).toHaveFocus()
  })

  it('keeps the task on Escape and can be reopened afterwards', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Buy milk')
    const deleteButton = screen.getByRole('button', { name: 'Delete task: Buy milk' })
    await user.click(deleteButton)
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(titlesInList()).toEqual(['Buy milk'])
    expect(deleteButton).toHaveFocus()
    await user.click(deleteButton)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('keeps the task when the backdrop is clicked', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Buy milk')
    await user.click(screen.getByRole('button', { name: 'Delete task: Buy milk' }))
    fireEvent.click(screen.getByRole('dialog'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(titlesInList()).toEqual(['Buy milk'])
  })

  it('does not close when clicking inside the dialog content', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Buy milk')
    await user.click(screen.getByRole('button', { name: 'Delete task: Buy milk' }))
    await user.click(screen.getByText('Delete this task?'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('moves focus to the next task Delete button after confirming', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'A', 'B', 'C')
    // visible order: C, B, A
    await user.click(screen.getByRole('button', { name: 'Delete task: C' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
    expect(titlesInList()).toEqual(['B', 'A'])
    expect(screen.getByRole('button', { name: 'Delete task: B' })).toHaveFocus()
  })

  it('moves focus to the previous task Delete button when the last item is deleted', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'A', 'B')
    // visible order: B, A
    await user.click(screen.getByRole('button', { name: 'Delete task: A' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('button', { name: 'Delete task: B' })).toHaveFocus()
  })
})

describe('App: ordering under every filter', () => {
  it('keeps newest-first order under All, Active, and Completed', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'A', 'B', 'C', 'D')
    await user.click(screen.getByRole('checkbox', { name: 'B' }))
    await user.click(screen.getByRole('checkbox', { name: 'D' }))

    expect(titlesInList()).toEqual(['D', 'C', 'B', 'A'])
    await user.click(screen.getByRole('button', { name: 'Active' }))
    expect(titlesInList()).toEqual(['C', 'A'])
    await user.click(screen.getByRole('button', { name: 'Completed' }))
    expect(titlesInList()).toEqual(['D', 'B'])
  })

  it('shows a context-specific empty message for each filter', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Only')
    await user.click(screen.getByRole('button', { name: 'Completed' }))
    expect(screen.getByText('No completed tasks.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'All' }))
    await user.click(screen.getByRole('checkbox', { name: 'Only' }))
    await user.click(screen.getByRole('button', { name: 'Active' }))
    expect(screen.getByText('No active tasks.')).toBeInTheDocument()
  })
})

describe('App: completed state', () => {
  it('keeps position and focus on the checkbox when toggling under All', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'A', 'B', 'C')
    const before = titlesInList()
    const checkbox = screen.getByRole('checkbox', { name: 'B' })
    await user.click(checkbox)
    expect(titlesInList()).toEqual(before)
    expect(checkbox).toHaveFocus()
    expect(checkbox.closest('li')).toHaveClass('task-item--completed')
    await user.click(checkbox)
    expect(checkbox.closest('li')).not.toHaveClass('task-item--completed')
  })

  it('announces outcomes in the status region', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'One')
    await user.click(screen.getByRole('checkbox', { name: 'One' }))
    expect(screen.getByRole('status')).toHaveTextContent('Task completed: One')
    await user.click(screen.getByRole('checkbox', { name: 'One' }))
    expect(screen.getByRole('status')).toHaveTextContent('Task marked active: One')
    await user.click(screen.getByRole('button', { name: 'Delete task: One' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('status')).toHaveTextContent('Task deleted: One')
  })
})

describe('App: dialog state stays in sync', () => {
  it('resets when the browser closes the dialog on its own', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Buy milk')
    const deleteButton = screen.getByRole('button', { name: 'Delete task: Buy milk' })
    await user.click(deleteButton)
    fireEvent(screen.getByRole('dialog'), new Event('close'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(titlesInList()).toEqual(['Buy milk'])
    await user.click(deleteButton)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('names the task being deleted and offers Cancel and Delete', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Buy milk', 'Walk dog')
    await user.click(screen.getByRole('button', { name: 'Delete task: Walk dog' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAccessibleDescription(/Walk dog/)
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })
})

describe('App: persistence (optional)', () => {
  it('saves tasks and restores them, with completion state, on remount', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    await addTasks(user, 'First', 'Second')
    await user.click(screen.getByRole('checkbox', { name: 'First' }))
    unmount()

    render(<App />)
    expect(titlesInList()).toEqual(['Second', 'First'])
    expect(screen.getByRole('checkbox', { name: 'First' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Second' })).not.toBeChecked()
  })

  it('does not restore a deleted task', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    await addTasks(user, 'Gone', 'Stays')
    await user.click(screen.getByRole('button', { name: 'Delete task: Gone' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
    unmount()

    render(<App />)
    expect(titlesInList()).toEqual(['Stays'])
  })

  it('renders an empty list when stored data is corrupt', () => {
    localStorage.setItem(STORAGE_KEY, '{oops')
    render(<App />)
    expect(screen.getByText('No tasks yet.')).toBeInTheDocument()
  })

  it('renders an empty list when stored data has the wrong shape', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ not: 'an array' }))
    render(<App />)
    expect(screen.getByText('No tasks yet.')).toBeInTheDocument()
  })
})

describe('App: security', () => {
  it('renders HTML in a title as literal text', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    const payload = '<img src=x onerror=alert(1)>'
    await addTasks(user, payload)
    expect(titlesInList()).toEqual([payload])
    expect(container.querySelector('img')).toBeNull()
  })
})

describe('App: accessibility structure', () => {
  it('exposes landmarks, a labelled form control, and a named filter group', () => {
    render(<App />)
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Task Manager' })).toBeInTheDocument()
    expect(screen.getByLabelText('New task')).toBeInTheDocument()
    const group = screen.getByRole('group', { name: 'Filter tasks' })
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'All',
      'Active',
      'Completed',
    ])
  })

  it('renders tasks as a list with a labelled checkbox and a named Delete button each', async () => {
    const user = userEvent.setup()
    render(<App />)
    await addTasks(user, 'Buy milk')
    expect(screen.getByRole('list')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Buy milk' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete task: Buy milk' })).toBeInTheDocument()
  })

  it('does not truncate over-length input with a maxlength attribute', () => {
    render(<App />)
    expect(screen.getByLabelText('New task')).not.toHaveAttribute('maxlength')
  })

  it('links the error message to the input only while an error is shown', async () => {
    const user = userEvent.setup()
    render(<App />)
    const input = screen.getByLabelText('New task')
    expect(input).not.toHaveAttribute('aria-describedby')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(input).toHaveAccessibleDescription('Task title cannot be empty.')
  })
})
