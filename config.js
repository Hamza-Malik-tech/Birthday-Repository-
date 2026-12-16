/**
 * ============================================================
 *  BIRTHDAY SETTINGS  -  the default celebration
 * ============================================================
 * The easiest way to personalize everything is the editor:
 *   open  customize.html  (double-click works, no server needed).
 *
 * You can also edit this file by hand. Text supports placeholders:
 *   {name}     the birthday person's name        -> whatever you type in the editor
 *   {age}      their new age                     -> "30"
 *   {ordinal}  the age as an ordinal             -> "30th"
 *   {from}     who the surprise is from          -> e.g. "your friends"
 * If no age is set, "{ordinal} " and "{age} " simply disappear,
 * so "Happy {ordinal} birthday," becomes "Happy birthday,".
 *
 * Priority (last wins): this file -> js/custom.js (exported from the
 * editor) -> changes saved in this browser by the editor.
 */
window.BIRTHDAY_CONFIG = {
  name: '',          // the birthday person's name - empty shows "friend"
  age: '',            // e.g. 30 - leave empty to keep it a secret
  from: '',          // who it is from - empty hides every "from {from}" line

  theme: 'rose',      // rose | champagne | noir | celestial | garden | pastel | ocean
  decor: 'auto',      // auto (theme default) | hearts | stars | mixed
  candles: 'auto',    // auto (= the age from 1 to 12, otherwise 5) or a number from 1 to 12
  showEditButton: true, // small "Customize" button on the pages (hide it before sharing)

  letter: {
    eyebrow: 'Just for you',
    introTitle: 'A letter for you, {name}',
    to: 'Dear {name}',
    greeting: 'Happy birthday, {name}!',
    paragraphs: [
      'Today is all about you, and I could not let it pass without telling you how glad I am that you were born.',
      'You bring warmth to every room, laughter to every plan and kindness to everyone lucky enough to know you.',
      'I hope this new year of life gives back everything you give to others: joy, calm, adventure and plenty of reasons to smile.',
      'May your dreams grow bigger, your worries smaller and your days brighter than ever before.',
      'Thank you for every memory we have made so far. Here is to all the wonderful ones still waiting for us.',
    ],
    signoff: 'With love,',
    signature: '{from}',
    button: 'Discover your surprise',
  },

  celebration: {
    kicker: 'Happy {ordinal} birthday,',
    title: '{name}!',
    dedication: 'Celebrating you, your laugh and every wonderful moment you bring into the world.',
    wish: 'Make a wish…',
    cardTitle: 'Make a wish, {name}',
    cardMessage: 'Every candle on this cake stands for a reason to celebrate you. May this year bring you everything your heart wishes for.',
    cardSign: 'Happy birthday, from {from}',
  },

  music: {
    enabled: true,
    src: 'assets/music/happy-birthday.mp3',
    volume: 0.45,
  },

  // Photos: by default every image in assets/photos (see js/photos-data.js).
  // Add, remove and reorder them from customize.html.
};
