import { useState } from 'react'
import './TaskForm.css'

const INPUT_ID = 'new-task-input'
const ERROR_ID = 'new-task-error'

export default function TaskForm({ onAdd, inputRef }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const result = onAdd(value)
    if (result.ok) {
      setValue('')
      setError('')
    } else {
      setError(result.error)
    }
    inputRef.current?.focus()
  }

  function handleChange(event) {
    setValue(event.target.value)
    if (error) setError('')
  }

  return (
    <form className="task-form" onSubmit={handleSubmit} noValidate>
      <label className="task-form__label" htmlFor={INPUT_ID}>
        New task
      </label>
      <div className="task-form__row">
        <input
          id={INPUT_ID}
          className="task-form__input"
          type="text"
          ref={inputRef}
          value={value}
          onChange={handleChange}
          autoComplete="off"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? ERROR_ID : undefined}
        />
        <button className="task-form__button" type="submit">
          Add
        </button>
      </div>
      <p id={ERROR_ID} className="task-form__error" role="alert">
        {error}
      </p>
    </form>
  )
}
