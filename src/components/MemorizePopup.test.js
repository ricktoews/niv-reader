import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import MemorizePopup from './MemorizePopup';

const passage = [
  { verse: '38', text: 'It’s 1,000.' },
  { verse: '39', text: '“Hello!”' },
  { verse: '40', text: 'Next.' }
];

function setup() {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = jest.fn();
  const next = jest.fn();
  render(<MemorizePopup chapterLabel="Sample 1" start={0} passage={passage}
    next={next} close={jest.fn()} />);
  return next;
}

test('hint and review preserve progress and punctuation', () => {
  setup();
  const progress = screen.getByRole('progressbar');
  fireEvent.click(screen.getByText('Hint'));
  expect(screen.getByText('It’s')).toBeInTheDocument();
  fireEvent.click(screen.getByText('A'));
  expect(screen.getByText('A')).toHaveClass('incorrect');
  expect(progress.value).toBe(0);
  fireEvent.click(screen.getByText('I'));
  expect(screen.getByText('I')).toHaveClass('correct');
  fireEvent.click(screen.getByText('Reveal'));
  expect(screen.getByText('It’s 1,000.')).toBeInTheDocument();
  fireEvent.keyDown(screen.getByRole('dialog'), {key: '1'});
  expect(progress.value).toBe(1);
  fireEvent.click(screen.getByText('Resume'));
  fireEvent.click(screen.getByText('1'));
  expect(screen.getByText('Verse complete')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Practice again'));
  expect(progress.value).toBe(0);
});

test('practices a range and advances past its last verse', () => {
  const next = setup();
  fireEvent.change(screen.getByRole('combobox'), {target: {value:'1'}});
  expect(screen.getByRole('heading')).toHaveTextContent('Sample 1:38–39');
  expect(screen.getByRole('progressbar').max).toBe(3);
  for (const key of ['i','1','h']) fireEvent.keyDown(screen.getByRole('dialog'), {key});
  expect(screen.getByText('Passage complete')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Next verse'));
  expect(next).toHaveBeenCalledWith(2);
});
