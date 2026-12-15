import type { EnemySpriteId } from './gameData';

export interface PixelSprite {
  grid: string[];
  palette: Record<string, string>;
}

/**
 * Hero 16x16 pixel knight whose sword and armor colors dynamically reflect equipped gear.
 */
export function getHeroSprite(
  bladeColor: string,
  hiltColor: string,
  armorColor: string,
  trimColor: string
): PixelSprite {
  return {
    grid: [
      '......KKKK......',
      '.....KTTTTK.....',
      '....KAAAAAAT....',
      '....KAKKKKAK....',
      '....KSWKWSK.....',
      '....KSSSSSK...KB',
      '.....KKKKK...KBB',
      '...KKAAAAAK.KBB.',
      '..KTTAAAAATKHB..',
      '..KTAAAAAAKKH...',
      '..KTTAAAAAK.....',
      '...KKTTTTKK.....',
      '....KAAKAAK.....',
      '....KAAKAAK.....',
      '...KTTKKTTK.....',
      '...KKKK.KKKK....',
    ],
    palette: {
      K: '#120e1a',
      A: armorColor,
      T: trimColor,
      S: '#f1c6a0',
      W: '#ffffff',
      B: bladeColor,
      H: hiltColor,
    },
  };
}

export const CHEST_SPRITE: PixelSprite = {
  grid: [
    '...KKKKKKKKKK...',
    '..KGGGGGGGGGGK..',
    '.KGGYYYYYYYYGGK.',
    '.KGYGGGGGGGGYGK.',
    '.KKKKKKKKKKKKKK.',
    '.KBBGYYYYYYGBBK.',
    '.KBBGYKKKKYGBBK.',
    '.KBBGYYKKYYGBBK.',
    '.KBBBBGGGGGBBBK.',
    '.KBBBBBBBBBBBBK.',
    '..KKKKKKKKKKKK..',
  ],
  palette: {
    K: '#120e1a',
    G: '#d99b26',
    Y: '#fde047',
    B: '#7c4a21',
  },
};

export const ENEMY_SPRITES: Record<EnemySpriteId, PixelSprite> = {
  slime: {
    grid: [
      '................',
      '................',
      '.....KKKKKK.....',
      '...KKGGGGGGKK...',
      '..KGGLLLLGGGGK..',
      '.KGLLWWWWLGGGGK.',
      '.KGGLLLLGGGGGGK.',
      'KGGGGKGGGGKGGGGK',
      'KGGGKWKGGKWKGGGK',
      'KGGGGKGGGGKGGGGK',
      'KGGGGGGGGGGGGGGK',
      'KDDGGGGGGGGGGDDK',
      '.KDDDDDDDDDDDDK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
    ],
    palette: {
      K: '#112217',
      G: '#34d399',
      L: '#a7f3d0',
      D: '#059669',
      W: '#ffffff',
    },
  },
  goblin: {
    grid: [
      '....KK....KK....',
      '...KGGKKKKGGK...',
      '..KGGGRRRRGGGK..',
      '...KGGGGGGGGK...',
      '...KGYKGGKYGK...',
      '...KGGGGGGGGK...',
      '....KKWKKWKK....',
      '..KKBBBBBBBBKK..',
      '.KBBGTTTTTTGBBK.',
      'KDDKGTTTTTTGKBB.',
      'KDD.KBBBBBBK....',
      '....KBBKKBBK....',
      '...KGGK..KGGK...',
      '...KBBK..KBBK...',
      '..KKKK....KKKK..',
      '................',
    ],
    palette: {
      K: '#14111c',
      G: '#65a30d',
      R: '#dc2626',
      Y: '#facc15',
      W: '#fef9c3',
      B: '#78350f',
      T: '#a16207',
      D: '#cbd5e1',
    },
  },
  skeleton: {
    grid: [
      '.....KKKKKK.....',
      '....KWWWWWWK....',
      '...KWWWWWWWWK...',
      '...KWKKWWKKWK...',
      '...KWKKWWKKWK...',
      '....KWWKKWWK....',
      '....KWKWKWKK....',
      '..KK.KKKKKK.KK..',
      '.KSSKWWWWWWKSSK.',
      'KSSSKWKKWKKWKSK.',
      'KSSSKWWWWWWK....',
      '.KKK.KWKKWK.....',
      '.....KWKKWK.....',
      '....KWWKKWWK....',
      '....KKKK.KKKK...',
      '................',
    ],
    palette: {
      K: '#12101a',
      W: '#e2e8f0',
      S: '#94a3b8',
    },
  },
  mage: {
    grid: [
      '.......KK.......',
      '......KPPK......',
      '.....KPPPPK.....',
      '....KPPYYPPK....',
      '..KKPPPPPPPPKK..',
      '.KKKKKKKKKKKKKK.',
      '....KKKKKKKK....',
      '....KCKKKKCK....',
      '....KKKKKKKK....',
      '...KPPPPPPPPK...',
      '..KPPYPPPPYPPK..',
      '..KPPYPPPPYPPK..',
      '.KPPPYPPPPYPPPK.',
      '.KPPPPPPPPPPPPK.',
      '..KKKKKKKKKKKK..',
      '................',
    ],
    palette: {
      K: '#0f0c18',
      P: '#6d28d9',
      Y: '#fbbf24',
      C: '#38bdf8',
    },
  },
  golem: {
    grid: [
      '....KKKKKKKK....',
      '...KSSSSSSSSK...',
      '..KSSSOOOOSSSK..',
      '..KSSOKKKKOSSK..',
      '.KSSSOYKKYOSSSK.',
      '.KSSSSSSSSSSSSK.',
      'KKSSSOOOOOOSSSKK',
      'KSSSKSSSSSSKSSSK',
      'KSSSKSSOOSSKSSSK',
      'KSSSKSSSSSSKSSSK',
      'KKKKKSSKKSSKKKKK',
      '....KSSKKSSK....',
      '...KSSSKKSSSK...',
      '...KDDDK.KDDDK..',
      '...KKKK...KKKK..',
      '................',
    ],
    palette: {
      K: '#161114',
      S: '#57534e',
      D: '#292524',
      O: '#ea580c',
      Y: '#fde047',
    },
  },
  boss_slime: {
    grid: [
      '......KY.YK.KY......',
      '......KYYYYYYK......',
      '......KYYRYYYK......',
      '.....KKKKKKKKKK.....',
      '...KKGGGGGGGGGGKK...',
      '..KGGGLLLLLLGGGGGK..',
      '.KGGLLWWWWWWLGGGGGK.',
      '.KGGGLLLLLLGGGGGGGK.',
      'KGGGGGGKGGGGKGGGGGGK',
      'KGGGGGKRYGGKRYKGGGGK',
      'KGGGGGGKGGGGKGGGGGGK',
      'KGGGGGGGGGGGGGGGGGGK',
      'KGGGGGGKKKKKKGGGGGGK',
      'KDDGGGGGGGGGGGGGGDDK',
      '.KDDDDDDDDDDDDDDDDK.',
      '..KKKKKKKKKKKKKKKK..',
    ],
    palette: {
      K: '#101e17',
      G: '#10b981',
      L: '#6ee7b7',
      D: '#047857',
      Y: '#facc15',
      R: '#ef4444',
      W: '#ffffff',
    },
  },
  boss_knight: {
    grid: [
      '....KK........KK....',
      '...KRRK.KKKK.KRRK...',
      '...KRRKKWWWWKKRRK...',
      '....KKKWWWWWWKKK....',
      '.....KWWKKKKWWK.....',
      '.....KWKRRRRKWK.....',
      '......KWWWWWWK......',
      '..KKKKKGGGGGGKKKKK..',
      '.KGGGGKGGYYGGKGGGGK.',
      'KGGDDGKGGGGGGKGDDGGK',
      'KGGDDGKGYYYYGK.KGGK.',
      '.KKKK.KGGGGGGK..KK..',
      '.....KGGKKKKGGK.....',
      '.....KGGK..KGGK.....',
      '....KDDDK..KDDDK....',
      '....KKKK....KKKK....',
    ],
    palette: {
      K: '#0e0b16',
      W: '#e2e8f0',
      G: '#475569',
      D: '#1e293b',
      R: '#ef4444',
      Y: '#f59e0b',
    },
  },
  boss_dragon: {
    grid: [
      '..KK............KK..',
      '.KYYK....KK....KYYK.',
      'KYYYYK..KYYK..KYYYYK',
      'KYYOOYKKYYYYKKYOOYYK',
      '.KYYOOYYYYYYYYOOYYK.',
      '..KYYYYKRRRRKYYYYK..',
      '...KYYKRYKKYRKYYK...',
      '..KYYYYYYYYYYYYYYK..',
      '.KYYOOYYYYYYYYOOYYK.',
      'KYYOOYKYWWWWYKYOOYYK',
      'KYYOOKKYYYYYYKKOOYYK',
      '.KKKK..KYYYYK..KKKK.',
      '......KYYOOYYK......',
      '.....KYYK..KYYK.....',
      '....KWWK....KWWK....',
      '....KKK......KKK....',
    ],
    palette: {
      K: '#1a0f0a',
      Y: '#eab308',
      O: '#d97706',
      R: '#dc2626',
      W: '#fef3c7',
    },
  },
};

/**
 * Renders a crisp pixel sprite matrix onto a Canvas2D context without smoothing.
 */
export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  sprite: PixelSprite,
  x: number,
  y: number,
  pixelSize: number,
  options?: {
    flipX?: boolean;
    hitFlash?: boolean;
    alpha?: number;
  }
): void {
  const rows = sprite.grid.length;
  const cols = sprite.grid[0]?.length ?? 0;
  const flipX = options?.flipX ?? false;
  const hitFlash = options?.hitFlash ?? false;
  const alpha = options?.alpha ?? 1;

  ctx.save();
  ctx.globalAlpha = alpha;

  const startX = Math.round(x - (cols * pixelSize) / 2);
  const startY = Math.round(y - rows * pixelSize);

  for (let r = 0; r < rows; r++) {
    const row = sprite.grid[r];
    for (let c = 0; c < cols; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') continue;
      const color = hitFlash ? '#ffffff' : sprite.palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      const drawCol = flipX ? cols - 1 - c : c;
      ctx.fillRect(
        startX + drawCol * pixelSize,
        startY + r * pixelSize,
        pixelSize,
        pixelSize
      );
    }
  }

  ctx.restore();
}
