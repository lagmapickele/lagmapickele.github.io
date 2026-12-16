import { TILE_COLORS } from '../data/defaultConfig';
import { BoardCell, LevelConfig, SpecialType, TileColor } from '../types/game';

let nextCellUid = 1;
function makeId(): string {
  return `c_${nextCellUid++}`;
}

export function randomColor(colorCount: 4 | 5): TileColor {
  const idx = Math.floor(Math.random() * colorCount);
  return TILE_COLORS[idx];
}

export function cloneBoard(board: BoardCell[][]): BoardCell[][] {
  return board.map((row) => row.map((cell) => ({ ...cell })));
}

export function getSpecialForClusterSize(size: number): SpecialType {
  if (size >= 9) return 'prism';
  if (size >= 7) return 'bomb';
  if (size >= 5) return Math.random() < 0.5 ? 'line_h' : 'line_v';
  return 'none';
}

export function getPreviewSpecialForSize(size: number): SpecialType {
  if (size >= 9) return 'prism';
  if (size >= 7) return 'bomb';
  if (size >= 5) return 'line_h';
  return 'none';
}

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export function findCluster(board: BoardCell[][], startR: number, startC: number): [number, number][] {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  const origin = board[startR]?.[startC];
  if (!origin || origin.kind !== 'tile' || origin.special !== 'none' || !origin.color) {
    return [];
  }

  const targetColor = origin.color;
  const visited = new Set<string>();
  const queue: [number, number][] = [[startR, startC]];
  const cluster: [number, number][] = [];
  visited.add(`${startR},${startC}`);

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    cluster.push([r, c]);

    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      const key = `${nr},${nc}`;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited.has(key)) {
        const neighbor = board[nr][nc];
        if (neighbor.kind === 'tile' && neighbor.special === 'none' && neighbor.color === targetColor) {
          visited.add(key);
          queue.push([nr, nc]);
        }
      }
    }
  }

  return cluster;
}

export function hasAnyValidMove(board: BoardCell[][]): boolean {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = board[r][c];
      if (cell.kind !== 'tile') continue;
      if (cell.special !== 'none') return true;
      if (r + 1 < rows) {
        const down = board[r + 1][c];
        if (down.kind === 'tile' && down.special === 'none' && down.color === cell.color) return true;
      }
      if (c + 1 < cols) {
        const right = board[r][c + 1];
        if (right.kind === 'tile' && right.special === 'none' && right.color === cell.color) return true;
      }
    }
  }
  return false;
}

export function shuffleBoard(board: BoardCell[][], colorCount: 4 | 5): BoardCell[][] {
  const next = cloneBoard(board);
  const normalCoords: [number, number][] = [];
  const colors: TileColor[] = [];

  for (let r = 0; r < next.length; r++) {
    for (let c = 0; c < next[r].length; c++) {
      const cell = next[r][c];
      if (cell.kind === 'tile' && cell.special === 'none' && cell.color) {
        normalCoords.push([r, c]);
        colors.push(cell.color);
      }
    }
  }

  for (let attempt = 0; attempt < 10; attempt++) {
    // Fisher-Yates shuffle
    for (let i = colors.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [colors[i], colors[j]] = [colors[j], colors[i]];
    }
    normalCoords.forEach(([r, c], idx) => {
      next[r][c].color = colors[idx];
      next[r][c].isNew = true;
    });
    if (hasAnyValidMove(next)) return next;
  }

  // Fallback guarantee: force an adjacent pair
  for (let r = 0; r < next.length; r++) {
    for (let c = 0; c < next[r].length - 1; c++) {
      if (
        next[r][c].kind === 'tile' &&
        next[r][c].special === 'none' &&
        next[r][c + 1].kind === 'tile' &&
        next[r][c + 1].special === 'none'
      ) {
        const chosen = randomColor(colorCount);
        next[r][c].color = chosen;
        next[r][c + 1].color = chosen;
        return next;
      }
    }
  }

  return next;
}

export function createBoardFromLevel(level: LevelConfig): BoardCell[][] {
  const size = level.gridSize;
  const board: BoardCell[][] = [];

  for (let r = 0; r < size; r++) {
    const row: BoardCell[] = [];
    for (let c = 0; c < size; c++) {
      const code = level.layout[r]?.[c] ?? '.';
      if (code === 'X') {
        row.push({
          id: makeId(),
          row: r,
          col: c,
          kind: 'void',
          special: 'none',
          crateHp: 0,
          hasSeal: false,
          sealLit: false,
        });
      } else if (code === '1' || code === '2' || code === 'C') {
        row.push({
          id: makeId(),
          row: r,
          col: c,
          kind: 'crate',
          special: 'none',
          crateHp: code === '2' ? 2 : 1,
          hasSeal: code === 'C',
          sealLit: false,
        });
      } else {
        row.push({
          id: makeId(),
          row: r,
          col: c,
          kind: 'tile',
          color: randomColor(level.colorCount),
          special: 'none',
          crateHp: 0,
          hasSeal: code === 'S',
          sealLit: false,
          isNew: true,
        });
      }
    }
    board.push(row);
  }

  if (!hasAnyValidMove(board)) {
    return shuffleBoard(board, level.colorCount);
  }
  return board;
}

/**
 * Rewards active Win Streaks with pre-forged special tiles on turn 1:
 * Streak >= 2: 1 Line Kiln
 * Streak >= 3: 1 Line Kiln + 1 Radial Bomb
 */
export function injectStreakSpecials(board: BoardCell[][], winStreak: number): BoardCell[][] {
  if (winStreak < 2) return board;
  const next = cloneBoard(board);
  const candidates: [number, number][] = [];

  for (let r = 0; r < next.length; r++) {
    for (let c = 0; c < next[r].length; c++) {
      const cell = next[r][c];
      if (cell.kind === 'tile' && cell.special === 'none') {
        candidates.push([r, c]);
      }
    }
  }

  if (candidates.length === 0) return next;
  const pickRandom = () => {
    const idx = Math.floor(Math.random() * candidates.length);
    return candidates.splice(idx, 1)[0];
  };

  const [r1, c1] = pickRandom();
  next[r1][c1].special = Math.random() < 0.5 ? 'line_h' : 'line_v';
  next[r1][c1].justForged = true;

  if (winStreak >= 3 && candidates.length > 0) {
    const [r2, c2] = pickRandom();
    next[r2][c2].special = 'bomb';
    next[r2][c2].justForged = true;
  }

  return next;
}

export interface MoveResult {
  valid: boolean;
  board: BoardCell[][];
  clearedCoords: [number, number][];
  clearedColors: Record<TileColor, number>;
  cratesBroken: number;
  cratesDamaged: number;
  sealsLit: number;
  points: number;
  forgedSpecial: SpecialType;
  chainsTriggered: number;
  autoShuffled: boolean;
}

function applyGravityAndRefill(board: BoardCell[][], colorCount: 4 | 5): BoardCell[][] {
  const size = board.length;
  const next = cloneBoard(board);

  // Clear transient animation flags
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      next[r][c].isNew = false;
      next[r][c].justForged = false;
    }
  }

  // Track which cells are empty slots ready to receive falling tiles
  // A cell is considered "empty" if kind === 'tile' && !color && special === 'none'
  // Because crates & voids are fixed structural obstacles, we pull tiles downward through columns
  // and spawn fresh ceramic tiles from the top into any remaining empty tile slots.
  for (let c = 0; c < size; c++) {
    // Iterative drop within column segments separated by voids/crates
    let moved = true;
    while (moved) {
      moved = false;
      for (let r = size - 1; r > 0; r--) {
        const curr = next[r][c];
        if (curr.kind === 'tile' && !curr.color && curr.special === 'none') {
          // Find nearest movable tile directly above (skipping void, stopping at crate? Actually allowing tiles to stream around obstacles keeps board vibrant & zero deadlocks!)
          for (let above = r - 1; above >= 0; above--) {
            const src = next[above][c];
            if (src.kind === 'tile' && (src.color || src.special !== 'none')) {
              curr.color = src.color;
              curr.special = src.special;
              curr.id = src.id;
              curr.isNew = true;

              src.color = undefined;
              src.special = 'none';
              moved = true;
              break;
            }
          }
        }
      }
    }

    // Refill any remaining empty slots in column
    for (let r = 0; r < size; r++) {
      const cell = next[r][c];
      if (cell.kind === 'tile' && !cell.color && cell.special === 'none') {
        cell.color = randomColor(colorCount);
        cell.special = 'none';
        cell.id = makeId();
        cell.isNew = true;
      }
    }
  }

  return next;
}

export function executeMove(
  board: BoardCell[][],
  r: number,
  c: number,
  colorCount: 4 | 5
): MoveResult {
  const emptyResult: MoveResult = {
    valid: false,
    board,
    clearedCoords: [],
    clearedColors: { cobalt: 0, amber: 0, jade: 0, cinnabar: 0, plum: 0 },
    cratesBroken: 0,
    cratesDamaged: 0,
    sealsLit: 0,
    points: 0,
    forgedSpecial: 'none',
    chainsTriggered: 0,
    autoShuffled: false,
  };

  const size = board.length;
  const origin = board[r]?.[c];
  if (!origin || origin.kind !== 'tile') return emptyResult;

  const working = cloneBoard(board);
  const clearedSet = new Set<string>();
  const damagedCrates = new Set<string>();
  const clearedColors: Record<TileColor, number> = {
    cobalt: 0,
    amber: 0,
    jade: 0,
    cinnabar: 0,
    plum: 0,
  };
  let cratesBroken = 0;
  let cratesDamaged = 0;
  let sealsLit = 0;
  let forgedSpecial: SpecialType = 'none';
  let chainsTriggered = 0;

  const damageCrateAt = (cr: number, cc: number) => {
    const key = `${cr},${cc}`;
    if (damagedCrates.has(key)) return;
    const target = working[cr]?.[cc];
    if (!target || target.kind !== 'crate') return;
    damagedCrates.add(key);
    target.crateHp -= 1;
    cratesDamaged += 1;
    if (target.crateHp <= 0) {
      cratesBroken += 1;
      target.kind = 'tile';
      target.color = undefined;
      target.special = 'none';
      if (target.hasSeal && !target.sealLit) {
        target.sealLit = true;
        sealsLit += 1;
      }
    }
  };

  // Case 1: Tapped a Special Tile -> Chain Detonation!
  if (origin.special !== 'none') {
    const specialQueue: [number, number][] = [[r, c]];
    const triggeredSpecials = new Set<string>([`${r},${c}`]);

    while (specialQueue.length > 0) {
      const [sr, sc] = specialQueue.shift()!;
      const spCell = working[sr][sc];
      const spType = spCell.special;
      chainsTriggered += 1;

      const blastCoords: [number, number][] = [[sr, sc]];

      if (spType === 'line_h') {
        for (let col = 0; col < size; col++) blastCoords.push([sr, col]);
      } else if (spType === 'line_v') {
        for (let row = 0; row < size; row++) blastCoords.push([row, sc]);
      } else if (spType === 'bomb') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = sr + dr;
            const nc = sc + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
              blastCoords.push([nr, nc]);
            }
          }
        }
      } else if (spType === 'prism') {
        // Pick the most abundant color on the board (or its own accent color)
        const counts: Record<TileColor, number> = {
          cobalt: 0,
          amber: 0,
          jade: 0,
          cinnabar: 0,
          plum: 0,
        };
        for (let rr = 0; rr < size; rr++) {
          for (let cc = 0; cc < size; cc++) {
            const cell = working[rr][cc];
            if (cell.kind === 'tile' && cell.color) {
              counts[cell.color] += 1;
            }
          }
        }
        let bestColor: TileColor = TILE_COLORS[0];
        let bestCount = -1;
        for (const colKey of TILE_COLORS) {
          if (counts[colKey] > bestCount) {
            bestCount = counts[colKey];
            bestColor = colKey;
          }
        }
        for (let rr = 0; rr < size; rr++) {
          for (let cc = 0; cc < size; cc++) {
            const cell = working[rr][cc];
            if (cell.kind === 'tile' && cell.color === bestColor) {
              blastCoords.push([rr, cc]);
            }
          }
        }
      }

      for (const [br, bc] of blastCoords) {
        const bCell = working[br]?.[bc];
        if (!bCell || bCell.kind === 'void') continue;
        const bKey = `${br},${bc}`;
        if (bCell.kind === 'crate') {
          damageCrateAt(br, bc);
          continue;
        }
        if (bCell.special !== 'none' && !triggeredSpecials.has(bKey)) {
          triggeredSpecials.add(bKey);
          specialQueue.push([br, bc]);
        }
        clearedSet.add(bKey);
      }
    }

    // Also damage crates adjacent to prism/blast cells? Blast already damages crates in radius;
    // for Prism, let's also crack crates adjacent to cleared color tiles!
    if (origin.special === 'prism') {
      Array.from(clearedSet).forEach((key) => {
        const [cr, cc] = key.split(',').map(Number);
        for (const [dr, dc] of DIRS) {
          damageCrateAt(cr + dr, cc + dc);
        }
      });
    }
  } else {
    // Case 2: Standard Cluster Pop
    const cluster = findCluster(working, r, c);
    if (cluster.length < 2) return emptyResult;

    forgedSpecial = getSpecialForClusterSize(cluster.length);

    for (const [cr, cc] of cluster) {
      clearedSet.add(`${cr},${cc}`);
      // Adjacent crates take 1 damage
      for (const [dr, dc] of DIRS) {
        damageCrateAt(cr + dr, cc + dc);
      }
    }
  }

  // Apply clears & count colors/seals
  const clearedCoords: [number, number][] = [];
  clearedSet.forEach((key) => {
    const [cr, cc] = key.split(',').map(Number);
    clearedCoords.push([cr, cc]);
    const cell = working[cr][cc];
    if (cell.kind === 'tile') {
      if (cell.color) {
        clearedColors[cell.color] += 1;
      }
      if (cell.hasSeal && !cell.sealLit) {
        cell.sealLit = true;
        sealsLit += 1;
      }
      cell.color = undefined;
      cell.special = 'none';
    }
  });

  // Place forged special at tapped coordinate
  if (forgedSpecial !== 'none') {
    const target = working[r][c];
    target.kind = 'tile';
    target.special = forgedSpecial;
    target.color = forgedSpecial === 'prism' ? undefined : origin.color;
    target.justForged = true;
  }

  // Score formula (balanced for 1/2/3 star thresholds)
  const tileCount = clearedCoords.length;
  const clusterBonus = tileCount >= 5 ? tileCount * tileCount * 12 : tileCount * 45;
  const chainMultiplier = chainsTriggered > 1 ? 1 + (chainsTriggered - 1) * 0.45 : 1;
  const points = Math.round(
    (clusterBonus + cratesDamaged * 90 + cratesBroken * 140 + sealsLit * 160 + (forgedSpecial !== 'none' ? 180 : 0)) *
      chainMultiplier
  );

  // Gravity & refill
  let nextBoard = applyGravityAndRefill(working, colorCount);

  // Restore forged flag on the forged cell after gravity
  if (forgedSpecial !== 'none') {
    for (let rr = 0; rr < size; rr++) {
      for (let cc = 0; cc < size; cc++) {
        if (nextBoard[rr][cc].id === working[r][c].id && nextBoard[rr][cc].special === forgedSpecial) {
          nextBoard[rr][cc].justForged = true;
        }
      }
    }
  }

  let autoShuffled = false;
  if (!hasAnyValidMove(nextBoard)) {
    nextBoard = shuffleBoard(nextBoard, colorCount);
    autoShuffled = true;
  }

  return {
    valid: true,
    board: nextBoard,
    clearedCoords,
    clearedColors,
    cratesBroken,
    cratesDamaged,
    sealsLit,
    points,
    forgedSpecial,
    chainsTriggered,
    autoShuffled,
  };
}

export function applyHammerBooster(
  board: BoardCell[][],
  r: number,
  c: number,
  colorCount: 4 | 5
): MoveResult {
  const emptyResult: MoveResult = {
    valid: false,
    board,
    clearedCoords: [],
    clearedColors: { cobalt: 0, amber: 0, jade: 0, cinnabar: 0, plum: 0 },
    cratesBroken: 0,
    cratesDamaged: 0,
    sealsLit: 0,
    points: 0,
    forgedSpecial: 'none',
    chainsTriggered: 0,
    autoShuffled: false,
  };

  const cell = board[r]?.[c];
  if (!cell || cell.kind === 'void') return emptyResult;

  // If hammering a special tile, trigger it for free!
  if (cell.kind === 'tile' && cell.special !== 'none') {
    return executeMove(board, r, c, colorCount);
  }

  const working = cloneBoard(board);
  const target = working[r][c];
  const clearedColors: Record<TileColor, number> = {
    cobalt: 0,
    amber: 0,
    jade: 0,
    cinnabar: 0,
    plum: 0,
  };
  let cratesBroken = 0;
  let cratesDamaged = 0;
  let sealsLit = 0;

  if (target.kind === 'crate') {
    target.crateHp -= 1;
    cratesDamaged = 1;
    if (target.crateHp <= 0) {
      cratesBroken = 1;
      target.kind = 'tile';
      target.color = undefined;
      target.special = 'none';
      if (target.hasSeal && !target.sealLit) {
        target.sealLit = true;
        sealsLit = 1;
      }
    }
  } else if (target.kind === 'tile') {
    if (target.color) clearedColors[target.color] = 1;
    if (target.hasSeal && !target.sealLit) {
      target.sealLit = true;
      sealsLit = 1;
    }
    target.color = undefined;
    target.special = 'none';
  }

  let nextBoard = applyGravityAndRefill(working, colorCount);
  let autoShuffled = false;
  if (!hasAnyValidMove(nextBoard)) {
    nextBoard = shuffleBoard(nextBoard, colorCount);
    autoShuffled = true;
  }

  return {
    valid: true,
    board: nextBoard,
    clearedCoords: [[r, c]],
    clearedColors,
    cratesBroken,
    cratesDamaged,
    sealsLit,
    points: 120,
    forgedSpecial: 'none',
    chainsTriggered: 0,
    autoShuffled,
  };
}

export function findBestHint(board: BoardCell[][]): [number, number][] {
  const size = board.length;
  const visited = new Set<string>();
  let bestScore = -1;
  let bestCells: [number, number][] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = board[r][c];
      if (cell.kind !== 'tile') continue;
      if (cell.special !== 'none') {
        const spScore = cell.special === 'prism' ? 200 : cell.special === 'bomb' ? 140 : 110;
        if (spScore > bestScore) {
          bestScore = spScore;
          bestCells = [[r, c]];
        }
        continue;
      }
      const key = `${r},${c}`;
      if (visited.has(key)) continue;
      const cluster = findCluster(board, r, c);
      cluster.forEach(([cr, cc]) => visited.add(`${cr},${cc}`));
      if (cluster.length < 2) continue;

      let score = cluster.length * 10;
      if (cluster.length >= 5) score += 35;
      if (cluster.length >= 7) score += 40;
      for (const [cr, cc] of cluster) {
        if (board[cr][cc].hasSeal && !board[cr][cc].sealLit) score += 28;
        for (const [dr, dc] of DIRS) {
          if (board[cr + dr]?.[cc + dc]?.kind === 'crate') score += 22;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestCells = cluster;
      }
    }
  }

  return bestCells;
}
