import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { diffWords } from '../components/Diff'
import Compressor from '../pages/Compressor'
import { api } from '../services/api'

afterEach(cleanup)

describe('diffWords', () => {
  it('marks removed words and keeps the rest', () => {
    const out = diffWords('please explain this', 'Explain this')
    expect(out.map((p) => p.type)).toEqual(['removed', 'same', 'same'])
  })
})

describe('Compressor page', () => {
  it('disables Compress for empty input and shows backend errors', async () => {
    vi.spyOn(api, 'pricing').mockResolvedValue({ pricing: {} })
    vi.spyOn(api, 'compress').mockRejectedValue({ response: { data: { detail: 'Text cannot be empty.' } } })
    render(<MemoryRouter><Compressor /></MemoryRouter>)
    const button = screen.getByRole('button', { name: 'Compress' })
    expect(button.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Original text'), { target: { value: 'hello' } })
    fireEvent.click(button)
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Text cannot be empty.'))
  })
})
