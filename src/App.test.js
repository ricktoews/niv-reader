import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

beforeEach(() => {
  localStorage.clear();
  HTMLElement.prototype.scrollIntoView = jest.fn();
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

test('opens a reference, remembers the verse and restores the text size', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => [
    {verse: 1, text: 'Start'}, {verse: 16, text: 'Destination'}
  ] });
  const first = render(<MemoryRouter><App /></MemoryRouter>);
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, {target: {value: 'John 3:16'}});
  fireEvent.keyDown(search, {key: 'Enter'});
  expect((await screen.findByText('Destination')).parentElement).toHaveClass('arrival');
  fireEvent.click(screen.getByLabelText('Reading preferences'));
  fireEvent.change(screen.getByLabelText('Text size'), {target: {value: '26'}});
  fireEvent.click(screen.getByText('Dark'));
  fireEvent.change(screen.getByLabelText('Line spacing'), {target: {value: '2.1'}});
  first.unmount();
  document.documentElement.removeAttribute('data-theme');
  renderAt('/');
  fireEvent.click(screen.getByText('Continue reading'));
  const verse = (await screen.findByText('Destination')).parentElement;
  expect(verse).toHaveClass('arrival');
  expect(document.documentElement.dataset.theme).toBe('Dark');
  expect(verse.style.lineHeight).toBe('2.1');
  expect(verse.style.fontSize).toBe('26px');
  expect(verse.scrollIntoView).toHaveBeenCalled();
});

test('offers recent chapters and handles a missing verse without replacing resume', async () => {
  fetch.mockResolvedValue({ok: true, json: async () => [{verse: 1, text: 'Start'}]});
  renderAt('/John/3');
  await screen.findByText('Start');
  fireEvent.click(screen.getByLabelText('Next chapter, John 4'));
  await screen.findByText('Start');
  fireEvent.click(screen.getByLabelText('NIV Reader home'));
  expect(screen.queryByText('John 3:1')).toBeNull();
  fireEvent.click(screen.getByRole('button', {name: 'Recent passages'}));
  expect(screen.getByText('John 3:1')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Close'));
  expect(screen.queryByText('John 3:1')).toBeNull();
  fireEvent.change(screen.getByRole('searchbox'), {target: {value: 'Rom 8:99'}});
  fireEvent.click(screen.getByText('Read Romans 8:99'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Verse 99');
  fireEvent.click(screen.getByLabelText('NIV Reader home'));
  expect(screen.getByText(/John 4:1/)).toBeInTheDocument();
});
