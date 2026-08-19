// Design tokeny Agora — vytěženo z Claude Design mockupu (Agora Mockups.dc.html).
// Monochrom (teplá šedá) + jeden akcent. Hierarchii nese velikost a váha, ne barva.

export const colors = {
  accent: '#D6410E',
  accentPressed: '#A82F06',

  ink: '#12100F', // nadpisy, primární text
  body: '#4A4542', // delší text
  muted: '#6B655F', // sekundární
  faint: '#8B857F', // labely, meta
  ghost: '#B6AFA8', // nejslabší / disabled

  bg: '#FFFFFF', // obrazovka
  canvas: '#EDEAE5', // pozadí plátna / progress track
  photo: '#DAD5CF', // placeholder fotky
  line: '#EDEAE5', // hairline dělič
  lineStrong: '#E6E2DE', // silnější/neaktivní linka
  onAccent: '#FFFFFF',
} as const;

// Font rodiny odpovídají klíčům z @expo-google-fonts (načteno v App.tsx).
export const fonts = {
  sans: 'IBMPlexSans_400Regular',
  sansMed: 'IBMPlexSans_500Medium',
  sansSemi: 'IBMPlexSans_600SemiBold',
  sansBold: 'IBMPlexSans_700Bold',
  mono: 'IBMPlexMono_400Regular',
  monoMed: 'IBMPlexMono_500Medium',
  monoSemi: 'IBMPlexMono_600SemiBold',
} as const;

export const radius = { button: 10 } as const;

export const layout = {
  screenPadH: 28,
  buttonHeight: 58,
  secondaryHeight: 48,
} as const;
