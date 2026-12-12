import { getDailyActivityGoal } from './activityEngine.js';
import { getBreedById } from './breeds.js';
import { getMaxWakeWindowMinutes, getSuggestedNapMinutes } from './napEngine.js';
import { getRecommendedMealsPerDayForSpecies } from './nutritionEngine.js';
import { getBaseOvernightPeeMinutes } from './pottyEngine.js';
import type {
  DailySchedule,
  DailyScheduleInput,
  PetSpecies,
  ScheduleBlock,
  ScheduleBlockType,
} from './types.js';
import { clamp, formatMinutesToTime, roundTo } from './utils.js';

export function getRecommendedMealsPerDay(
  ageInWeeks: number,
  species: PetSpecies = 'dog',
): number {
  return getRecommendedMealsPerDayForSpecies(ageInWeeks, species);
}

export function getOvernightPottyBreakCount(
  ageInWeeks: number,
  breedId: string,
  sleepDurationMinutes = 540,
): number {
  const breed = getBreedById(breedId);
  if (breed.species === 'cat') {
    return 0;
  }
  const maxOvernightHold = getBaseOvernightPeeMinutes(ageInWeeks) * breed.bladderMultiplier;
  if (maxOvernightHold >= sleepDurationMinutes * 0.92) {
    return 0;
  }
  const breaks = Math.ceil(sleepDurationMinutes / maxOvernightHold) - 1;
  return clamp(breaks, 0, 3);
}

function makeBlock(
  index: number,
  timeMinutes: number,
  durationMinutes: number,
  type: ScheduleBlockType,
  titleKey: string,
  detailKey: string,
  titleEN: string,
  titleTR: string,
  detailEN: string,
  detailTR: string,
  priority: 'critical' | 'normal' | 'optional' = 'normal',
): ScheduleBlock {
  const start = Math.round(timeMinutes);
  const end = Math.round(timeMinutes + durationMinutes);
  return {
    id: `blk_${index}_${type}_${start}`,
    timeMinutes: start,
    endTimeMinutes: end,
    timeLabel: formatMinutesToTime(start, '24h'),
    timeLabel12h: formatMinutesToTime(start, '12h'),
    type,
    titleKey,
    detailKey,
    titleEN,
    titleTR,
    detailEN,
    detailTR,
    priority,
  };
}

function generateCatDailySchedule(input: DailyScheduleInput): DailySchedule {
  const breed = getBreedById(input.breedId);
  const ageInWeeks = clamp(input.ageInWeeks, 6, 520);
  const wakeTimeMinutes = clamp(Math.round(input.wakeTimeMinutes ?? 420), 240, 660);
  const bedTimeMinutes = clamp(Math.round(input.bedTimeMinutes ?? 1320), 1140, 1435);
  const sleepSpanMinutes = 1440 - bedTimeMinutes + wakeTimeMinutes;

  const mealsPerDay = getRecommendedMealsPerDay(ageInWeeks, 'cat');
  const napLength = getSuggestedNapMinutes(ageInWeeks, 'cat');
  const activityGoal = getDailyActivityGoal({
    species: 'cat',
    breedId: breed.id,
    ageInWeeks,
    activityLevel: input.activityLevel,
  });

  const blocks: ScheduleBlock[] = [];
  let idx = 0;
  let totalNapMinutes = 0;

  // 1. Morning Wake + Litter Box Scoop + Fresh Water
  blocks.push(
    makeBlock(
      idx++,
      wakeTimeMinutes,
      10,
      'wake',
      'schedule.block.catWake.title',
      'schedule.block.catWake.detail',
      'Morning Greeting & Fresh Water',
      'Sabah Karşılaması ve Taze Su',
      'Refresh water bowl or fountain so hydration starts strong.',
      'Su kabını veya su pınarını tazeleyin—güne güçlü su alımıyla başlayın.',
      'normal',
    ),
  );

  blocks.push(
    makeBlock(
      idx++,
      wakeTimeMinutes + 10,
      8,
      'litter_clean',
      'schedule.block.litterClean.title',
      'schedule.block.litterClean.detail',
      'Morning Litter Box Scoop',
      'Sabah Kum Kabı Temizliği',
      'Scoop clumps cleanly—fastidious cats thrive on a spotless tray.',
      'Topakları temizleyin—titiz kediler tertemiz kum kabıyla çok mutlu olur.',
      'critical',
    ),
  );

  // Compute evenly spaced meal windows across waking day
  const mealWindowStart = wakeTimeMinutes + 30;
  const mealWindowEnd = Math.max(mealWindowStart + 240, bedTimeMinutes - 60);
  const mealTimes: number[] = [];
  for (let m = 0; m < mealsPerDay; m++) {
    const ratio = mealsPerDay === 1 ? 0 : m / (mealsPerDay - 1);
    mealTimes.push(Math.round(mealWindowStart + ratio * (mealWindowEnd - mealWindowStart)));
  }

  const playChunk = Math.max(
    10,
    Math.round(activityGoal.dailyGoalMinutes / activityGoal.dailySessionsGoal),
  );

  // Pair pre-meal hunt/play sessions with meals (classic feline Hunt -> Catch -> Eat -> Groom -> Sleep)
  for (let m = 0; m < mealTimes.length; m++) {
    const mealTime = mealTimes[m];
    const isPlayBeforeMeal =
      m === 0 || m === mealTimes.length - 1 || activityGoal.dailySessionsGoal >= 3;

    if (isPlayBeforeMeal && m < activityGoal.dailySessionsGoal) {
      const playStart = Math.max(wakeTimeMinutes + 18, mealTime - playChunk - 5);
      blocks.push(
        makeBlock(
          idx++,
          playStart,
          playChunk,
          'play',
          'schedule.block.catPlay.title',
          'schedule.block.catPlay.detail',
          m === mealTimes.length - 1
            ? 'Evening Pre-Dinner Hunt Play'
            : `Interactive Hunt & Play #${m + 1}`,
          m === mealTimes.length - 1
            ? 'Akşam Yemeği Öncesi Av Oyunu'
            : `${m + 1}. Etkileşimli Av ve Oyun`,
          'Feather wand or chase session before eating helps prevent 3 AM zoomies.',
          'Öğün öncesi olta veya kovalama oyunu gece 3 koşturmalarını önler.',
          'normal',
        ),
      );
    }

    blocks.push(
      makeBlock(
        idx++,
        mealTime,
        15,
        'meal',
        'schedule.block.catMeal.title',
        'schedule.block.catMeal.detail',
        `Meal #${m + 1} (Wet / Dry Portion)`,
        `${m + 1}. Öğün (Yaş / Kuru Mama)`,
        'Measured gram portion—adding a spoon of wet food or water boosts kidney health.',
        'Ölçülü gramaj—yaş mama veya az su eklemek böbrek sağlığını destekler.',
        'critical',
      ),
    );

    // Post-meal catnap window between meals
    if (m < mealTimes.length - 1) {
      const nextMeal = mealTimes[m + 1];
      const gap = nextMeal - (mealTime + 25);
      if (gap >= 75) {
        const napStart = mealTime + 30;
        const actualNap = Math.min(napLength, gap - 25);
        blocks.push(
          makeBlock(
            idx++,
            napStart,
            actualNap,
            'nap',
            'schedule.block.catNap.title',
            'schedule.block.catNap.detail',
            `Restorative Catnap #${m + 1}`,
            `${m + 1}. Dinlendirici Kedi Uykusu`,
            'Quiet sunbeam perch or cozy hideaway rest after eating.',
            'Yemek sonrası güneşli köşe veya sakin yatakta huzurlu dinlenme.',
            'normal',
          ),
        );
        totalNapMinutes += actualNap;
      }
    }
  }

  // Midday hydration & grooming check
  const midday = Math.round((wakeTimeMinutes + bedTimeMinutes) / 2);
  blocks.push(
    makeBlock(
      idx++,
      midday,
      10,
      'water',
      'schedule.block.waterRefresh.title',
      'schedule.block.waterRefresh.detail',
      'Midday Hydration Check',
      'Öğle Su Tazeliği Kontrolü',
      'Top up fresh water bowls away from the litter box and food dish.',
      'Mama ve kum kabından uzak noktadaki su kabını taze suyla doldurun.',
      'normal',
    ),
  );

  if (breed.coatType === 'long' || breed.coatType === 'medium') {
    blocks.push(
      makeBlock(
        idx++,
        midday + 45,
        10,
        'grooming',
        'schedule.block.grooming.title',
        'schedule.block.grooming.detail',
        'Gentle Coat Brushing',
        'Nazik Tüy Tarama Bakımı',
        '5-minute soft combing prevents mats and reduces hairballs.',
        '5 dakikalık nazik tarama topaklanmayı ve tüy yumağını azaltır.',
        'optional',
      ),
    );
  }

  // Evening Litter Box Scoop + Night Calm
  blocks.push(
    makeBlock(
      idx++,
      bedTimeMinutes - 30,
      8,
      'litter_clean',
      'schedule.block.litterClean.title',
      'schedule.block.litterClean.detail',
      'Evening Litter Box Scoop',
      'Akşam Kum Kabı Temizliği',
      'Second daily scoop keeps overnight visits comfortable and odor-free.',
      'Günün ikinci temizliği gece konforunu korur ve kokuyu önler.',
      'critical',
    ),
  );

  blocks.push(
    makeBlock(
      idx++,
      bedTimeMinutes,
      sleepSpanMinutes,
      'bedtime',
      'schedule.block.catBedtime.title',
      'schedule.block.catBedtime.detail',
      'Quiet Night Wind-Down (Water Always Out)',
      'Huzurlu Gece Rutini (Su Her Zaman Hazır)',
      'Keep fresh water accessible overnight and quiet puzzle toys available.',
      'Gece boyunca taze suya erişimi açık bırakın ve sakin uyku ortamı sağlayın.',
      'normal',
    ),
  );

  blocks.sort((a, b) => a.timeMinutes - b.timeMinutes);

  return {
    species: 'cat',
    breedId: breed.id,
    ageInWeeks,
    wakeTimeMinutes,
    bedTimeMinutes,
    totalPottyTripsPerDay: 2, // 2 litter box freshness checks
    overnightPottyBreaks: 0,
    mealsPerDay,
    waterCutoffMinutes: bedTimeMinutes, // Cats always keep overnight water access
    totalNapHours: roundTo(totalNapMinutes / 60, 1),
    dailyActivityGoalMinutes: activityGoal.dailyGoalMinutes,
    litterChecksPerDay: 2,
    blocks,
  };
}

/**
 * Generates a realistic, tailored hour-by-hour 24-hour Companion Schedule for Dogs & Cats
 * (walks/play, meals, hydration, potty/litter, enforced naps/catnaps, bedtime).
 */
export function generateDailySchedule(input: DailyScheduleInput): DailySchedule {
  const breed = getBreedById(input.breedId);
  const species = input.species ?? breed.species;

  if (species === 'cat') {
    return generateCatDailySchedule(input);
  }

  const ageInWeeks = clamp(input.ageInWeeks, 6, 520);
  const wakeTimeMinutes = clamp(Math.round(input.wakeTimeMinutes ?? 420), 240, 660); // 04:00..11:00
  const bedTimeMinutes = clamp(Math.round(input.bedTimeMinutes ?? 1320), 1140, 1435); // 19:00..23:55

  const maxWake = getMaxWakeWindowMinutes(ageInWeeks, breed);
  const napLength = getSuggestedNapMinutes(ageInWeeks, 'dog');
  const mealsPerDay = getRecommendedMealsPerDay(ageInWeeks, 'dog');
  const waterCutoffMinutes = bedTimeMinutes - (ageInWeeks < 26 ? 90 : 60);
  const activityGoal = getDailyActivityGoal({
    species: 'dog',
    breedId: breed.id,
    ageInWeeks,
    activityLevel: input.activityLevel,
  });

  // Overnight sleep span from bedtime to next morning wake
  const sleepSpanMinutes = 1440 - bedTimeMinutes + wakeTimeMinutes;
  const overnightPottyBreaks = getOvernightPottyBreakCount(
    ageInWeeks,
    breed.id,
    sleepSpanMinutes,
  );

  // Target meal timestamps evenly spread from wake+15 to bedtime-180
  const mealWindowStart = wakeTimeMinutes + 15;
  const mealWindowEnd = Math.max(mealWindowStart + 180, bedTimeMinutes - 180);
  const mealTargets: number[] = [];
  for (let m = 0; m < mealsPerDay; m++) {
    const ratio = mealsPerDay === 1 ? 0 : m / (mealsPerDay - 1);
    mealTargets.push(Math.round(mealWindowStart + ratio * (mealWindowEnd - mealWindowStart)));
  }

  const blocks: ScheduleBlock[] = [];
  let idx = 0;
  let totalNapMinutes = 0;
  let mealCursor = 0;
  let waterCutoffPlaced = false;
  let waterCheckPlaced = false;

  // 1. Morning Wake + Immediate Golden Potty
  blocks.push(
    makeBlock(
      idx++,
      wakeTimeMinutes,
      10,
      'wake',
      'schedule.block.wake.title',
      'schedule.block.wake.detail',
      'Wake Up & Straight to Potty',
      'Uyanış ve Anında Tuvalet',
      'Carry or clip leash immediately—5-minute morning Golden Window!',
      'Kucakta veya tasmayla anında dışarı—5 dakikalık Altın Pencere!',
      'critical',
    ),
  );

  let cursor = wakeTimeMinutes + 12;
  let cycleNumber = 1;
  const middayMinutes = Math.round((wakeTimeMinutes + bedTimeMinutes) / 2);

  while (cursor < bedTimeMinutes - 35 && cycleNumber <= 10) {
    const wakeStart = cursor;

    // Insert midday hydration refresh reminder
    if (!waterCheckPlaced && cursor >= middayMinutes) {
      waterCheckPlaced = true;
      blocks.push(
        makeBlock(
          idx++,
          cursor,
          5,
          'water',
          'schedule.block.waterRefresh.title',
          'schedule.block.waterRefresh.detail',
          'Fresh Water Bowl Check',
          'Taze Su Kontrolü',
          'Refill cool clean water—log big drinks so SweetSpot tracks the 15m window.',
          'Serin ve taze su ekleyin—su içimini kaydedin ki sayaç 15 dk penceresini izlesin.',
          'normal',
        ),
      );
      cursor += 5;
    }

    // Insert water cutoff marker if we crossed it
    if (!waterCutoffPlaced && cursor >= waterCutoffMinutes) {
      waterCutoffPlaced = true;
      blocks.push(
        makeBlock(
          idx++,
          waterCutoffMinutes,
          5,
          'water_cutoff',
          'schedule.block.waterCutoff.title',
          'schedule.block.waterCutoff.detail',
          'Evening Water Cutoff',
          'Akşam Su Kaldırma Zamanı',
          'Pick up water bowl to protect overnight sleep (tiny sips OK if hot).',
          'Gece uykusunu korumak için su kabını kaldırın (sıcakta az yudum verilebilir).',
          'critical',
        ),
      );
    }

    // Check if a meal fits in this wake window
    const nextMealTarget = mealCursor < mealTargets.length ? mealTargets[mealCursor] : null;
    const includeMeal =
      nextMealTarget !== null && nextMealTarget <= wakeStart + Math.max(45, maxWake);

    if (includeMeal) {
      const mealTime = Math.max(cursor, Math.min(nextMealTarget, wakeStart + 20));
      const mealNum = mealCursor + 1;
      mealCursor++;

      blocks.push(
        makeBlock(
          idx++,
          mealTime,
          15,
          'meal',
          'schedule.block.meal.title',
          'schedule.block.meal.detail',
          `Meal #${mealNum} & Fresh Water`,
          `${mealNum}. Öğün ve Taze Su`,
          'Measured portion—hand-feed a few pieces for calm focus.',
          'Ölçülü porsiyon—sakinlik için birkaç taneyi elden ödül olarak verin.',
          'normal',
        ),
      );

      // Post-meal potty (15-20 min after eating)
      const postMealPottyTime = mealTime + 18;
      blocks.push(
        makeBlock(
          idx++,
          postMealPottyTime,
          10,
          'potty',
          'schedule.block.postMealPotty.title',
          'schedule.block.postMealPotty.detail',
          'Post-Meal Potty Break',
          'Yemek Sonrası Tuvalet',
          'High poop & pee probability—wait 5 calm minutes on grass.',
          'Kaka ve çiş olasılığı çok yüksek—çimde 5 sakin dakika bekleyin.',
          'critical',
        ),
      );
      cursor = postMealPottyTime + 10;
    }

    // Walk / Training / Play activity for remaining wake window
    const remainingWake = wakeStart + maxWake - cursor;
    const walkChunk = Math.min(
      45,
      Math.max(15, Math.round(activityGoal.dailyGoalMinutes / activityGoal.dailySessionsGoal)),
    );
    const activityDuration = clamp(Math.min(remainingWake - 10, walkChunk), 15, 45);
    if (cursor + activityDuration < bedTimeMinutes - 20) {
      const isWalkEligible =
        (ageInWeeks >= 16 && (cycleNumber === 1 || cycleNumber % 2 === 0)) ||
        (ageInWeeks >= 26 && cycleNumber <= 3);
      if (isWalkEligible) {
        blocks.push(
          makeBlock(
            idx++,
            cursor,
            activityDuration,
            'walk',
            'schedule.block.walk.title',
            'schedule.block.walk.detail',
            'Sniff Walk & Exercise Goal',
            'Keşif Yürüyüşü ve Egzersiz Hedefi',
            `Calm decompression walk toward your ${activityGoal.dailyGoalMinutes}m daily goal.`,
            `Günlük ${activityGoal.dailyGoalMinutes} dk hedefine yönelik sakin koku yürüyüşü.`,
            'normal',
          ),
        );
      } else if (cycleNumber % 2 === 1) {
        blocks.push(
          makeBlock(
            idx++,
            cursor,
            activityDuration,
            'training',
            'schedule.block.training.title',
            'schedule.block.training.detail',
            'Mini Training & Play',
            'Kısa Eğitim ve Oyun',
            '3-minute clicker reps + gentle tug or chew toy.',
            '3 dakikalık kliker egzersizi + çiğneme veya çekişme oyunu.',
            'normal',
          ),
        );
      } else {
        blocks.push(
          makeBlock(
            idx++,
            cursor,
            activityDuration,
            'play',
            'schedule.block.play.title',
            'schedule.block.play.detail',
            'Supervised Play & Enrichment',
            'Gözetimli Oyun ve Zenginleştirme',
            'Snuffle mat, puzzle feeder, or calm backyard play.',
            'Koklama matı, zeka oyuncağı veya sakin oyun zamanı.',
            'normal',
          ),
        );
      }
      cursor += activityDuration;
    }

    // Pre-nap potty break
    if (cursor < bedTimeMinutes - 20) {
      blocks.push(
        makeBlock(
          idx++,
          cursor,
          8,
          'potty',
          'schedule.block.preNapPotty.title',
          'schedule.block.preNapPotty.detail',
          'Pre-Nap Potty Check',
          'Uyku Öncesi Tuvalet',
          'Empty bladder so your pup sleeps deeply without waking early.',
          'Erken uyanmadan derin uyuyabilmesi için mesaneyi boşaltın.',
          'critical',
        ),
      );
      cursor += 10;
    }

    // Check if there is room for a daytime nap before bedtime wind-down
    const timeUntilBed = bedTimeMinutes - cursor;
    if (timeUntilBed >= Math.min(napLength, 60) + 45) {
      const actualNapDuration = Math.min(napLength, timeUntilBed - 45);
      blocks.push(
        makeBlock(
          idx++,
          cursor,
          actualNapDuration,
          'nap',
          'schedule.block.nap.title',
          'schedule.block.nap.detail',
          `Enforced Crate Nap #${cycleNumber}`,
          `${cycleNumber}. Zorunlu Kafes Uykusu`,
          'Darkened quiet zone + pink noise prevents Landshark overtiredness.',
          'Sakin, loş alan ve pembe gürültü aşırı yorgunluk ısırmalarını önler.',
          'normal',
        ),
      );
      totalNapMinutes += actualNapDuration;
      cursor += actualNapDuration;

      // Post-nap immediate potty!
      if (cursor < bedTimeMinutes - 15) {
        blocks.push(
          makeBlock(
            idx++,
            cursor,
            8,
            'potty',
            'schedule.block.postNapPotty.title',
            'schedule.block.postNapPotty.detail',
            'Post-Nap Golden Potty',
            'Uyku Sonrası Altın Tuvalet',
            'Woke up = 5-minute Golden Window! Straight outside before playing.',
            'Uyandı = 5 dakikalık Altın Pencere! Oyundan önce hemen dışarı.',
            'critical',
          ),
        );
        cursor += 10;
      }
    } else {
      break;
    }

    cycleNumber++;
  }

  // Ensure evening water cutoff block always appears
  if (!waterCutoffPlaced) {
    blocks.push(
      makeBlock(
        idx++,
        waterCutoffMinutes,
        5,
        'water_cutoff',
        'schedule.block.waterCutoff.title',
        'schedule.block.waterCutoff.detail',
        'Evening Water Cutoff',
        'Akşam Su Kaldırma Zamanı',
        'Pick up water bowl to protect overnight sleep (tiny sips OK if hot).',
        'Gece uykusunu korumak için su kabını kaldırın (sıcakta az yudum verilebilir).',
        'critical',
      ),
    );
  }

  // Final bedtime potty + crate lights out
  blocks.push(
    makeBlock(
      idx++,
      bedTimeMinutes - 10,
      10,
      'potty',
      'schedule.block.bedtimePotty.title',
      'schedule.block.bedtimePotty.detail',
      'Last-Call Bedtime Potty',
      'Yatmadan Önce Son Tuvalet',
      'Calm, boring leash trip—no excited play so bedtime stays sleepy.',
      'Sakin ve kısa tasma çıkışı—uyku kaçmaması için oyun yok.',
      'critical',
    ),
  );

  blocks.push(
    makeBlock(
      idx++,
      bedTimeMinutes,
      sleepSpanMinutes,
      'bedtime',
      'schedule.block.bedtime.title',
      'schedule.block.bedtime.detail',
      'Bedtime & Overnight Crate',
      'Gece Uykusu',
      'Lights out with pink noise or heartbeat lullaby.',
      'Işıkları kapatın, pembe gürültü veya kalp atışı sesiyle uykuya geçiş.',
      'normal',
    ),
  );

  // Add scheduled overnight potty breaks (if needed for age & breed)
  if (overnightPottyBreaks > 0) {
    const interval = Math.round(sleepSpanMinutes / (overnightPottyBreaks + 1));
    for (let b = 1; b <= overnightPottyBreaks; b++) {
      const breakTime = bedTimeMinutes + interval * b;
      blocks.push(
        makeBlock(
          idx++,
          breakTime,
          10,
          'overnight_potty',
          'schedule.block.overnightPotty.title',
          'schedule.block.overnightPotty.detail',
          `Overnight Potty Break #${b}`,
          `${b}. Gece Tuvalet Molası`,
          'Whisper voice, dim light, straight back to crate—no chatting or play!',
          'Fısıltı sesi, loş ışık, tuvalet sonrası direkt yatağa—oyun yok!',
          'critical',
        ),
      );
    }
  }

  // Keep chronological order
  blocks.sort((a, b) => a.timeMinutes - b.timeMinutes);

  const totalPottyTripsPerDay = blocks.filter(
    (b) => b.type === 'wake' || b.type === 'potty' || b.type === 'overnight_potty',
  ).length;

  return {
    species: 'dog',
    breedId: breed.id,
    ageInWeeks,
    wakeTimeMinutes,
    bedTimeMinutes,
    totalPottyTripsPerDay,
    overnightPottyBreaks,
    mealsPerDay,
    waterCutoffMinutes,
    totalNapHours: roundTo(totalNapMinutes / 60, 1),
    dailyActivityGoalMinutes: activityGoal.dailyGoalMinutes,
    litterChecksPerDay: 0,
    blocks,
  };
}

/**
 * Finds the active schedule block for the current minute-of-day (0..1439).
 */
export function getCurrentScheduleBlock(
  schedule: DailySchedule,
  currentMinutesOfDay: number,
): ScheduleBlock | null {
  if (schedule.blocks.length === 0) return null;

  const adjusted =
    currentMinutesOfDay < schedule.wakeTimeMinutes
      ? currentMinutesOfDay + 1440
      : currentMinutesOfDay;

  for (let i = schedule.blocks.length - 1; i >= 0; i--) {
    const b = schedule.blocks[i];
    if (adjusted >= b.timeMinutes && adjusted < b.endTimeMinutes) {
      return b;
    }
  }

  const upcoming = schedule.blocks.find((b) => b.timeMinutes >= adjusted);
  return upcoming ?? schedule.blocks[0];
}
