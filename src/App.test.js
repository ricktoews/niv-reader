import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

beforeEach(() => {
  window.scrollTo = jest.fn();
  global.fetch = jest.fn();
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = jest.fn();
});

function renderAt(path) {
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

test('searches across Testaments and opens a chapter', () => {
  fetch.mockResolvedValue({ok: false});
  renderAt('/');
  fireEvent.change(screen.getByRole('searchbox'), {target: {value: 'john'}});
  fireEvent.click(screen.getByText('1 John'));
  fireEvent.click(screen.getByText('2'));
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('1%20John/2'), expect.anything());
  return screen.findByRole('alert');
});

test('retries a failed passage and practices through the final verse', async () => {
  fetch.mockRejectedValueOnce(new Error()).mockResolvedValue({
    ok: true, json: async () => [{verse: '1', text: 'Example words.'}]
  });
  renderAt('/John/3');
  fireEvent.click(await screen.findByText('Retry'));
  fireEvent.click(await screen.findByText('Example words.'));
  fireEvent.keyDown(screen.getByRole('dialog'), {key: 'e'});
  fireEvent.click(screen.getByText('W'));
  expect(screen.getByText('Verse complete')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Finish'));
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(screen.getByLabelText('Next chapter, John 4'));
  expect(await screen.findByText('Example words.')).toBeInTheDocument();
  expect(fetch).toHaveBeenLastCalledWith(expect.stringContaining('John/4'), expect.anything());
});
