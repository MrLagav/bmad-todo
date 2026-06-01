import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { LoadingSpinner } from './LoadingSpinner'

test('renders with status role and Loading aria-label', () => {
  render(<LoadingSpinner />)
  const status = screen.getByRole('status')
  expect(status).toBeInTheDocument()
  expect(status).toHaveAttribute('aria-label', 'Loading')
})

test('has no accessibility violations', async () => {
  const { container } = render(<LoadingSpinner />)
  expect(await axe(container)).toHaveNoViolations()
})
