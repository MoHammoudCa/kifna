// Everything to change when you make this site your own is in this file.

// 1. The web app link of your sheet's script (Deploy > Manage deployments, it ends in /exec).
// The link alone opens nothing: the script only answers to your password, which is never kept in this code.
export const sheetUrl = 'https://script.google.com/macros/s/AKfycbxwmyhTxrioW0e2YJ08vp7XFGULgs66FRea3DFOb5IvRQDDaRYedb7VbUeYwWYVnW2OXg/exec'

// The page's own address, opened by the Android widget.
export const pageUrl = 'https://mohammoudca.github.io/kifna/'

// 2. The two people. The names must match PEOPLE in google/Code.gs.
// After changing anything in this file, run `npm run faces` to draw the pictures again.
// style: girl or boy. extras: any of glasses, beard, bow, necklace
export const people = [
  { name: 'Mhmd', id: 'mhmd', look: { style: 'boy', hair: '#3B2620', skin: '#F0C49E', eyes: '#3A2430', extras: [] } },
  { name: 'Rimo', id: 'rimo', look: { style: 'girl', hair: '#4A2C22', skin: '#F6CFAE', eyes: '#3A2430', extras: ['bow'] } },
]

// 3. The picker opened by Hungry, Bored and "Let's go out". Set it to '' if you don't have one.
export const pickerUrl = 'https://mohammoudca.github.io/our-places/#/pick'

export const moods = [
  { id: 'great', word: 'Great', tint: '#FFE08A' },
  { id: 'good', word: 'Good', tint: '#CDEBC5' },
  { id: 'okay', word: 'Okay', tint: '#E3E0DA' },
  { id: 'loved', word: 'Loved', tint: '#FFC9D6' },
  { id: 'hungry', word: 'Hungry', tint: '#FFD3A3', out: true },
  { id: 'sleepy', word: 'Sleepy', tint: '#CBD5F7' },
  { id: 'tired', word: 'Tired', tint: '#D9D0E8' },
  { id: 'bored', word: 'Bored', tint: '#C9E4E1', out: true },
  { id: 'stressed', word: 'Stressed', tint: '#FFCDB0' },
  { id: 'annoyed', word: 'Annoyed', tint: '#F7B5AE' },
  { id: 'low', word: 'Low', tint: '#BFDDF0' },
  { id: 'sick', word: 'Sick', tint: '#CFE6B8' },
]

export const tags = [
  { id: 'call', word: '📞 Call me' },
  { id: 'hug', word: '🤗 Need a hug' },
  { id: 'quiet', word: '🤫 Need some quiet' },
  { id: 'out', word: "🚗 Let's go out", out: true },
  { id: 'food', word: '🍟 Bring food' },
]
