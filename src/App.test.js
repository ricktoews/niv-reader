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
  fireEvent.click(screen.getByRole('button', {name: 'My library'}));
  expect(screen.getByText('John 3:1')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Close'));
  expect(screen.queryByText('John 3:1')).toBeNull();
  fireEvent.change(screen.getByRole('searchbox'), {target: {value: 'Rom 8:99'}});
  fireEvent.click(screen.getByText('Read Romans 8:99'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Verse 99');
  fireEvent.click(screen.getByLabelText('NIV Reader home'));
  expect(screen.getByText(/John 4:1/)).toBeInTheDocument();
});

test('persists verse marks and removes them from the library', async () => {
  fetch.mockResolvedValue({ok: true, json: async () => [{verse: '16', text: 'Sample'}]});
  const first = render(<MemoryRouter initialEntries={['/John/3']}><App /></MemoryRouter>);
  fireEvent.click(await screen.findByLabelText('Verse 16 options'));
  fireEvent.click(screen.getByText('Bookmark'));
  fireEvent.click(screen.getByText('Highlight'));
  fireEvent.click(screen.getByLabelText('Close'));
  expect(screen.getByText('Sample')).toHaveClass('highlighted');
  first.unmount();
  renderAt('/');
  fireEvent.click(screen.getByLabelText('My library'));
  const collection = screen.getByRole('button', {name: 'Recent passages'});
  fireEvent.click(collection);
  fireEvent.click(screen.getByText('Bookmarks (1)'));
  fireEvent.click(screen.getByLabelText('Remove John 3:16'));
  expect(screen.queryByLabelText('Remove John 3:16')).toBeNull();
  fireEvent.click(collection);
  fireEvent.click(screen.getByText('Highlights (1)'));
  fireEvent.click(screen.getByText('John 3:16'));
  expect(await screen.findByText('Sample')).toHaveClass('highlighted');
  expect(screen.getByLabelText('Verse 16 options')).toBeInTheDocument();
});

test('reopens saved ranges and logs only completed practice', async () => {
  fetch.mockResolvedValue({ok: true, json: async () => [
    {verse: '16', text: 'First'}, {verse: '17', text: 'Second'}
  ]});
  renderAt('/John/3');
  fireEvent.click(await screen.findByText('First'));
  fireEvent.change(screen.getByRole('combobox'), {target: {value: '1'}});
  fireEvent.click(screen.getByLabelText('Save memory passage'));
  fireEvent.click(screen.getByLabelText('Close'));
  fireEvent.click(screen.getByLabelText('NIV Reader home'));
  fireEvent.click(screen.getByLabelText('My library'));
  fireEvent.click(screen.getByText('Recent passages'));
  expect(screen.getByText('Practice history (0)')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Memory passages (1)'));
  fireEvent.click(screen.getByText('John 3:16–17'));
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toHaveAttribute('aria-label', 'Memorize John 3:16–17');
  fireEvent.keyDown(dialog, {key:'f'});
  fireEvent.keyDown(dialog, {key:'s'});
  fireEvent.click(screen.getByText('Finish'));
  fireEvent.click(screen.getByLabelText('NIV Reader home'));
  fireEvent.click(screen.getByLabelText('My library'));
  fireEvent.click(screen.getByText('Recent passages'));
  fireEvent.click(screen.getByText('Practice history (1)'));
  expect(screen.getByText('Practice history (1)')).toBeInTheDocument();
  expect(screen.getByText('John 3:16–17')).toBeInTheDocument();
});

test('navigates the library picker and dismisses it without closing the library', () => {
  renderAt('/');
  fireEvent.click(screen.getByLabelText('My library'));
  const trigger = screen.getByText('Recent passages');
  fireEvent.click(trigger);
  fireEvent.keyDown(trigger, {key: 'End'});
  expect(screen.getByText('Practice history (0)')).toHaveFocus();
  fireEvent.keyDown(document.activeElement, {key: 'ArrowUp'});
  expect(screen.getByText('Memory passages (0)')).toHaveFocus();
  fireEvent.keyDown(document.activeElement, {key: 'Escape'});
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});
