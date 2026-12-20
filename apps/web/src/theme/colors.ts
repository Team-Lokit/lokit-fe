export const colors = {
  primary: {
    /** Primary color – lightest */
    100: '#D5FFFD',

    /** Primary color – default */
    400: '#6EEAE4',

    /** Primary color – hover */
    500: '#38CFC8',

    /** Primary color – active */
    600: '#2BB3AD',

    /** Primary color – dimmed */
    700: '#1F7E7A',
  },

  gradient: {
    mint: 'linear-gradient(180deg, #D5FFFD 0%, #6EEAE4 100%)',
    mintHover: 'linear-gradient(180deg, #AACBCA 0%, #59BBB6 100%)',
    mint2: 'linear-gradient(270deg, #6EEAE4 0%, #D5FFFD 100%)',

    black1: 'linear-gradient(180deg, rgba(0, 0, 0, 0.20) 30%, rgba(0, 0, 0, 0.00) 100%)',
    black2: 'linear-gradient(180deg, rgba(0, 0, 0, 0.00) 0%, rgba(0, 0, 0, 0.20) 70%)',
    /** 헤더 배경: 위는 불투명 검정, 아래로 갈수록 투명 */
    header: 'linear-gradient(180deg, #000000 0%, rgba(0, 0, 0, 0.00) 100%)',
  },

  grayScale: {
    /** White */
    0: '#FFFFFF',

    /** Gray – light */
    100: '#E8E8E8',

    /** Gray – text primary */
    200: '#D3D3D3',

    /** Gray – text secondary */
    300: '#B2B2B4',

    /** Gray – icon */
    400: '#8D8C8F',

    /** Gray – mid */
    500: '#78787D',

    /** Gray – dark */
    600: '#525156',

    /** Gray – darker */
    700: '#403F44',

    /** Gray – background hover */
    800: '#36353A',

    /** Gray – background secondary */
    900: '#302F32',

    /** Gray – background base */
    1000: '#0F1014',
  },

  text: {
    primary: '#D3D3D3',
    secondary: '#B2B2B4',
  },

  blueWhiteOpacity: {
    bg5: 'rgba(226,230,255,0.05)',
    bg8: 'rgba(226,230,255,0.08)',
    bg20: 'rgba(226,230,255,0.2)',
    border10: 'rgba(226,230,255,0.10)',
  },

  blackOpacity: {
    20: 'rgba(0,0,0,0.2)',
    50: 'rgba(0,0,0,0.5)',
    80: 'rgba(0,0,0,0.8)',
    100: '#000000',
  },

  status: {
    red: {
      50: '#FFF3F4',
      100: '#FFCACC',
      200: '#FF4D5F',
      300: '#E33E4E',
    },
    blue: {
      50: '#F1F7FF',
      100: '#E0EDFF',
      200: '#A6C9FF',
      300: '#1C77FF',
    },
  },
} as const;
