import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Coins,
  Flame,
  Gem,
  Hammer,
  Heart,
  Lightbulb,
  Map,
  Play,
  RotateCcw,
  ShoppingBag,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHAPTERS, LIVEOPS_MILESTONES, TILE_META } from '../data/defaultConfig';
import {
  applyHammerBooster,
  createBoardFromLevel,
  executeMove,
  findBestHint,
  findCluster,
  getPreviewSpecialForSize,
  injectStreakSpecials,
  shuffleBoard,
} from '../engine/puzzleLogic';
import {
  AdConfig,
  AppWorkspace,
  BoardCell,
  EconomyConfig,
  LevelConfig,
  PlayerProfile,
  ShopOffer,
  SpecialType,
  TelemetryEntry,
} from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import { PWAInstallButton } from './PWAInstallButton';
import { LiveOpsModal, ShopModal } from './ShopAndLiveOpsModals';
import { CrateGlyph, GlazeGlyph, SpecialGlyph, SunstoneLogoMark } from './TileGlyph';
import { ActiveAdRequest, WebBannerAdSlot, WebRectangleAdSpace } from './WebAdSystem';

const BOARD_TEXTURE_SRC = '/src/assets/images/sunstone_board_surface_1797066101254.jpg';

interface FloatingText {
  id: number;
  text: string;
  subtext?: string;
}

interface PlayableGameProps {
  levels: LevelConfig[];
  activeLevel: LevelConfig;
  economy: EconomyConfig;
  adConfig: AdConfig;
  profile: PlayerProfile;
  onSelectLevel: (levelId: number) => void;
  onNavigate: (workspace: AppWorkspace) => void;
  onToggleSound: () => void;
  onUpdateProfile: (updater: (prev: PlayerProfile) => PlayerProfile) => void;
  onBuyOffer: (offer: ShopOffer) => { ok: boolean; message: string };
  onClaimMilestone: (milestoneId: string) => void;
  onRecordTelemetry: (entry: TelemetryEntry) => void;
  onTriggerAd: (req: ActiveAdRequest) => void;
  onBannerClick: (levelId: number) => void;
}

export const PlayableGame: React.FC<PlayableGameProps> = ({
  levels,
  activeLevel,
  economy,
  adConfig,
  profile,
  onSelectLevel,
  onNavigate,
  onToggleSound,
  onUpdateProfile,
  onBuyOffer,
  onClaimMilestone,
  onRecordTelemetry,
  onTriggerAd,
  onBannerClick,
}) => {
  const [board, setBoard] = useState<BoardCell[][]>(() =>
    injectStreakSpecials(createBoardFromLevel(activeLevel), profile.winStreak)
  );
  const [movesLeft, setMovesLeft] = useState<number>(activeLevel.moves);
  const [score, setScore] = useState<number>(0);
  const [objectiveProgress, setObjectiveProgress] = useState<number[]>(() =>
    activeLevel.objectives.map(() => 0)
  );
  const [gamePhase, setGamePhase] = useState<'PLAYING' | 'VICTORY' | 'OUT_OF_MOVES'>('PLAYING');
  const [hoveredCoord, setHoveredCoord] = useState<[number, number] | null>(null);
  const [hintCoords, setHintCoords] = useState<Set<string>>(new Set());
  const [blastCoords, setBlastCoords] = useState<Set<string>>(new Set());
  const [hammerMode, setHammerMode] = useState<boolean>(false);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [showShop, setShowShop] = useState<boolean>(false);
  const [showLiveOps, setShowLiveOps] = useState<boolean>(false);
  const [boardImgFailed, setBoardImgFailed] = useState<boolean>(false);
  const [doubledRewardClaimed, setDoubledRewardClaimed] = useState<boolean>(false);
  const [lastWinReward, setLastWinReward] = useState<{ coins: number; flames: number }>({
    coins: 0,
    flames: 0,
  });

  // Per-attempt telemetry counters
  const [attemptStats, setAttemptStats] = useState({
    movesUsed: 0,
    specialsForged: 0,
    chainsTriggered: 0,
    boostersUsed: 0,
    coinsSpent: 0,
    gemsSpent: 0,
    adContinued: false,
  });

  const resetLevel = useCallback(
    (level: LevelConfig, streakCount: number, prevLosses: number) => {
      const freshBoard = injectStreakSpecials(createBoardFromLevel(level), streakCount);
      // Adaptive Pity Assist: after 2+ losses on the same level, grant +2 extra moves so players don't rage-quit!
      const pityMoves = prevLosses >= 2 ? 2 : 0;

      setBoard(freshBoard);
      setMovesLeft(level.moves + pityMoves);
      setScore(0);
      setObjectiveProgress(level.objectives.map(() => 0));
      setGamePhase('PLAYING');
      setHoveredCoord(null);
      setHintCoords(new Set());
      setBlastCoords(new Set());
      setHammerMode(false);
      setDoubledRewardClaimed(false);

      if (pityMoves > 0 && streakCount >= 2) {
        setStatusNotice(
          `Chuỗi Thắng (${streakCount}) tặng Gốm Đặc Biệt + Hỗ trợ Pity (+${pityMoves} lượt)!`
        );
      } else if (streakCount >= 3) {
        setStatusNotice(`Chuỗi Thắng ${streakCount}: Khởi đầu với 1 Tia Lò + 1 Bom 3×3 miễn phí!`);
      } else if (streakCount === 2) {
        setStatusNotice(`Chuỗi Thắng 2: Khởi đầu với 1 Tia Lò miễn phí trên bàn cờ!`);
      } else if (pityMoves > 0) {
        setStatusNotice(`Adaptive Pity Assist: Đã tặng +${pityMoves} lượt để giúp bạn vượt điểm nghẽn!`);
      } else {
        setStatusNotice(null);
      }

      setAttemptStats({
        movesUsed: 0,
        specialsForged: 0,
        chainsTriggered: 0,
        boostersUsed: 0,
        coinsSpent: 0,
        gemsSpent: 0,
        adContinued: false,
      });
    },
    []
  );

  // Reset board whenever active level changes
  useEffect(() => {
    const losses = profile.consecutiveLossesOnLevel[activeLevel.id] ?? 0;
    resetLevel(activeLevel, profile.winStreak, losses);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLevel]);

  const spawnFloat = useCallback((text: string, subtext?: string) => {
    const id = Date.now() + Math.random();
    setFloatingTexts((prev) => [...prev.slice(-3), { id, text, subtext }]);
    setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
    }, 820);
  }, []);

  // Compute hovered cluster & potential special tile preview
  const hoveredClusterInfo = useMemo(() => {
    if (!hoveredCoord || hammerMode || gamePhase !== 'PLAYING') {
      return { coords: new Set<string>(), previewSpecial: 'none' as SpecialType, size: 0 };
    }
    const [hr, hc] = hoveredCoord;
    const cell = board[hr]?.[hc];
    if (!cell || cell.kind !== 'tile') {
      return { coords: new Set<string>(), previewSpecial: 'none' as SpecialType, size: 0 };
    }
    if (cell.special !== 'none') {
      return { coords: new Set<string>([`${hr},${hc}`]), previewSpecial: cell.special, size: 1 };
    }
    const cluster = findCluster(board, hr, hc);
    if (cluster.length < 2) {
      return { coords: new Set<string>(), previewSpecial: 'none' as SpecialType, size: 0 };
    }
    return {
      coords: new Set(cluster.map(([r, c]) => `${r},${c}`)),
      previewSpecial: getPreviewSpecialForSize(cluster.length),
      size: cluster.length,
    };
  }, [hoveredCoord, board, hammerMode, gamePhase]);

  const computeStars = useCallback(
    (finalScore: number): number => {
      const [s1, s2, s3] = activeLevel.starThresholds;
      if (finalScore >= s3) return 3;
      if (finalScore >= s2) return 2;
      if (finalScore >= s1) return 1;
      return 1;
    },
    [activeLevel.starThresholds]
  );

  const checkVictoryOrLoss = useCallback(
    (
      nextProgress: number[],
      nextMoves: number,
      nextScore: number,
      nextStats: typeof attemptStats
    ) => {
      const allObjectivesDone = activeLevel.objectives.every(
        (obj, idx) => nextProgress[idx] >= obj.target
      );

      if (allObjectivesDone) {
        const moveBonus = nextMoves * 180;
        const finalScore = nextScore + moveBonus;
        const stars = computeStars(finalScore);
        const streakBonusCoins = profile.winStreak >= 1 ? Math.round(activeLevel.coinReward * 0.15) : 0;
        const totalCoinsEarned = activeLevel.coinReward + stars * economy.starBonusCoins + streakBonusCoins;
        const totalFlamesEarned = 18 + stars * 6;

        setScore(finalScore);
        setLastWinReward({ coins: totalCoinsEarned, flames: totalFlamesEarned });
        setGamePhase('VICTORY');
        soundEngine.playWin();

        onUpdateProfile((prev) => {
          const existing = prev.completedLevels[activeLevel.id];
          const nextStreak = prev.winStreak + 1;
          const nextLosses = { ...prev.consecutiveLossesOnLevel };
          delete nextLosses[activeLevel.id];

          return {
            ...prev,
            coins: prev.coins + totalCoinsEarned,
            liveOpsFlames: prev.liveOpsFlames + totalFlamesEarned,
            winStreak: nextStreak,
            bestWinStreak: Math.max(prev.bestWinStreak, nextStreak),
            levelsPlayedSinceAd: prev.levelsPlayedSinceAd + 1,
            consecutiveLossesOnLevel: nextLosses,
            questProgress: {
              ...prev.questProgress,
              levels_won: prev.questProgress.levels_won + 1,
            },
            completedLevels: {
              ...prev.completedLevels,
              [activeLevel.id]: {
                stars: Math.max(existing?.stars ?? 0, stars),
                bestScore: Math.max(existing?.bestScore ?? 0, finalScore),
              },
            },
          };
        });

        onRecordTelemetry({
          id: `tel_${Date.now()}`,
          timestamp: Date.now(),
          levelId: activeLevel.id,
          levelName: activeLevel.name,
          outcome: 'win',
          movesUsed: nextStats.movesUsed,
          movesLeft: nextMoves,
          score: finalScore,
          stars,
          specialsForged: nextStats.specialsForged,
          chainsTriggered: nextStats.chainsTriggered,
          boostersUsed: nextStats.boostersUsed,
          coinsEarned: totalCoinsEarned,
          coinsSpent: nextStats.coinsSpent,
          gemsSpent: nextStats.gemsSpent,
          adTriggered: nextStats.adContinued,
        });
      } else if (nextMoves <= 0) {
        setGamePhase('OUT_OF_MOVES');
        soundEngine.playLose();
        onUpdateProfile((prev) => ({
          ...prev,
          hearts: Math.max(0, prev.hearts - 1),
        }));
      }
    },
    [
      activeLevel,
      computeStars,
      economy.starBonusCoins,
      onRecordTelemetry,
      onUpdateProfile,
      profile.winStreak,
    ]
  );

  const handleCellClick = (r: number, c: number) => {
    if (gamePhase !== 'PLAYING') return;

    setHintCoords(new Set());
    setStatusNotice(null);

    if (hammerMode) {
      const res = applyHammerBooster(board, r, c, activeLevel.colorCount);
      if (!res.valid) {
        soundEngine.playInvalid();
        return;
      }

      soundEngine.playBlast(1);
      setHammerMode(false);
      setBoard(res.board);
      const nextScore = score + res.points;
      setScore(nextScore);

      const nextProgress = activeLevel.objectives.map((obj, idx) => {
        const prevVal = objectiveProgress[idx] ?? 0;
        if (obj.kind === 'color' && obj.color) return prevVal + (res.clearedColors[obj.color] ?? 0);
        if (obj.kind === 'crate') return prevVal + res.cratesBroken;
        if (obj.kind === 'seal') return prevVal + res.sealsLit;
        return prevVal;
      });
      setObjectiveProgress(nextProgress);

      const nextStats = { ...attemptStats, boostersUsed: attemptStats.boostersUsed + 1 };
      setAttemptStats(nextStats);

      onUpdateProfile((prev) => ({
        ...prev,
        boosters: { ...prev.boosters, hammer: Math.max(0, prev.boosters.hammer - 1) },
        liveOpsFlames: prev.liveOpsFlames + economy.liveOpsFlamePerPop,
        questProgress: {
          ...prev.questProgress,
          tiles_popped: prev.questProgress.tiles_popped + res.clearedCoords.length,
        },
      }));

      spawnFloat(`+${res.points}`, 'Búa Phá Gốm');
      checkVictoryOrLoss(nextProgress, movesLeft, nextScore, nextStats);
      return;
    }

    const res = executeMove(board, r, c, activeLevel.colorCount);
    if (!res.valid) {
      soundEngine.playInvalid();
      return;
    }

    if (res.chainsTriggered > 0) {
      soundEngine.playBlast(res.chainsTriggered);
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 240);
    } else if (res.forgedSpecial !== 'none') {
      soundEngine.playForge();
    } else {
      soundEngine.playPop(res.clearedCoords.length);
    }
    if (res.cratesDamaged > 0) {
      setTimeout(() => soundEngine.playCrateCrack(), 45);
    }

    if (res.clearedCoords.length >= 5 || res.chainsTriggered > 0) {
      setBlastCoords(new Set(res.clearedCoords.map(([br, bc]) => `${br},${bc}`)));
      setTimeout(() => setBlastCoords(new Set()), 200);
    }

    const nextMoves = movesLeft - 1;
    const nextScore = score + res.points;
    const nextProgress = activeLevel.objectives.map((obj, idx) => {
      const prevVal = objectiveProgress[idx] ?? 0;
      if (obj.kind === 'color' && obj.color) return prevVal + (res.clearedColors[obj.color] ?? 0);
      if (obj.kind === 'crate') return prevVal + res.cratesBroken;
      if (obj.kind === 'seal') return prevVal + res.sealsLit;
      return prevVal;
    });

    setBoard(res.board);
    setMovesLeft(nextMoves);
    setScore(nextScore);
    setObjectiveProgress(nextProgress);

    const nextStats = {
      ...attemptStats,
      movesUsed: attemptStats.movesUsed + 1,
      specialsForged: attemptStats.specialsForged + (res.forgedSpecial !== 'none' ? 1 : 0),
      chainsTriggered: attemptStats.chainsTriggered + res.chainsTriggered,
    };
    setAttemptStats(nextStats);

    const flamesGain = Math.max(
      1,
      Math.floor((res.clearedCoords.length * economy.liveOpsFlamePerPop) / 2)
    );
    onUpdateProfile((prev) => ({
      ...prev,
      liveOpsFlames: prev.liveOpsFlames + flamesGain,
      questProgress: {
        ...prev.questProgress,
        tiles_popped: prev.questProgress.tiles_popped + res.clearedCoords.length,
        specials_forged: prev.questProgress.specials_forged + (res.forgedSpecial !== 'none' ? 1 : 0),
      },
    }));

    const specialLabel =
      res.forgedSpecial === 'prism'
        ? 'Đúc Nhật Thạch!'
        : res.forgedSpecial === 'bomb'
        ? 'Đúc Bom 3×3!'
        : res.forgedSpecial === 'line_h' || res.forgedSpecial === 'line_v'
        ? 'Đúc Tia Lò!'
        : res.chainsTriggered >= 2
        ? `Chuỗi Nổ ×${res.chainsTriggered}!`
        : undefined;

    spawnFloat(`+${res.points}`, specialLabel);

    if (res.autoShuffled) {
      setStatusNotice('Hết nước đi khả dụng — bàn cờ đã tự động xáo lại miễn phí.');
    }

    checkVictoryOrLoss(nextProgress, nextMoves, nextScore, nextStats);
  };

  // Trigger a Rewarded Web Ad to grant a free Hammer booster
  const triggerFreeHammerAd = () => {
    onTriggerAd({
      placement: 'rewarded_free_booster',
      format: 'rewarded',
      rewardTitle: 'Nhận miễn phí +1 Búa Phá Gốm',
      rewardSubtitle: 'Xem trọn vẹn quảng cáo Web để nhận ngay 1 Búa không tốn Xu.',
      levelId: activeLevel.id,
      onComplete: () => {
        onUpdateProfile((prev) => ({
          ...prev,
          boosters: { ...prev.boosters, hammer: prev.boosters.hammer + 1 },
        }));
        soundEngine.playCoin();
        setHammerMode(true);
        setStatusNotice('Đã nhận +1 Búa miễn phí từ Web Ad! Chọn ô cần đập vỡ.');
      },
    });
  };

  const handleUseHammer = () => {
    if (gamePhase !== 'PLAYING') return;
    if (hammerMode) {
      setHammerMode(false);
      return;
    }
    if (profile.boosters.hammer > 0) {
      setHammerMode(true);
      setStatusNotice('Chọn bất kỳ viên gốm hoặc Khối Đất Sét nào để đập vỡ không tốn lượt.');
    } else if (profile.coins >= economy.hammerCostCoins) {
      onUpdateProfile((prev) => ({
        ...prev,
        coins: prev.coins - economy.hammerCostCoins,
        boosters: { ...prev.boosters, hammer: prev.boosters.hammer + 1 },
      }));
      setAttemptStats((s) => ({ ...s, coinsSpent: s.coinsSpent + economy.hammerCostCoins }));
      soundEngine.playCoin();
      setHammerMode(true);
      setStatusNotice(`Đã mua 1 Búa (${economy.hammerCostCoins} Xu). Chọn ô cần phá!`);
    } else {
      triggerFreeHammerAd();
    }
  };

  const handleUseShuffle = () => {
    if (gamePhase !== 'PLAYING') return;
    if (profile.boosters.shuffle > 0) {
      onUpdateProfile((prev) => ({
        ...prev,
        boosters: { ...prev.boosters, shuffle: prev.boosters.shuffle - 1 },
      }));
      setBoard((prev) => shuffleBoard(prev, activeLevel.colorCount));
      setAttemptStats((s) => ({ ...s, boostersUsed: s.boostersUsed + 1 }));
      soundEngine.playForge();
      setStatusNotice('Đã xáo lại toàn bộ viên gốm trên bàn.');
    } else if (profile.coins >= economy.shuffleCostCoins) {
      onUpdateProfile((prev) => ({
        ...prev,
        coins: prev.coins - economy.shuffleCostCoins,
      }));
      setBoard((prev) => shuffleBoard(prev, activeLevel.colorCount));
      setAttemptStats((s) => ({
        ...s,
        boostersUsed: s.boostersUsed + 1,
        coinsSpent: s.coinsSpent + economy.shuffleCostCoins,
      }));
      soundEngine.playCoin();
      setStatusNotice(`Đã mua và xáo bàn cờ (-${economy.shuffleCostCoins} Xu).`);
    } else {
      onTriggerAd({
        placement: 'rewarded_free_booster',
        format: 'rewarded',
        rewardTitle: 'Nhận miễn phí Xáo Bàn Cờ',
        rewardSubtitle: 'Xem trọn quảng cáo Web để xáo lại bàn cờ ngay lập tức.',
        levelId: activeLevel.id,
        onComplete: () => {
          setBoard((prev) => shuffleBoard(prev, activeLevel.colorCount));
          soundEngine.playForge();
          setStatusNotice('Đã xáo bàn cờ miễn phí từ Web Ad!');
        },
      });
    }
  };

  const handleHint = useCallback(() => {
    if (gamePhase !== 'PLAYING') return;
    const best = findBestHint(board);
    if (best.length > 0) {
      setHintCoords(new Set(best.map(([r, c]) => `${r},${c}`)));
      soundEngine.playPop(3);
    }
  }, [board, gamePhase]);

  const handleContinueWithGems = () => {
    if (profile.gems < economy.extraMovesCostGems) {
      setShowShop(true);
      return;
    }
    onUpdateProfile((prev) => ({ ...prev, gems: prev.gems - economy.extraMovesCostGems }));
    setAttemptStats((s) => ({ ...s, gemsSpent: s.gemsSpent + economy.extraMovesCostGems }));
    setMovesLeft(5);
    setGamePhase('PLAYING');
    soundEngine.playCoin();
    setStatusNotice(`Đã nạp +5 lượt bằng ${economy.extraMovesCostGems} Ngọc!`);
  };

  // Real Web Rewarded Ad Trigger on Near-Miss Out-of-Moves
  const handleContinueWithWebAd = () => {
    onTriggerAd({
      placement: 'rewarded_extra_moves',
      format: 'rewarded',
      rewardTitle: 'Cứu Chuỗi Thắng +3 Lượt Miễn Phí',
      rewardSubtitle: 'Hoàn tất quảng cáo Web để nhận ngay 3 lượt đi và bảo vệ Chuỗi Thắng.',
      levelId: activeLevel.id,
      onComplete: () => {
        setMovesLeft(3);
        setGamePhase('PLAYING');
        setAttemptStats((s) => ({ ...s, adContinued: true }));
        soundEngine.playForge();
        setStatusNotice('Web Rewarded Ad hoàn tất — nhận +3 lượt miễn phí!');
      },
    });
  };

  // Real Web Rewarded Ad Trigger for Victory x2 Coins & LiveOps Flames
  const handleDoubleVictoryRewardAd = () => {
    if (doubledRewardClaimed) return;
    onTriggerAd({
      placement: 'rewarded_double_coins',
      format: 'rewarded',
      rewardTitle: `Nhân Đôi Thưởng (+${lastWinReward.coins} Xu & +${lastWinReward.flames} Tia Lửa)`,
      rewardSubtitle: 'Xem trọn quảng cáo Web để nhân đôi toàn bộ phần thưởng màn chơi này.',
      levelId: activeLevel.id,
      onComplete: () => {
        setDoubledRewardClaimed(true);
        onUpdateProfile((prev) => ({
          ...prev,
          coins: prev.coins + lastWinReward.coins,
          liveOpsFlames: prev.liveOpsFlames + lastWinReward.flames,
        }));
        soundEngine.playCoin();
      },
    });
  };

  // Interstitial Ad Cadence Trigger when advancing to next level
  const handleAdvanceToLevel = (targetLevelId: number) => {
    const shouldFireInterstitial =
      adConfig.enabled &&
      adConfig.interstitialEnabled &&
      activeLevel.id >= 2 &&
      profile.levelsPlayedSinceAd >= Math.max(1, adConfig.interstitialEveryNLevels);

    if (shouldFireInterstitial) {
      onTriggerAd({
        placement: 'interstitial_transition',
        format: 'interstitial',
        rewardTitle: `Chuyển tiếp sang Vòng ${targetLevelId}`,
        rewardSubtitle: 'Quảng cáo chuyển màn Web (Interstitial Frequency Cap) duy trì game miễn phí 100%.',
        levelId: targetLevelId,
        onComplete: () => {
          onUpdateProfile((prev) => ({ ...prev, levelsPlayedSinceAd: 0 }));
          onSelectLevel(targetLevelId);
        },
      });
    } else {
      onSelectLevel(targetLevelId);
    }
  };

  const handleAcceptLossAndRetry = () => {
    const nextLossCount = (profile.consecutiveLossesOnLevel[activeLevel.id] ?? 0) + 1;
    onUpdateProfile((prev) => ({
      ...prev,
      winStreak: 0,
      consecutiveLossesOnLevel: {
        ...prev.consecutiveLossesOnLevel,
        [activeLevel.id]: nextLossCount,
      },
    }));

    onRecordTelemetry({
      id: `tel_${Date.now()}`,
      timestamp: Date.now(),
      levelId: activeLevel.id,
      levelName: activeLevel.name,
      outcome: 'loss',
      movesUsed: attemptStats.movesUsed,
      movesLeft: 0,
      score,
      stars: 0,
      specialsForged: attemptStats.specialsForged,
      chainsTriggered: attemptStats.chainsTriggered,
      boostersUsed: attemptStats.boostersUsed,
      coinsEarned: 0,
      coinsSpent: attemptStats.coinsSpent,
      gemsSpent: attemptStats.gemsSpent,
      adTriggered: attemptStats.adContinued,
    });
    resetLevel(activeLevel, 0, nextLossCount);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showShop || showLiveOps) {
        if (e.key === 'Escape') {
          setShowShop(false);
          setShowLiveOps(false);
        }
        return;
      }
      if (e.key === 'h' || e.key === 'H') handleHint();
      if (e.key === 'r' || e.key === 'R') {
        resetLevel(
          activeLevel,
          profile.winStreak,
          profile.consecutiveLossesOnLevel[activeLevel.id] ?? 0
        );
      }
      if (e.key === 'Escape') {
        if (hammerMode) {
          setHammerMode(false);
        } else {
          onNavigate('MAP');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeLevel,
    handleHint,
    hammerMode,
    onNavigate,
    profile.consecutiveLossesOnLevel,
    profile.winStreak,
    resetLevel,
    showLiveOps,
    showShop,
  ]);

  const unclaimedMilestones = LIVEOPS_MILESTONES.filter(
    (m) => profile.liveOpsFlames >= m.flamesRequired && !profile.claimedMilestones.includes(m.id)
  ).length;

  const starMax = activeLevel.starThresholds[2];
  const scorePct = Math.min(100, Math.round((score / Math.max(1, starMax)) * 100));
  const nextLevel = levels.find((l) => !l.isCustom && l.id === activeLevel.id + 1);

  // Current Chapter slice for clean left sidebar navigation (instead of 108 cluttered rows)
  const activeChapter =
    CHAPTERS.find((c) => c.id === activeLevel.chapterId) ?? CHAPTERS[0];
  const chapterLevels = useMemo(
    () =>
      levels.filter(
        (l) => !l.isCustom && l.id >= activeChapter.startLevel && l.id <= activeChapter.endLevel
      ),
    [levels, activeChapter]
  );

  return (
    <div className="min-h-screen w-full bg-[#0D1219] text-[#F3EFE6] flex flex-col">
      {/* Compact Game Shell Top Bar */}
      <header className="w-full px-4 sm:px-6 py-3 bg-[#111721] border-b border-white/10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('MAP')}
            aria-label="Back to 108-Level World Map"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#F7F3EA] hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#A8A095]" />
            <SunstoneLogoMark className="w-7 h-7" />
            <span className="font-display tracking-wide hidden sm:inline">SUNSTONE</span>
          </button>

          <span className="text-white/15 hidden md:inline">|</span>

          <div className="hidden md:flex items-center gap-2 text-xs text-[#C8C0B4] truncate">
            <span className="font-semibold text-[#F7F3EA]">
              Lv.{activeLevel.id}/108 · {activeLevel.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeLevel.difficulty}</span>
          </div>
        </div>

        {/* Currencies + Quick Studio & App Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="hidden xl:flex items-center gap-3.5 px-3 py-1.5 bg-[#161E2A] border border-white/10 rounded-lg text-xs font-mono-num">
            <span className="inline-flex items-center gap-1 text-amber-300" title="Win Streak">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              {profile.winStreak}
            </span>
            <span className="inline-flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              {profile.coins}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Gem className="w-3.5 h-3.5 text-amber-400" />
              {profile.gems}
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              {profile.hearts}/{profile.maxHearts}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('MAP')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Map className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">108 Map</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLiveOps(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">LiveOps</span>
            {unclaimedMilestones > 0 && (
              <span className="font-mono-num text-amber-300 font-semibold">({unclaimedMilestones})</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowShop(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Shop</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('BALANCING')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E5DEC9] hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ads &amp; Sheet</span>
          </button>

          <PWAInstallButton compact />

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={profile.soundEnabled ? 'Mute audio' : 'Unmute audio'}
            className="p-2 text-[#C8C0B4] hover:text-white bg-[#18202C] border border-white/10 rounded-lg cursor-pointer"
          >
            {profile.soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Playfield — Desktop 3-column balanced shell */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_270px] gap-6 items-start">
        {/* Left Perimeter: Current Chapter Level Switcher */}
        <aside className="order-2 lg:order-1 space-y-4">
          <div className="p-4 bg-[#141B24] border border-white/10 rounded-xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <select
                aria-label="Select Chapter"
                value={activeChapter.id}
                onChange={(e) => {
                  const ch = CHAPTERS.find((c) => c.id === Number(e.target.value));
                  if (ch) onSelectLevel(ch.startLevel);
                }}
                className="w-full bg-[#0D1219] border border-white/12 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#F7F3EA]"
              >
                {CHAPTERS.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    Ch.{ch.id}: Lv.{ch.startLevel}–{ch.endLevel}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 max-h-[340px] overflow-y-auto pr-0.5">
              {chapterLevels.map((lvl) => {
                const isSelected = lvl.id === activeLevel.id;
                const rec = profile.completedLevels[lvl.id];
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onSelectLevel(lvl.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400/15 border border-amber-400/40 text-[#F7F3EA]'
                        : 'bg-[#18202C]/60 border border-transparent hover:border-white/10 text-[#C8C0B4]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        Lv.{lvl.id} · {lvl.name}
                      </p>
                      <p className="text-[11px] text-[#8E877D] truncate">{lvl.difficulty}</p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3 h-3 ${
                            (rec?.stars ?? 0) >= s ? 'text-amber-400 fill-amber-400' : 'text-white/15'
                          }`}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('MAP')}
              className="w-full py-2 text-xs font-medium text-amber-300 hover:text-amber-200 bg-[#10161E] border border-white/10 rounded-lg cursor-pointer"
            >
              Mở Bản Đồ 108 Vòng →
            </button>
          </div>

          {/* Win Streak Status Card */}
          <div className="p-4 bg-[#141B24] border border-white/10 rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#F7F3EA]">Chuỗi Thắng (Streak)</span>
              <span className="font-mono-num text-amber-300 font-bold">{profile.winStreak} 🔥</span>
            </div>
            <p className="text-[11px] text-[#A8A095] leading-relaxed">
              {profile.winStreak >= 3
                ? 'Tầng 3: +1 Tia Lò & +1 Bom đầu trận · +15% Xu thưởng.'
                : profile.winStreak === 2
                ? 'Tầng 2: +1 Tia Lò đầu trận · Thắng thêm 1 vòng mở khóa Bom!'
                : 'Thắng liên tiếp để mở Gốm Đặc Biệt miễn phí đầu mỗi vòng chơi.'}
            </p>
          </div>
        </aside>

        {/* Center Focal Anchor: Active Puzzle Board + Dock */}
        <section className="order-1 lg:order-2 flex flex-col items-center">
          {/* Top Moves & Objectives */}
          <div className="w-full max-w-[530px] mb-3 grid grid-cols-3 gap-3">
            <div className="px-4 py-3 bg-[#141B24] border border-white/10 rounded-xl flex flex-col justify-center">
              <span className="text-[11px] text-[#A8A095]">Lượt còn lại</span>
              <span
                className={`text-2xl font-bold font-mono-num leading-tight mt-0.5 ${
                  movesLeft <= 4 ? 'text-rose-400' : 'text-[#F7F3EA]'
                }`}
              >
                {movesLeft}
              </span>
            </div>

            <div className="col-span-2 px-4 py-3 bg-[#141B24] border border-white/10 rounded-xl flex items-center justify-around gap-3">
              {activeLevel.objectives.map((obj, idx) => {
                const current = Math.min(obj.target, objectiveProgress[idx] ?? 0);
                const remaining = Math.max(0, obj.target - current);
                const done = remaining === 0;
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                        obj.kind === 'color' && obj.color
                          ? `bg-gradient-to-br ${TILE_META[obj.color].bg} ${TILE_META[obj.color].border} text-white`
                          : obj.kind === 'crate'
                          ? 'bg-[#4A3A2E] border-[#D4A373]/60 p-1'
                          : 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                      }`}
                    >
                      {obj.kind === 'color' && obj.color && <GlazeGlyph color={obj.color} className="w-5 h-5" />}
                      {obj.kind === 'crate' && <CrateGlyph hp={2} />}
                      {obj.kind === 'seal' && <Sparkles className="w-4 h-4" />}
                    </div>
                    <div className="leading-tight">
                      <p className="text-[11px] text-[#A8A095]">
                        {obj.kind === 'color' && obj.color
                          ? TILE_META[obj.color].viName
                          : obj.kind === 'crate'
                          ? 'Đất Sét'
                          : 'Ấn Ký'}
                      </p>
                      <p
                        className={`text-sm font-bold font-mono-num ${
                          done ? 'text-emerald-400' : 'text-[#F7F3EA]'
                        }`}
                      >
                        {done ? 'Xong' : remaining}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contextual Tip / Streak Notice */}
          {(statusNotice || activeLevel.ftueTip) && (
            <div className="w-full max-w-[530px] mb-3 px-4 py-2 text-xs text-[#E5DEC9] bg-[#161E2A] border border-white/10 rounded-lg flex items-center justify-between gap-2">
              <span>{statusNotice ?? activeLevel.ftueTip}</span>
              {hammerMode && (
                <button
                  type="button"
                  onClick={() => setHammerMode(false)}
                  className="text-amber-300 hover:text-amber-200 font-semibold whitespace-nowrap cursor-pointer"
                >
                  Hủy Búa
                </button>
              )}
            </div>
          )}

          {/* Basalt Ceramic Board Surface */}
          <div
            className={`relative w-full max-w-[530px] aspect-square rounded-2xl p-4 sm:p-5 overflow-hidden border border-amber-400/25 shadow-2xl ${
              isShaking ? 'animate-board-shake' : ''
            }`}
          >
            {!boardImgFailed ? (
              <img
                src={BOARD_TEXTURE_SRC}
                alt="Carved dark basalt puzzle surface"
                referrerPolicy="no-referrer"
                onError={() => setBoardImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
              />
            ) : (
              <div className="absolute inset-0 bg-[#151A22]" />
            )}
            <div className="absolute inset-0 bg-[#0B0F16]/45 pointer-events-none" />

            {/* Floating Score Popups */}
            <div className="pointer-events-none absolute inset-x-0 top-6 z-30 flex flex-col items-center gap-1">
              {floatingTexts.map((ft) => (
                <div key={ft.id} className="animate-float-score text-center">
                  <span className="font-mono-num text-xl font-bold text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                    {ft.text}
                  </span>
                  {ft.subtext && (
                    <span className="block text-xs font-semibold text-[#F7F3EA] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                      {ft.subtext}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Interactive Tile Grid */}
            <div
              className="relative z-10 w-full h-full grid gap-1.5 sm:gap-2"
              style={{
                gridTemplateColumns: `repeat(${activeLevel.gridSize}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${activeLevel.gridSize}, minmax(0, 1fr))`,
              }}
              onMouseLeave={() => setHoveredCoord(null)}
            >
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const key = `${r},${c}`;
                  if (cell.kind === 'void') {
                    return <div key={cell.id} className="rounded-lg bg-black/20" aria-hidden="true" />;
                  }

                  const isHoveredCluster = hoveredClusterInfo.coords.has(key);
                  const isOriginHover = hoveredCoord?.[0] === r && hoveredCoord?.[1] === c;
                  const isHint = hintCoords.has(key);
                  const isBlast = blastCoords.has(key);

                  return (
                    <button
                      key={cell.id}
                      type="button"
                      onClick={() => handleCellClick(r, c)}
                      onMouseEnter={() => setHoveredCoord([r, c])}
                      aria-label={
                        cell.kind === 'crate'
                          ? `Clay crate HP ${cell.crateHp} row ${r + 1} col ${c + 1}`
                          : `${cell.color ?? 'prism'} tile ${cell.special !== 'none' ? cell.special : ''} row ${r + 1} col ${c + 1}`
                      }
                      className={`relative rounded-xl flex items-center justify-center transition-transform duration-150 select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                        cell.hasSeal
                          ? cell.sealLit
                            ? 'ring-2 ring-amber-400/80 bg-amber-400/20'
                            : 'ring-1 ring-amber-300/45 bg-amber-500/10'
                          : ''
                      } ${isHint ? 'animate-hint-pulse z-20' : ''} ${
                        hammerMode ? 'hover:scale-105 hover:ring-2 hover:ring-rose-400' : ''
                      }`}
                    >
                      {cell.hasSeal && !cell.sealLit && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0.5 rounded-lg border border-dashed border-amber-300/60"
                        />
                      )}

                      {cell.kind === 'crate' ? (
                        <div className="w-full h-full p-0.5">
                          <CrateGlyph hp={cell.crateHp} />
                        </div>
                      ) : cell.special === 'prism' ? (
                        <div
                          className={`w-full h-full rounded-xl bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#B45309] border border-amber-100/90 text-[#12161E] flex items-center justify-center shadow-lg ${
                            cell.justForged ? 'animate-special-forge' : cell.isNew ? 'animate-tile-drop' : ''
                          } ${isHoveredCluster ? 'scale-105 brightness-110' : ''}`}
                        >
                          <SpecialGlyph special="prism" className="w-7 h-7 sm:w-8 sm:h-8" />
                        </div>
                      ) : (
                        <div
                          className={`relative w-full h-full rounded-xl bg-gradient-to-br ${
                            cell.color ? TILE_META[cell.color].bg : 'from-slate-600 to-slate-800'
                          } border ${
                            cell.color ? TILE_META[cell.color].border : 'border-white/20'
                          } text-white flex items-center justify-center shadow-md ${
                            cell.justForged
                              ? 'animate-special-forge ring-2 ring-amber-300'
                              : cell.isNew
                              ? 'animate-tile-drop'
                              : ''
                          } ${
                            isHoveredCluster ? 'scale-[1.05] brightness-115 ring-2 ring-white/80 z-10' : ''
                          } ${isBlast ? 'brightness-150 scale-95' : ''}`}
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-1.5 top-1 h-2 rounded-full bg-white/20"
                          />

                          {cell.special !== 'none' ? (
                            <SpecialGlyph special={cell.special} className="w-6 h-6 sm:w-7 sm:h-7 drop-shadow" />
                          ) : isOriginHover && hoveredClusterInfo.previewSpecial !== 'none' ? (
                            <SpecialGlyph
                              special={hoveredClusterInfo.previewSpecial}
                              className="w-6 h-6 sm:w-7 sm:h-7 text-amber-100 drop-shadow"
                            />
                          ) : (
                            cell.color && <GlazeGlyph color={cell.color} className="w-5 h-5 sm:w-6 sm:h-6 opacity-90" />
                          )}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Bottom Booster & Utility Dock */}
          <div className="w-full max-w-[530px] mt-3.5 grid grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={handleUseHammer}
              className={`px-3 py-2.5 rounded-xl border text-xs font-medium flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                hammerMode
                  ? 'bg-amber-400 text-[#12161E] border-amber-300'
                  : 'bg-[#141B24] hover:bg-[#1C2634] border-white/10 text-[#F3EFE6]'
              }`}
            >
              <Hammer className="w-4 h-4" />
              <span className="whitespace-nowrap">
                Búa (
                {profile.boosters.hammer > 0
                  ? profile.boosters.hammer
                  : profile.coins >= economy.hammerCostCoins
                  ? `${economy.hammerCostCoins} Xu`
                  : 'Ad Free'}
                )
              </span>
            </button>

            <button
              type="button"
              onClick={handleUseShuffle}
              className="px-3 py-2.5 rounded-xl bg-[#141B24] hover:bg-[#1C2634] border border-white/10 text-xs font-medium text-[#F3EFE6] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Shuffle className="w-4 h-4 text-amber-400" />
              <span className="whitespace-nowrap">
                Xáo (
                {profile.boosters.shuffle > 0
                  ? profile.boosters.shuffle
                  : profile.coins >= economy.shuffleCostCoins
                  ? `${economy.shuffleCostCoins} Xu`
                  : 'Ad Free'}
                )
              </span>
            </button>

            <button
              type="button"
              onClick={handleHint}
              className="px-3 py-2.5 rounded-xl bg-[#141B24] hover:bg-[#1C2634] border border-white/10 text-xs font-medium text-[#F3EFE6] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-amber-400" />
              <span className="whitespace-nowrap">Gợi ý (H)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                resetLevel(
                  activeLevel,
                  profile.winStreak,
                  profile.consecutiveLossesOnLevel[activeLevel.id] ?? 0
                )
              }
              className="px-3 py-2.5 rounded-xl bg-[#141B24] hover:bg-[#1C2634] border border-white/10 text-xs font-medium text-[#F3EFE6] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#C8C0B4]" />
              <span className="whitespace-nowrap">Chơi lại (R)</span>
            </button>
          </div>
        </section>

        {/* Right Perimeter: Score Meter, LiveOps, Free Ad Booster Trigger */}
        <aside className="order-3 space-y-4">
          <div className="p-4 bg-[#141B24] border border-white/10 rounded-xl space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-[#A8A095]">Điểm hiện tại</span>
              <span className="text-xl font-bold font-mono-num text-[#F7F3EA]">{score.toLocaleString()}</span>
            </div>

            <div className="h-2 w-full bg-[#0D1219] rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-200"
                style={{ width: `${scorePct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono-num text-[#A8A095]">
              {activeLevel.starThresholds.map((th, i) => (
                <span key={i} className={score >= th ? 'text-amber-300 font-semibold' : ''}>
                  {i + 1}★ {th}
                </span>
              ))}
            </div>
          </div>

          {/* Voluntary Rewarded Web Ad Booster Trigger */}
          <div className="p-4 bg-[#141B24] border border-amber-400/25 rounded-xl space-y-2.5">
            <p className="text-xs font-semibold text-amber-300">Tiếp Sức Miễn Phí (Web Ad)</p>
            <p className="text-[11px] text-[#B5AEA2] leading-relaxed">
              Xem quảng cáo Web {adConfig.rewardedDurationSec}s để nhận ngay 1 Búa Phá Gốm dùng tức thì.
            </p>
            <button
              type="button"
              onClick={triggerFreeHammerAd}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer"
            >
              <Tv className="w-3.5 h-3.5" />
              <span>Xem Web Ad · +1 Búa</span>
            </button>
          </div>

          {/* LiveOps Mini Tracker */}
          <button
            type="button"
            onClick={() => setShowLiveOps(true)}
            className="w-full text-left p-4 bg-[#141B24] hover:bg-[#19222E] border border-white/10 rounded-xl transition-colors cursor-pointer space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-300">Solstice Kiln Rush</span>
              <ChevronRight className="w-4 h-4 text-[#A8A095]" />
            </div>
            <p className="text-xs text-[#C8C0B4] font-mono-num">
              Tia Lửa sự kiện: <strong className="text-white">{profile.liveOpsFlames}</strong> / 500
            </p>
            <p className="text-[11px] text-[#8E877D]">
              {unclaimedMilestones > 0
                ? `Có ${unclaimedMilestones} mốc thưởng sẵn sàng nhận!`
                : 'Phá gốm và vượt màn để mở rương LiveOps.'}
            </p>
          </button>

          {/* Interstitial Ad Pacing Info */}
          <div className="p-4 bg-[#141B24] border border-white/10 rounded-xl space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#E5DEC9]">Nhịp Web Ad Chuyển Màn</span>
              <button
                type="button"
                onClick={() => onNavigate('BALANCING')}
                className="text-amber-300 hover:text-amber-200 font-medium cursor-pointer"
              >
                Cấu hình
              </button>
            </div>
            <p className="text-[11px] text-[#A8A095] font-mono-num">
              Interstitial: {profile.levelsPlayedSinceAd}/{adConfig.interstitialEveryNLevels} màn ·{' '}
              {adConfig.interstitialEnabled ? 'Đang bật' : 'Đã tắt'}
            </p>
          </div>

          {/* 300x250 Sidebar AdSpace Unit */}
          <WebRectangleAdSpace
            adConfig={adConfig}
            levelId={activeLevel.id}
            onClickSlot={() => onBannerClick(activeLevel.id)}
            onConfigureAds={() => onNavigate('BALANCING')}
          />
        </aside>
      </main>

      {/* Non-intrusive Bottom Web Banner Ad Slot */}
      <WebBannerAdSlot
        adConfig={adConfig}
        levelId={activeLevel.id}
        onBannerClick={() => onBannerClick(activeLevel.id)}
        onTriggerBonusAd={triggerFreeHammerAd}
      />

      {/* Victory Modal with x2 Rewarded Web Ad Hook */}
      {gamePhase === 'VICTORY' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Level Complete"
        >
          <div className="w-full max-w-md bg-[#141B24] border border-amber-400/30 rounded-xl p-6 text-center shadow-2xl space-y-5">
            <div>
              <p className="text-xs font-medium text-amber-300">
                Hoàn Thành Vòng {activeLevel.id}/108 · Chuỗi Thắng {profile.winStreak} 🔥
              </p>
              <h2 className="font-display text-3xl font-bold text-[#F7F3EA] mt-1">{activeLevel.name}</h2>
            </div>

            <div className="flex items-center justify-center gap-3 py-1">
              {[1, 2, 3].map((s) => {
                const earned = computeStars(score) >= s;
                return (
                  <Star
                    key={s}
                    className={`w-10 h-10 ${
                      earned ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.45)]' : 'text-white/15'
                    }`}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2 py-3 border-y border-white/10 text-xs font-mono-num">
              <div>
                <p className="text-[#A8A095]">Điểm số</p>
                <p className="text-base font-bold text-[#F7F3EA] mt-0.5">{score.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[#A8A095]">Lượt dư</p>
                <p className="text-base font-bold text-emerald-400 mt-0.5">+{movesLeft}</p>
              </div>
              <div>
                <p className="text-[#A8A095]">Xu nhận</p>
                <p className="text-base font-bold text-amber-300 mt-0.5">
                  +{doubledRewardClaimed ? lastWinReward.coins * 2 : lastWinReward.coins}
                </p>
              </div>
            </div>

            {/* High-CTR Voluntary Rewarded Web Ad: x2 Rewards */}
            {!doubledRewardClaimed ? (
              <button
                type="button"
                onClick={handleDoubleVictoryRewardAd}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold bg-[#1E2A3A] hover:bg-[#263549] border border-amber-400/45 text-amber-300 rounded-lg cursor-pointer"
              >
                <Tv className="w-4 h-4" />
                <span>Xem Web Ad · Nhân Đôi (+{lastWinReward.coins} Xu &amp; +{lastWinReward.flames} Lửa)</span>
              </button>
            ) : (
              <p className="text-xs text-emerald-400 font-medium">
                Đã nhân đôi thành công phần thưởng qua Web Ad!
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => resetLevel(activeLevel, profile.winStreak, 0)}
                className="flex-1 px-4 py-2.5 text-xs font-medium bg-[#1D2634] hover:bg-[#263244] text-[#F3EFE6] rounded-lg cursor-pointer"
              >
                Chơi lại
              </button>
              {nextLevel ? (
                <button
                  type="button"
                  onClick={() => handleAdvanceToLevel(nextLevel.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Vòng {nextLevel.id}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('MAP')}
                  className="flex-1 px-4 py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer"
                >
                  Về Bản Đồ 108 Vòng
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Out of Moves Modal — Near-Miss + Win Streak Protection Web Ad Hook */}
      {gamePhase === 'OUT_OF_MOVES' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Out of Moves"
        >
          <div className="w-full max-w-md bg-[#141B24] border border-white/12 rounded-xl p-6 text-center shadow-2xl space-y-5">
            <div>
              <p className="text-xs text-rose-400 font-medium">
                {profile.winStreak > 0
                  ? `Cảnh báo: Bỏ cuộc sẽ mất Chuỗi Thắng ${profile.winStreak}!`
                  : 'Near-Miss Conversion Point'}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#F7F3EA] mt-1">Hết Lượt Di Chuyển</h2>
              <p className="text-xs text-[#A8A095] mt-1.5">
                Giữ nguyên tiến độ bàn cờ và bảo vệ Chuỗi Thắng bằng Ngọc hoặc xem quảng cáo Web.
              </p>
            </div>

            <div className="space-y-2.5">
              {!attemptStats.adContinued && (
                <button
                  type="button"
                  onClick={handleContinueWithWebAd}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer"
                >
                  <Tv className="w-4 h-4" />
                  <span>Xem Web Ad ({adConfig.rewardedDurationSec}s) · +3 Lượt Miễn Phí</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleContinueWithGems}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1C2634] hover:bg-[#253244] border border-white/12 text-[#F3EFE6] rounded-lg cursor-pointer"
              >
                <Gem className="w-4 h-4 text-amber-400" />
                <span>Tiếp tục (+5 Lượt · {economy.extraMovesCostGems} Ngọc)</span>
              </button>

              <button
                type="button"
                onClick={handleAcceptLossAndRetry}
                className="w-full px-4 py-2 text-xs font-medium text-[#A8A095] hover:text-white cursor-pointer"
              >
                Bỏ qua &amp; Chơi lại Vòng {activeLevel.id}
              </button>
            </div>
          </div>
        </div>
      )}

      {showShop && (
        <ShopModal profile={profile} onBuyOffer={onBuyOffer} onClose={() => setShowShop(false)} />
      )}

      {showLiveOps && (
        <LiveOpsModal
          profile={profile}
          onClaimMilestone={onClaimMilestone}
          onClose={() => setShowLiveOps(false)}
        />
      )}
    </div>
  );
};
