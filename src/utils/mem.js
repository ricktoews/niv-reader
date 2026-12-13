// Keep offsets into the original text so punctuation and spacing survive practice.
export function practiceWords(text) {
  const words = [];
  const pattern = /[a-z0-9]+(?:['’][a-z0-9]+|,\d+)*/gi;
  let match;
  while ((match = pattern.exec(text))) {
    words.push({ start: match.index, word: match[0] });
  }
  return words;
}
