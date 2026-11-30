export const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return null;
  const match = String(timeStr).match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3] ? match[3].toUpperCase() : '';

  if (ampm === 'PM' && hours < 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;

  return hours * 60 + minutes;
};

export const formatDuration = (totalMins) => {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
};

export const getSleepDurationText = (value) => {
  if (!value) return '';
  const sleepMatch = value.match(/Adormit la\s+([\d:A-Za-z\s ]+?)(?=\s*-|\s*Trezit|$)/i);
  const wakeMatch = value.match(/Trezit la\s+([\d:A-Za-z\s ]+?)(?=\s*-|$)/i);

  if (!sleepMatch || !wakeMatch) return '';

  const startMin = parseTimeToMinutes(sleepMatch[1].trim());
  const endMin = parseTimeToMinutes(wakeMatch[1].trim());

  if (startMin === null || endMin === null) return '';

  let diff = endMin - startMin;
  if (diff < 0) diff += 24 * 60;

  return formatDuration(diff);
};

export const getSplitSleepParts = (item, dateStr) => {
  const val = String(item?.value || '');
  const isSleepingNow = val.toLowerCase().includes('adormit la') && !val.toLowerCase().includes('trezit la');
  if (isSleepingNow) return [{ ...item, displayPart: 'active' }];

  const sleepMatch = val.match(/Adormit la\s+([\d:A-Za-z\s ]+?)(?=\s*-|\s*Trezit|$)/i);
  const wakeMatch = val.match(/Trezit la\s+([\d:A-Za-z\s ]+?)(?=\s*-|$)/i);

  if (!sleepMatch || !wakeMatch) return [{ ...item, displayPart: 'full' }];

  const sleepStr = sleepMatch[1].trim();
  const wakeStr = wakeMatch[1].trim();
  const startMin = parseTimeToMinutes(sleepStr);
  const endMin = parseTimeToMinutes(wakeStr);

  if (startMin === null || endMin === null) return [{ ...item, displayPart: 'full' }];

  const crossesMidnight = endMin < startMin;
  if (!crossesMidnight) return [{ ...item, displayPart: 'full' }];

  const getNextDateStr = (dStr) => {
    if (dStr === 'Astăzi') {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      return d.toISOString().split('T')[0];
    }
    const d = new Date(dStr);
    if (isNaN(d.getTime())) return null;
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  };

  const nextDateStr = getNextDateStr(dateStr);
  const totalSleepMinutes = ((24 * 60) - startMin) + endMin;
  const totalDurationText = formatDuration(totalSleepMinutes);

  const part1 = {
    ...item,
    id: `${item.id}_part1`,
    originalId: item.id,
    displayPart: 'first',
    value: `Adormit la ${sleepStr}`,
    customDurationLabel: '',
  };

  const part2 = {
    ...item,
    id: `${item.id}_part2`,
    originalId: item.id,
    displayPart: 'second',
    value: `Adormit la 12:00 AM - Trezit la ${wakeStr}`,
    targetDate: nextDateStr,
    customDurationLabel: totalDurationText,
  };

  return [part1, part2];
};

export const calculateDayStats = (entries, dateStr, todayStr) => {
  let totalMilk = 0;
  const sleepIntervals = [];

  const isToday = dateStr === 'Astăzi' || dateStr === todayStr;
  const now = new Date();
  const currentDayMinutes = now.getHours() * 60 + now.getMinutes();
  const maxDayMinute = isToday ? currentDayMinutes : 24 * 60;

  const clampInterval = (start, end) => {
    if (start === null || end === null) return;
    const s = Math.max(0, Math.min(maxDayMinute, start));
    const e = Math.max(0, Math.min(maxDayMinute, end));
    if (e > s) {
      sleepIntervals.push([s, e]);
    }
  };

  if (entries && Array.isArray(entries)) {
    entries.forEach((item) => {
      const type = String(item?.type || '').toLowerCase();
      const val = String(item?.value || '');

      if (
        type === 'milk' ||
        type === 'lapte' ||
        type === 'alaptare' ||
        val.toLowerCase().includes('sân')
      ) {
        const mlMatch = val.match(/(\d+)\s*ml/i);
        if (mlMatch) {
          totalMilk += parseInt(mlMatch[1], 10);
        }
      }

      if (type === 'sleep') {
        const valLower = val.toLowerCase();
        const isActive =
          valLower.includes('adormit la') && !valLower.includes('trezit la');

        if (isActive) {
          const activeMatch = val.match(/Adormit la\s+([\d:A-Za-z\s]+?)$/i);
          const startMin = activeMatch ? parseTimeToMinutes(activeMatch[1].trim()) : null;
          if (startMin !== null && isToday) {
            clampInterval(startMin, currentDayMinutes);
          }
          return;
        }

        if (item?.displayPart === 'second') {
          const wakeMatch = val.match(/Trezit la\s+([\d:A-Za-z\s]+?)(?=\s*-|$)/i);
          const endMin = wakeMatch ? parseTimeToMinutes(wakeMatch[1].trim()) : null;
          clampInterval(0, endMin);
          return;
        }

        if (item?.displayPart === 'first') {
          const sleepMatch = val.match(/Adormit la\s+([\d:A-Za-z\s]+?)(?=\s*-|\s*Trezit|$)/i);
          const startMin = sleepMatch ? parseTimeToMinutes(sleepMatch[1].trim()) : null;
          clampInterval(startMin, 24 * 60);
          return;
        }

        const sleepMatch = val.match(/Adormit la\s+([\d:A-Za-z\s]+?)(?=\s*-|\s*Trezit|$)/i);
        const wakeMatch = val.match(/Trezit la\s+([\d:A-Za-z\s]+?)(?=\s*-|$)/i);

        if (sleepMatch && wakeMatch) {
          const startMin = parseTimeToMinutes(sleepMatch[1].trim());
          const endMin = parseTimeToMinutes(wakeMatch[1].trim());
          if (startMin !== null && endMin !== null) {
            if (endMin < startMin) {
              clampInterval(startMin, 24 * 60);
              clampInterval(0, endMin);
            } else {
              clampInterval(startMin, endMin);
            }
          }
        }
      }
    });
  }

  sleepIntervals.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [s, e] of sleepIntervals) {
    if (!merged.length || s > merged[merged.length - 1][1]) {
      merged.push([s, e]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e);
    }
  }

  let totalSleepMinutes = 0;
  for (const [s, e] of merged) {
    totalSleepMinutes += e - s;
  }

  let totalAwakeMinutes = 0;
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s > cursor) {
      totalAwakeMinutes += Math.min(s, maxDayMinute) - cursor;
    }
    cursor = Math.max(cursor, e);
  }
  if (cursor < maxDayMinute) {
    totalAwakeMinutes += maxDayMinute - cursor;
  }

  const sleepHours = (totalSleepMinutes / 60).toFixed(1);
  const awakeHours = (totalAwakeMinutes / 60).toFixed(1);

  return { totalMilk, sleepHours, awakeHours };
};

export const isOlderThan7Days = (dateStr) => {
  if (!dateStr || dateStr === 'Astăzi') return false;
  const entryDate = new Date(dateStr);
  const today = new Date();
  const diffTime = today - entryDate;
  const diffDays = diffTime / (1000 * 60 * 60 * 24);
  return diffDays > 7;
};

export const resolveIsoDate = (dStr, todayStr) =>
  !dStr || dStr === 'Astăzi'
    ? todayStr || new Date().toISOString().split('T')[0]
    : String(dStr).trim().slice(0, 10);

export const buildSortedGrowthEntries = (allActiveDates, expandedGroupedEntries, todayStr) => {
  const entries = [];
  allActiveDates.forEach((dateStr) => {
    const dayEntries = expandedGroupedEntries[dateStr] || [];
    dayEntries.forEach((item) => {
      const type = String(item?.type || '').toLowerCase();
      if (type === 'growth' || type === 'crestere') {
        entries.push({
          ...item,
          isoDate: resolveIsoDate(item?.date || dateStr, todayStr),
        });
      }
    });
  });

  entries.sort((a, b) => a.isoDate.localeCompare(b.isoDate));
  return entries;
};

export const getCalculatedGrowthDiff = (currentItem, dateStr, allGrowthEntries, todayStr) => {
  const valStr = String(currentItem?.value || '');
  const currentKgMatch = valStr.match(/(\d+[\.,]?\d*)\s*kg/i);
  const currentCmMatch = valStr.match(/(\d+[\.,]?\d*)\s*cm/i);

  const currentKg = currentKgMatch ? parseFloat(currentKgMatch[1].replace(',', '.')) : null;
  const currentCm = currentCmMatch ? parseFloat(currentCmMatch[1].replace(',', '.')) : null;

  const currentIso = resolveIsoDate(currentItem?.date || dateStr, todayStr);
  const currentIndex = allGrowthEntries.findIndex(
    (e) =>
      (currentItem?.id && e.id === currentItem.id) ||
      e.isoDate === currentIso
  );

  if (currentIndex <= 0) return { heightDiff: '', weightDiff: '' };

  const prevItem = allGrowthEntries[currentIndex - 1];
  const prevValStr = String(prevItem?.value || '');
  const prevKgMatch = prevValStr.match(/(\d+[\.,]?\d*)\s*kg/i);
  const prevCmMatch = prevValStr.match(/(\d+[\.,]?\d*)\s*cm/i);

  const prevKg = prevKgMatch ? parseFloat(prevKgMatch[1].replace(',', '.')) : null;
  const prevCm = prevCmMatch ? parseFloat(prevCmMatch[1].replace(',', '.')) : null;

  let heightDiff = '';
  let weightDiff = '';

  if (currentCm !== null && prevCm !== null) {
    const diffCm = (currentCm - prevCm).toFixed(1);
    heightDiff = `${parseFloat(diffCm) > 0 ? '+' : ''}${diffCm.replace('.', ',')} cm`;
  }
  if (currentKg !== null && prevKg !== null) {
    const diffKg = (currentKg - prevKg).toFixed(2);
    weightDiff = `${parseFloat(diffKg) > 0 ? '+' : ''}${diffKg.replace('.', ',')} kg`;
  }

  return { heightDiff, weightDiff };
};