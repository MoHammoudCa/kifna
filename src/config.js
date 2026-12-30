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

// The faces are drawn in src/faces.js and src/more-faces.js, so a new mood needs a drawing there too.
export const moods = [
  { id: 'great', word: 'Great', tint: '#FFE08A', group: 'Feeling good' },
  { id: 'good', word: 'Good', tint: '#CDEBC5', group: 'Feeling good' },
  { id: 'okay', word: 'Okay', tint: '#E3E0DA', group: 'Feeling good' },
  { id: 'excited', word: 'Excited', tint: '#FFD76B', group: 'Feeling good' },
  { id: 'proud', word: 'Proud', tint: '#B9DDF5', group: 'Feeling good' },
  { id: 'motivated', word: 'Motivated', tint: '#FFBE8A', group: 'Feeling good' },
  { id: 'energetic', word: 'Energetic', tint: '#FFF0A0', group: 'Feeling good' },
  { id: 'silly', word: 'Silly', tint: '#E7F08F', group: 'Feeling good' },
  { id: 'loved', word: 'Loved', tint: '#FFC9D6', group: 'Us' },
  { id: 'missing', word: 'Missing you', tint: '#F9CFE8', group: 'Us' },
  { id: 'clingy', word: 'Clingy', tint: '#EBCFB4', group: 'Us' },
  { id: 'jealous', word: 'Jealous', tint: '#BFE0B0', group: 'Us' },
  { id: 'busy', word: 'Busy', tint: '#CBD8DD', group: 'Us' },
  { id: 'hungry', word: 'Hungry', tint: '#FFD3A3', group: 'Body', out: true },
  { id: 'sleepy', word: 'Sleepy', tint: '#CBD5F7', group: 'Body' },
  { id: 'tired', word: 'Tired', tint: '#D9D0E8', group: 'Body' },
  { id: 'bored', word: 'Bored', tint: '#C9E4E1', group: 'Body', out: true },
  { id: 'drained', word: 'Drained', tint: '#CFCBC6', group: 'Body' },
  { id: 'headache', word: 'Headache', tint: '#E9C7CF', group: 'Body' },
  { id: 'cold', word: 'Cold', tint: '#BDE8F5', group: 'Body' },
  { id: 'sick', word: 'Sick', tint: '#CFE6B8', group: 'Body' },
  { id: 'low', word: 'Low', tint: '#BFDDF0', group: 'Rough day' },
  { id: 'lonely', word: 'Lonely', tint: '#C3C8E6', group: 'Rough day' },
  { id: 'disappointed', word: 'Disappointed', tint: '#C5CEDA', group: 'Rough day' },
  { id: 'stressed', word: 'Stressed', tint: '#FFCDB0', group: 'Rough day' },
  { id: 'overwhelmed', word: 'Overwhelmed', tint: '#D3C4EE', group: 'Rough day' },
  { id: 'nervous', word: 'Nervous', tint: '#D6E4C9', group: 'Rough day' },
  { id: 'annoyed', word: 'Annoyed', tint: '#F7B5AE', group: 'Rough day' },
  { id: 'irritable', word: 'Irritable', tint: '#F2C2A6', group: 'Rough day' },
  { id: 'angry', word: 'Angry', tint: '#F39A90', group: 'Rough day' },
]

export const tags = [
  { id: 'call', word: '📞 Call me' },
  { id: 'hug', word: '🤗 Need a hug' },
  { id: 'quiet', word: '🤫 Need some quiet' },
  { id: 'out', word: "🚗 Let's go out", out: true },
  { id: 'food', word: '🍟 Bring food' },
]
