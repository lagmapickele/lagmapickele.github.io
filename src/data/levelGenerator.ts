import {
  ChapterMeta,
  DifficultyBand,
  LayoutCellCode,
  LevelConfig,
  LevelObjective,
  TileColor,
} from '../types/game';

const COLORS: TileColor[] = ['cobalt', 'amber', 'jade', 'cinnabar', 'plum'];

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 1,
    name: 'Chương 1 · Lò Gốm Bình Minh',
    themeSubtitle: 'FTUE & Core Mechanics Mastery',
    startLevel: 1,
    endLevel: 8,
    mechanicHighlight: 'Cụm màu · Đúc Gốm Đặc Biệt · Đất Sét · Ấn Ký',
    chestCoins: 250,
    chestGems: 20,
  },
  {
    id: 2,
    name: 'Chương 2 · Phố Men Lam',
    themeSubtitle: 'Cluster Synergy & Sculpted Boards',
    startLevel: 9,
    endLevel: 18,
    mechanicHighlight: 'Bàn cờ khuyết góc · Chuỗi nổ Tia Lò + Bom',
    chestCoins: 300,
    chestGems: 25,
  },
  {
    id: 3,
    name: 'Chương 3 · Vườn Đất Nung',
    themeSubtitle: 'Reinforced 2-HP Crate Formations',
    startLevel: 19,
    endLevel: 28,
    mechanicHighlight: 'Đất Nung 2-HP viền đồng · Chiến thuật mở góc',
    chestCoins: 350,
    chestGems: 25,
  },
  {
    id: 4,
    name: 'Chương 4 · Đền Ấn Mặt Trời',
    themeSubtitle: 'Layered Sun-Seals Under Crates',
    startLevel: 29,
    endLevel: 38,
    mechanicHighlight: 'Ấn Ký ẩn dưới lớp Đất Sét · Phá lớp kép',
    chestCoins: 400,
    chestGems: 30,
  },
  {
    id: 5,
    name: 'Chương 5 · Lò Ngũ Sắc',
    themeSubtitle: '5-Color Precision & Combo Planning',
    startLevel: 39,
    endLevel: 48,
    mechanicHighlight: 'Mở rộng 5 màu gốm · Dọn màu phụ gom Nhật Thạch',
    chestCoins: 450,
    chestGems: 30,
  },
  {
    id: 6,
    name: 'Chương 6 · Hẻm Núi Basalt',
    themeSubtitle: 'Split Chambers & Narrow Bridges',
    startLevel: 49,
    endLevel: 58,
    mechanicHighlight: 'Bản đồ chia ngăn · Tia Lò xuyên khe đá',
    chestCoins: 500,
    chestGems: 35,
  },
  {
    id: 7,
    name: 'Chương 7 · Xưởng Chu Sa',
    themeSubtitle: 'High-Tempo Multi-Objective Runs',
    startLevel: 59,
    endLevel: 68,
    mechanicHighlight: '3 mục tiêu song song · Tối ưu từng lượt đi',
    chestCoins: 550,
    chestGems: 40,
  },
  {
    id: 8,
    name: 'Chương 8 · Thành Cổ Ngọc Bích',
    themeSubtitle: 'Fortress Vaults & Tight Move Budgets',
    startLevel: 69,
    endLevel: 78,
    mechanicHighlight: 'Pháo đài Đất Nung trung tâm · Kích nổ liên hoàn',
    chestCoins: 600,
    chestGems: 45,
  },
  {
    id: 9,
    name: 'Chương 9 · Tháp Hổ Phách',
    themeSubtitle: 'Expert Cascade Choreography',
    startLevel: 79,
    endLevel: 88,
    mechanicHighlight: 'Cân bằng 5 màu tốc độ cao · Tận dụng Win Streak',
    chestCoins: 700,
    chestGems: 50,
  },
  {
    id: 10,
    name: 'Chương 10 · Cổng Nhật Thực',
    themeSubtitle: 'Grandmaster Sawtooth Gauntlet',
    startLevel: 89,
    endLevel: 98,
    mechanicHighlight: 'Mê cung Ấn Ký & Đất Nung · Đòi hỏi Booster chiến lược',
    chestCoins: 800,
    chestGems: 60,
  },
  {
    id: 11,
    name: 'Chương 11 · Đỉnh Cao Nghệ Nhân',
    themeSubtitle: 'Endgame Mastery (Levels 99–108)',
    startLevel: 99,
    endLevel: 108,
    mechanicHighlight: '10 thử thách tối thượng + Trùm cuối Lò Nhật Thạch',
    chestCoins: 1200,
    chestGems: 100,
  },
];

// Deterministic PRNG (Mulberry32) so every generated level 9..108 is 100% consistent
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 12 handcrafted architectural 7x7 stencils for rich board variety
const STENCILS_7X7: string[][] = [
  // 0: Twin Pillars
  ['X.....X', '..1.1..', '.S.S.S.', '..2.2..', '.S.S.S.', '..1.1..', 'X.....X'],
  // 1: Diamond Vault
  ['...S...', '..1S1..', '.1SCS1.', 'S.2C2.S', '.1SCS1.', '..1S1..', '...S...'],
  // 2: Courtyard Ring
  ['.......', '.11S11.', '.1...1.', '.S.2.S.', '.1...1.', '.11S11.', '.......'],
  // 3: Cross Bridge
  ['XX...XX', 'X..S..X', '..1S1..', '.SS2SS.', '..1S1..', 'X..S..X', 'XX...XX'],
  // 4: Checkerboard Kiln
  ['.S...S.', '..1.1..', 'S..2..S', '.1.C.1.', 'S..2..S', '..1.1..', '.S...S.'],
  // 5: Hourglass Gate
  ['.......', '.1...1.', 'X.2S2.X', 'XX.S.XX', 'X.2S2.X', '.1...1.', '.......'],
  // 6: Sanctuary Core
  ['X.S.S.X', '.......', 'S.121.S', '..2C2..', 'S.121.S', '.......', 'X.S.S.X'],
  // 7: Twin Chambers
  ['...X...', '.S.1.S.', '.1.2.1.', '...S...', '.1.2.1.', '.S.1.S.', '...X...'],
  // 8: Diagonal Terraces
  ['1S.....', '.1S....', '..2S...', '...C...', '...S2..', '....S1.', '.....S1'],
  // 9: Crown Arch
  ['X..S..X', '.1SSS1.', '.2...2.', '...C...', '.1...1.', '..SSS..', 'X.....X'],
  // 10: Open Relief Arena
  ['X.....X', '..S.S..', '.S...S.', '...1...', '.S...S.', '..S.S..', 'X.....X'],
  // 11: Grand Boss Citadel
  ['S.121.S', '.1SSS1.', '1S.C.S1', '2SC2CS2', '1S.C.S1', '.1SSS1.', 'S.121.S'],
];

const STENCILS_6X6: string[][] = [
  ['X....X', '.1SS1.', '..22..', '..SS..', '.1..1.', 'X....X'],
  ['......', '.S11S.', '.1..1.', '.1..1.', '.S11S.', '......'],
  ['..SS..', '.1..1.', 'S.22.S', 'S.22.S', '.1..1.', '..SS..'],
  ['X....X', '..SS..', '.1CC1.', '.1SS1.', '..11..', 'X....X'],
];

const LEVEL_PREFIXES = [
  'Lò Gốm',
  'Khảm Men',
  'Trục Lửa',
  'Pháo Đài',
  'Vòm Đá',
  'Tháp Sứ',
  'Sảnh Gạch',
  'Hành Lang',
  'Đỉnh Men',
  'Cổng Trời',
];

const LEVEL_SUFFIXES = [
  'Hoàng Hôn',
  'Ngọc Lam',
  'Hổ Phách',
  'Chu Sa',
  'Tử Đằng',
  'Nhật Thực',
  'Cổ Điển',
  'Chí Tôn',
  'Liên Hoàn',
  'Bất Diệt',
];

/**
 * Generates 100 balanced, sawtooth-paced progressive levels (Levels 9 through 108)
 * across Chapters 2..11 so the app delivers 108 total levels.
 */
export function generateHundredAdditionalLevels(): LevelConfig[] {
  const generated: LevelConfig[] = [];

  for (let id = 9; id <= 108; id++) {
    const offset = id - 9; // 0..99
    const chapterId = Math.floor(offset / 10) + 2; // 2..11
    const posInChapter = (offset % 10) + 1; // 1..10
    const rng = mulberry32(id * 7919 + chapterId * 101);

    // Sawtooth difficulty rhythm inside every 10-level chapter:
    // 1: Flow, 2: Flow, 3: Challenge, 4: Hard Spike, 5: Relief,
    // 6: Flow, 7: Challenge, 8: Hard Spike, 9: Relief, 10: Chapter Boss!
    let difficulty: DifficultyBand = 'Flow';
    let expectedWinRate = 74;
    if (posInChapter === 1 || posInChapter === 2 || posInChapter === 6) {
      difficulty = 'Flow';
      expectedWinRate = Math.max(62, 78 - Math.floor(chapterId * 1.1));
    } else if (posInChapter === 3 || posInChapter === 7) {
      difficulty = 'Challenge';
      expectedWinRate = Math.max(50, 64 - Math.floor(chapterId * 1.1));
    } else if (posInChapter === 4 || posInChapter === 8) {
      difficulty = 'Hard Spike';
      expectedWinRate = Math.max(32, 44 - Math.floor(chapterId * 0.9));
    } else if (posInChapter === 5 || posInChapter === 9) {
      difficulty = 'Relief';
      expectedWinRate = 86;
    } else if (posInChapter === 10) {
      difficulty = 'Boss';
      expectedWinRate = Math.max(28, 39 - Math.floor(chapterId * 0.8));
    }

    const use7x7 = chapterId >= 3 || posInChapter >= 5;
    const gridSize: 6 | 7 = use7x7 ? 7 : 6;
    const colorCount: 4 | 5 =
      difficulty === 'Relief'
        ? 4
        : chapterId >= 5 || difficulty === 'Boss' || (chapterId >= 4 && posInChapter >= 7)
        ? 5
        : 4;

    // Select & adapt layout stencil
    let rawStencil: string[];
    if (gridSize === 6) {
      rawStencil = STENCILS_6X6[(id + posInChapter) % STENCILS_6X6.length];
    } else if (difficulty === 'Relief') {
      rawStencil = STENCILS_7X7[10];
    } else if (difficulty === 'Boss') {
      rawStencil = STENCILS_7X7[11];
    } else {
      rawStencil = STENCILS_7X7[(id * 3 + chapterId) % 10];
    }

    // Mutate stencil slightly for chapter progression (e.g. upgrade some 1-HP crates to 2-HP in later chapters)
    const layout: LayoutCellCode[][] = rawStencil.map((row) =>
      row.split('').map((ch) => {
        const code = ch as LayoutCellCode;
        if (difficulty === 'Relief' && (code === '2' || code === 'C')) return 'S';
        if (chapterId <= 2 && code === '2') return '1';
        if (chapterId >= 7 && code === '1' && rng() < 0.35) return '2';
        if (chapterId >= 4 && code === 'S' && difficulty === 'Hard Spike' && rng() < 0.25) return 'C';
        return code;
      })
    );

    // Count actual obstacles in layout so objectives are 100% achievable
    let crateCount = 0;
    let sealCount = 0;
    layout.forEach((row) =>
      row.forEach((cell) => {
        if (cell === '1' || cell === '2' || cell === 'C') crateCount += 1;
        if (cell === 'S' || cell === 'C') sealCount += 1;
      })
    );

    // Construct balanced objectives
    const objectives: LevelObjective[] = [];
    const primaryColor = COLORS[Math.floor(rng() * colorCount)];
    const secondaryColor = COLORS[(COLORS.indexOf(primaryColor) + 1 + Math.floor(rng() * (colorCount - 1))) % colorCount];

    if (crateCount > 0) {
      objectives.push({ kind: 'crate', target: crateCount });
    }
    if (sealCount > 0) {
      objectives.push({ kind: 'seal', target: sealCount });
    }

    const colorTargetBase =
      difficulty === 'Relief'
        ? 30 + chapterId * 2
        : difficulty === 'Boss'
        ? 26 + chapterId * 2
        : 20 + Math.floor(chapterId * 1.5);

    if (objectives.length < 2) {
      objectives.push({ kind: 'color', color: primaryColor, target: colorTargetBase });
    }
    if (objectives.length < 2 || (chapterId >= 7 && (difficulty === 'Boss' || difficulty === 'Hard Spike'))) {
      if (objectives.length < 3) {
        objectives.push({
          kind: 'color',
          color: objectives.some((o) => o.color === primaryColor) ? secondaryColor : primaryColor,
          target: Math.max(16, colorTargetBase - 4),
        });
      }
    }

    // Calibrated move budget based on obstacle weight + color count + pacing band
    const obstacleEffort = crateCount * 0.65 + sealCount * 0.55;
    const baseMoves = Math.round(15 + obstacleEffort * 0.55 + (colorCount === 5 ? 3 : 0));
    const movesAdjust =
      difficulty === 'Relief'
        ? 3
        : difficulty === 'Flow'
        ? 2
        : difficulty === 'Challenge'
        ? 0
        : difficulty === 'Hard Spike'
        ? -2
        : -1; // Boss
    const moves = Math.max(14, Math.min(28, baseMoves + movesAdjust));

    const targetScore = Math.round((2400 + chapterId * 260 + (difficulty === 'Boss' ? 900 : 0)) / 100) * 100;
    const starThresholds: [number, number, number] = [
      targetScore,
      Math.round((targetScore * 1.55) / 100) * 100,
      Math.round((targetScore * 2.2) / 100) * 100,
    ];

    const coinReward =
      difficulty === 'Boss'
        ? 280 + chapterId * 20
        : difficulty === 'Hard Spike'
        ? 190 + chapterId * 12
        : 110 + chapterId * 8;

    const prefix = LEVEL_PREFIXES[(id + chapterId) % LEVEL_PREFIXES.length];
    const suffix = LEVEL_SUFFIXES[(id * 2 + posInChapter) % LEVEL_SUFFIXES.length];
    const name =
      difficulty === 'Boss'
        ? `Trùm Chương ${chapterId}: ${prefix} ${suffix}`
        : `${prefix} ${suffix}`;

    const subtitle = `Ch.${chapterId} · ${difficulty} · ${gridSize}×${gridSize} (${colorCount} màu)`;

    const ftueTip =
      difficulty === 'Boss'
        ? `Màn Trùm Chương ${chapterId}! Giữ chuỗi thắng hoặc kích hoạt Búa miễn phí qua Quảng Cáo để phá lõi nhanh.`
        : difficulty === 'Hard Spike'
        ? 'Màn Thử Thách (Hard Spike): Hãy ưu tiên đúc Bom 3×3 và Nhật Thạch để dọn nhiều mục tiêu cùng lúc.'
        : difficulty === 'Relief'
        ? 'Màn Giải Nhiệt (Relief): Bàn mở 4 màu — cơ hội vàng để tích điểm 3★ và nạp Tia Lửa LiveOps!'
        : undefined;

    generated.push({
      id,
      chapterId,
      name,
      subtitle,
      difficulty,
      gridSize,
      colorCount,
      moves,
      targetScore,
      starThresholds,
      objectives,
      coinReward,
      expectedWinRate,
      ftueTip,
      layout,
    });
  }

  return generated;
}
