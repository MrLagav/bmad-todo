import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { EmptyState } from './EmptyState'

test('renders the empty-state message', () => {
  render(<EmptyState />)
  expect(screen.getByText(/no todos yet/i)).toBeInTheDocument()
})

test('has no accessibility violations', async () => {
  const { container } = render(<EmptyState />)
  expect(await axe(container)).toHaveNoViolations()
})
