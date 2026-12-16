/**
 * Visual themes. Each theme drives both the interface (CSS variables) and
 * the 3D scenes (lights, cake, decorations, particles).
 *
 * CSS roles: night = background, wine = headings on paper, wine-deep = transition
 * veil, rose = secondary accent, blush = soft text, gold = main accent (buttons),
 * cream = paper, ink = text on paper, muted = hints.
 */
(function () {
  var B = (window.Bday = window.Bday || {});

  B.THEMES = {
    rose: {
      label: 'Rose & Wine',
      note: 'Romantic and warm',
      decor: 'hearts',
      cover: 0,
      css: {
        night: '#1a0c12', 'night-2': '#241118', wine: '#7a1a30', 'wine-deep': '#2a0f18', rose: '#c4475d', blush: '#e9a3ab',
        gold: '#d6b273', 'gold-light': '#e8cc96', 'gold-deep': '#b8925a', cream: '#f7efe4', ink: '#3a1d25', muted: '#b39a9d',
      },
      three: {
        sky: '#ffe8d6', ground: '#2a0f18', rim: '#ff7d95', rim2: '#d6b273',
        decor: ['#c4475d', '#e9a3ab', '#7a1a30', '#d6b273'],
        sparkles: ['#ffd9a0', '#ffb3c1', '#fff1dc'],
        petals: ['#b3203d', '#d9707f', '#f0b9bc', '#8f1630', '#f3ddd3'],
        confetti: ['#d6b273', '#e9a3ab', '#f7efe4', '#c4475d', '#7a1a30'],
        tiers: ['#f4e8db', '#e8bcb7', '#f6ede3'],
        roses: ['#9e1c35', '#e6a5a8', '#f3e2d3'],
        candles: ['#f8efe6', '#e9b7b9'],
        metal: '#d8b06a', pearl: '#fbf3ea', leaf: '#4b6b47',
        liner: '#6e1a2d', wax: '#8c1830', waxLight: '#a8263f',
      },
    },

    champagne: {
      label: 'Champagne',
      note: 'Ivory, light and elegant',
      decor: 'stars',
      cover: 4,
      css: {
        night: '#17130f', 'night-2': '#201a14', wine: '#7a5a3a', 'wine-deep': '#1d1712', rose: '#c9a27a', blush: '#ecd9bf',
        gold: '#dcc08f', 'gold-light': '#ecd6ac', 'gold-deep': '#b39463', cream: '#faf5ec', ink: '#3a2e22', muted: '#b0a28f',
      },
      three: {
        sky: '#fff0dc', ground: '#201a14', rim: '#ffd9a8', rim2: '#dcc08f',
        decor: ['#dcc08f', '#f3e6cf', '#c9a27a', '#fffaf0'],
        sparkles: ['#fff0cf', '#ffe2b0', '#ffffff'],
        petals: ['#f3e6cf', '#dcc08f', '#fffaf0', '#e8d2b0'],
        confetti: ['#dcc08f', '#faf5ec', '#c9a27a', '#ecd6ac', '#7a5a3a'],
        tiers: ['#faf3e6', '#f1e4cf', '#faf3e6'],
        roses: ['#f3e6cf', '#e3c7a0', '#fffaf0'],
        candles: ['#faf5ec', '#ecd6ac'],
        metal: '#d9bd86', pearl: '#fffaf0', leaf: '#7d8a62',
        liner: '#7a5a3a', wax: '#9c7a4f', waxLight: '#c9a27a',
      },
    },

    noir: {
      label: 'Black & Gold',
      note: 'Glamorous milestone party',
      decor: 'stars',
      cover: 2,
      css: {
        night: '#0c0a08', 'night-2': '#16120e', wine: '#6b4f22', 'wine-deep': '#15110c', rose: '#b8924a', blush: '#e6d3a8',
        gold: '#d4af62', 'gold-light': '#e9cd8f', 'gold-deep': '#a8843f', cream: '#f6f0e4', ink: '#2a241c', muted: '#a89c86',
      },
      three: {
        sky: '#fff1d6', ground: '#1a140c', rim: '#ffcf7a', rim2: '#d4af62',
        decor: ['#d4af62', '#f3e6c4', '#2a2420', '#b8924a'],
        sparkles: ['#ffe2a8', '#fff4d6', '#ffd27a'],
        petals: ['#d4af62', '#f3e6c4', '#8a6a2e', '#e9cd8f'],
        confetti: ['#d4af62', '#f6f0e4', '#1d1915', '#b8924a', '#e9cd8f'],
        tiers: ['#1f1b17', '#2a241e', '#1f1b17'],
        roses: ['#f3e6c4', '#d4af62', '#3a322a'],
        candles: ['#f6f0e4', '#d4af62'],
        metal: '#d4af62', pearl: '#e9cd8f', leaf: '#4a5a40',
        liner: '#1d1915', wax: '#a8843f', waxLight: '#d4af62',
      },
    },

    celestial: {
      label: 'Midnight Sky',
      note: 'Stars, moonlight and lilac',
      decor: 'stars',
      cover: 5,
      css: {
        night: '#0d0f26', 'night-2': '#151838', wine: '#3b2d7a', 'wine-deep': '#12143a', rose: '#8f6fd6', blush: '#c9b8f0',
        gold: '#e2c27a', 'gold-light': '#f0d89c', 'gold-deep': '#b8995a', cream: '#f7f4ee', ink: '#22203d', muted: '#9a98bd',
      },
      three: {
        sky: '#e6e0ff', ground: '#151838', rim: '#8f7bff', rim2: '#e2c27a',
        decor: ['#e2c27a', '#c9b8f0', '#8f6fd6', '#f5f2fb'],
        sparkles: ['#fff4d0', '#d6ccff', '#ffffff'],
        petals: ['#c9b8f0', '#8f6fd6', '#e2c27a', '#f5f2fb'],
        confetti: ['#e2c27a', '#c9b8f0', '#8f6fd6', '#f5f2fb', '#3b2d7a'],
        tiers: ['#2a2c6b', '#4b3a8c', '#2a2c6b'],
        roses: ['#e2c27a', '#c9b8f0', '#f5f2fb'],
        candles: ['#f5f2fb', '#e2c27a'],
        metal: '#e2c27a', pearl: '#f0d89c', leaf: '#3d4a6b',
        liner: '#2a2c6b', wax: '#3b2d7a', waxLight: '#5a47a8',
      },
    },

    garden: {
      label: 'Secret Garden',
      note: 'Sage, blush and blossoms',
      decor: 'mixed',
      cover: 1,
      css: {
        night: '#0e1712', 'night-2': '#15201a', wine: '#3f5e45', 'wine-deep': '#102018', rose: '#d98a9a', blush: '#f0c4cc',
        gold: '#d9bf86', 'gold-light': '#ead59f', 'gold-deep': '#ad9358', cream: '#f7f2e8', ink: '#2a3328', muted: '#9fb0a2',
      },
      three: {
        sky: '#fff3e6', ground: '#15201a', rim: '#ffb3c1', rim2: '#d9bf86',
        decor: ['#d98a9a', '#f0c4cc', '#8fb894', '#d9bf86'],
        sparkles: ['#fff1c9', '#ffd1dc', '#e6ffe8'],
        petals: ['#f0c4cc', '#d98a9a', '#ffffff', '#e9b3c0', '#c8e0c4'],
        confetti: ['#d9bf86', '#f0c4cc', '#f7f2e8', '#8fb894', '#d98a9a'],
        tiers: ['#f7f2e8', '#f0d3d6', '#e4eddc'],
        roses: ['#d98a9a', '#f7f2e8', '#f0c4cc'],
        candles: ['#f7f2e8', '#f0c4cc'],
        metal: '#d9bf86', pearl: '#fbf6ec', leaf: '#557a52',
        liner: '#3f5e45', wax: '#b8606f', waxLight: '#d98a9a',
      },
    },

    pastel: {
      label: 'Pastel Party',
      note: 'Playful colors for all ages',
      decor: 'mixed',
      cover: 3,
      css: {
        night: '#1c1730', 'night-2': '#241e3c', wine: '#7a4f9e', 'wine-deep': '#201a36', rose: '#f08fb0', blush: '#bfe3f5',
        gold: '#f6cf6a', 'gold-light': '#fadf95', 'gold-deep': '#d4a93f', cream: '#fff8f0', ink: '#3a2f4f', muted: '#b4a9cc',
      },
      three: {
        sky: '#fff0f8', ground: '#241e3c', rim: '#9fd8ff', rim2: '#ff9cc2',
        decor: ['#f08fb0', '#9fd8ff', '#f6cf6a', '#b9a2f0', '#9fe3c4'],
        sparkles: ['#fff2b3', '#ffd1e6', '#cfeeff'],
        petals: ['#f08fb0', '#9fd8ff', '#f6cf6a', '#b9a2f0', '#9fe3c4'],
        confetti: ['#f08fb0', '#9fd8ff', '#f6cf6a', '#b9a2f0', '#9fe3c4'],
        tiers: ['#ffd6e5', '#cfeeff', '#fff3c4'],
        roses: ['#f08fb0', '#b9a2f0', '#fff8f0'],
        candles: ['#9fd8ff', '#f08fb0', '#f6cf6a', '#b9a2f0'],
        metal: '#f0c75e', pearl: '#ffffff', leaf: '#6fb59a',
        liner: '#7a4f9e', wax: '#e0679a', waxLight: '#f08fb0',
      },
    },

    ocean: {
      label: 'Ocean Breeze',
      note: 'Calm teal and sand',
      decor: 'stars',
      cover: 6,
      css: {
        night: '#08161c', 'night-2': '#0e2028', wine: '#1f5a6b', 'wine-deep': '#0a1c24', rose: '#4fb3bf', blush: '#a9dde3',
        gold: '#e6c98f', 'gold-light': '#f1dcac', 'gold-deep': '#bba06a', cream: '#f5f3ee', ink: '#1d2f36', muted: '#8fa9b0',
      },
      three: {
        sky: '#e8fbff', ground: '#0e2028', rim: '#6fe0f0', rim2: '#e6c98f',
        decor: ['#4fb3bf', '#a9dde3', '#e6c98f', '#f5f3ee'],
        sparkles: ['#d9fbff', '#fff2d0', '#ffffff'],
        petals: ['#a9dde3', '#4fb3bf', '#f5f3ee', '#e6c98f'],
        confetti: ['#4fb3bf', '#e6c98f', '#f5f3ee', '#1f5a6b', '#a9dde3'],
        tiers: ['#f5f3ee', '#bfe6ea', '#f5f3ee'],
        roses: ['#4fb3bf', '#f5f3ee', '#e6c98f'],
        candles: ['#f5f3ee', '#4fb3bf'],
        metal: '#e0c48a', pearl: '#ffffff', leaf: '#3f7a6a',
        liner: '#1f5a6b', wax: '#1f5a6b', waxLight: '#3a8a99',
      },
    },
  };

  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(', ');
  }

  /** Writes a theme's colors into CSS variables (plus "-rgb" versions for transparency). */
  B.applyThemeCss = function (theme, el) {
    var style = (el || document.documentElement).style;
    Object.keys(theme.css).forEach(function (k) {
      style.setProperty('--' + k, theme.css[k]);
      style.setProperty('--' + k + '-rgb', hexToRgb(theme.css[k]));
    });
  };
})();
