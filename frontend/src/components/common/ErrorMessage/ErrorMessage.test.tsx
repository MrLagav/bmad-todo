import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { ErrorMessage } from './ErrorMessage'

test('renders the generic message when no message prop is given', () => {
  render(<ErrorMessage />)
  const alert = screen.getByRole('alert')
  expect(alert).toBeInTheDocument()
  expect(alert).toHaveTextContent(/something went wrong/i)
})

test('renders a custom message when provided', () => {
  render(<ErrorMessage message="Could not load todos" />)
  expect(screen.getByRole('alert')).toHaveTextContent('Could not load todos')
})

test('has no accessibility violations', async () => {
  const { container } = render(<ErrorMessage />)
  expect(await axe(container)).toHaveNoViolations()
})
