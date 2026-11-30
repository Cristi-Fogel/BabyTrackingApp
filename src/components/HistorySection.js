import React, { useState, useCallback, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getFontSize, getDiversificationEnabled } from '../services/storage';
import DiversificationHistoryItem from './DiversificationHistoryItem';
import FoodHistoryModal from './FoodHistoryModal';
import HistoryFilterBar from './HistoryFilterBar';
import HistoryEntryItem from './HistoryEntryItem';
import {
  getSleepDurationText,
  getSplitSleepParts,
  calculateDayStats,
  isOlderThan7Days,
  buildSortedGrowthEntries,
  getCalculatedGrowthDiff,
} from '../utils/historyHelpers';

export default function HistorySection({
  currentTheme,
  filterType,
  setFilterType,
  loading,
  onRefresh,
  sortedDates,
  groupedEntries,
  todayStr,
  collapsedDays,
  toggleDayCollapse,
  cleanTime,
  onOpenActionModal,
  translateType,
  t,
  diversificationEnabled: diversificationProp,
}) {
  const [fontSizeSetting, setFontSizeSetting] = useState('normal');
  const [diversificationLocal, setDiversificationLocal] = useState(false);
  const [selectedFoodModal, setSelectedFoodModal] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      const loadSettings = async () => {
        const [fSize, divEnabled] = await Promise.all([
          getFontSize(),
          getDiversificationEnabled(),
        ]);
        if (isMounted) {
          setFontSizeSetting(fSize || 'normal');
          setDiversificationLocal(!!divEnabled);
        }
      };
      loadSettings();
      return () => {
        isMounted = false;
      };
    }, [])
  );

  const isDivEnabled =
    diversificationProp !== undefined ? !!diversificationProp : diversificationLocal;

  useEffect(() => {
    if (!isDivEnabled && filterType === 'diversification') {
      setFilterType('all');
    }
  }, [isDivEnabled, filterType, setFilterType]);

  const getDynamicStyles = () => {
    if (fontSizeSetting === 'small') {
      return { title: 11, sub: 9, value: 12, header: 11, stat: 10 };
    } else if (fontSizeSetting === 'large') {
      return { title: 15, sub: 13, value: 16, header: 14, stat: 12 };
    } else if (fontSizeSetting === 'extraLarge') {
      return { title: 18, sub: 15, value: 19, header: 17, stat: 14 };
    }
    return { title: 13, sub: 11, value: 14, header: 13, stat: 11 };
  };

  const dynamicFont = getDynamicStyles();

  const expandedGroupedEntries = {};
  if (sortedDates && Array.isArray(sortedDates)) {
    sortedDates.forEach((dateStr) => {
      if (!expandedGroupedEntries[dateStr]) expandedGroupedEntries[dateStr] = [];
      const dayEntries = groupedEntries[dateStr] || [];

      dayEntries.forEach((item) => {
        const type = String(item?.type || '').toLowerCase();
        const val = String(item?.value || '').toLowerCase();

        const isBreastFeedingEntry = val.includes('sân') || val.includes('sâni') || val.includes('alăptare');
        const isMilkFeeding = type === 'milk' || type === 'lapte' || type === 'mama' || type === 'alaptare' || isBreastFeedingEntry;
        const isDiversificationEntry = type === 'diversification' || type === 'food' || type === 'solid';
        const isSleepEntry = type === 'sleep' || type === 'somn';

        if (filterType === 'diversification') {
          if (isDivEnabled && isDiversificationEntry) {
            expandedGroupedEntries[dateStr].push(item);
          }
        } else if (isSleepEntry) {
          if (filterType === 'all' || filterType === 'sleep' || filterType === 'somn') {
            const splitParts = getSplitSleepParts(item, dateStr);
            if (splitParts.length > 1) {
              expandedGroupedEntries[dateStr].push(splitParts[0]);
              const nextDay = splitParts[1].targetDate;
              if (nextDay) {
                if (!expandedGroupedEntries[nextDay]) expandedGroupedEntries[nextDay] = [];
                expandedGroupedEntries[nextDay].push(splitParts[1]);
              }
            } else {
              expandedGroupedEntries[dateStr].push(item);
            }
          }
        } else if (filterType === 'all') {
          expandedGroupedEntries[dateStr].push(item);
        } else if (filterType === 'mama') {
          if (type === 'mama' || type === 'alaptare' || isBreastFeedingEntry) {
            expandedGroupedEntries[dateStr].push(item);
          }
        } else if (filterType === 'milk') {
          if (isMilkFeeding) {
            expandedGroupedEntries[dateStr].push(item);
          }
        } else if (type === filterType) {
          expandedGroupedEntries[dateStr].push(item);
        }
      });
    });
  }

  const allActiveDates = Array.from(new Set([...sortedDates, ...Object.keys(expandedGroupedEntries)])).sort().reverse();
  const allGrowthEntries = buildSortedGrowthEntries(allActiveDates, expandedGroupedEntries, todayStr);

  const isGrowthFilter = filterType === 'growth';
  const isMilkFilter = filterType === 'milk';
  const isDiversificationFilter = filterType === 'diversification';
  const hideSunMoon = isGrowthFilter || isMilkFilter || isDiversificationFilter;

  return (
    <View style={[styles.card, { flex: 1, marginTop: 4, backgroundColor: currentTheme.cardBackground, borderColor: currentTheme.border }]}>
      <HistoryFilterBar
        filterType={filterType}
        setFilterType={setFilterType}
        isDivEnabled={isDivEnabled}
        currentTheme={currentTheme}
      />

      <ScrollView
        style={styles.historyList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} colors={[currentTheme.tint]} tintColor={currentTheme.tint} />
        }
      >
        {allActiveDates.length === 0 ? (
          <Text style={[styles.emptyText, { color: currentTheme.textSub }]}>{t.noActivity}</Text>
        ) : (
          allActiveDates.map((dateStr) => {
            const dayEntries = expandedGroupedEntries[dateStr] || [];
            if (dayEntries.length === 0) return null;

            const isToday = dateStr === todayStr;
            const displayDateLabel = isToday ? 'Astăzi' : dateStr;

            const autoCollapsed = isOlderThan7Days(dateStr);
            const isCollapsed = isGrowthFilter ? false : (collapsedDays[dateStr] !== undefined ? collapsedDays[dateStr] : autoCollapsed);

            const stats = calculateDayStats(dayEntries, dateStr, todayStr);

            return (
              <View key={dateStr} style={styles.dayGroupContainer}>
                <TouchableOpacity
                  style={[styles.dayHeaderRow, { backgroundColor: currentTheme.inputBackground, borderColor: currentTheme.border }]}
                  onPress={() => toggleDayCollapse(dateStr)}
                  activeOpacity={0.8}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.row}>
                      <Ionicons name={isCollapsed ? 'chevron-forward' : 'chevron-down'} size={14} color={currentTheme.textMain} style={{ marginRight: 5 }} />
                      <Text style={[styles.dayHeaderTitle, { color: currentTheme.textMain, fontSize: dynamicFont.header }]}>{displayDateLabel}</Text>
                    </View>
                    <View style={styles.row}>
                      {stats.totalMilk > 0 && <Text style={[styles.dayStatText, { color: '#D35400', marginRight: 6, fontSize: dynamicFont.stat }]}>🍼 {stats.totalMilk}ml</Text>}
                      {!hideSunMoon && (
                        <>
                          <Text style={[styles.dayStatText, { color: '#E67E22', marginRight: 5, fontSize: dynamicFont.stat }]}>☀️ {stats.awakeHours}h</Text>
                          <Text style={[styles.dayStatText, { color: '#2980B9', fontSize: dynamicFont.stat }]}>🌙 {stats.sleepHours}h</Text>
                        </>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>

                {!isCollapsed &&
                  dayEntries.map((item, index) => {
                    const itemKey = `entry_${dateStr}_${index}_${item?.id || index}`;
                    const formattedTime = cleanTime(item?.time);
                    const isSleep = String(item?.type || '').toLowerCase() === 'sleep';
                    const isGrowth = String(item?.type || '').toLowerCase() === 'growth' || String(item?.type || '').toLowerCase() === 'crestere';
                    const isDiversification = String(item?.type || '').toLowerCase() === 'diversification' || String(item?.type || '').toLowerCase() === 'food' || String(item?.type || '').toLowerCase() === 'solid';
                    const { heightDiff, weightDiff } = isGrowth
                      ? getCalculatedGrowthDiff(item, dateStr, allGrowthEntries, todayStr)
                      : { heightDiff: '', weightDiff: '' };

                    const realIdForAction = item.originalId || item.id;
                    const sleepDurationLabel = isSleep
                      ? (item.customDurationLabel || getSleepDurationText(item?.value))
                      : '';

                    const handleItemLongPress = (targetItem = item) => {
                      if (onOpenActionModal) {
                        onOpenActionModal({
                          ...targetItem,
                          id: realIdForAction,
                          date: dateStr,
                          time: targetItem.time,
                        });
                      }
                    };

                    if (isDiversification) {
                      return (
                        <DiversificationHistoryItem
                          key={itemKey}
                          item={item}
                          formattedTime={formattedTime}
                          currentTheme={currentTheme}
                          dynamicFont={dynamicFont}
                          onPressDetails={(foodTitle) => setSelectedFoodModal(foodTitle)}
                          onLongPress={handleItemLongPress}
                        />
                      );
                    }

                    return (
                      <HistoryEntryItem
                        key={itemKey}
                        item={item}
                        formattedTime={formattedTime}
                        currentTheme={currentTheme}
                        dynamicFont={dynamicFont}
                        translateType={translateType}
                        isSleep={isSleep}
                        isGrowth={isGrowth}
                        heightDiff={heightDiff}
                        weightDiff={weightDiff}
                        sleepDurationLabel={sleepDurationLabel}
                        onLongPress={() => handleItemLongPress(item)}
                      />
                    );
                  })}
              </View>
            );
          })
        )}
      </ScrollView>

      <FoodHistoryModal
        visible={!!selectedFoodModal}
        foodName={selectedFoodModal}
        groupedEntries={groupedEntries}
        todayStr={todayStr}
        cleanTime={cleanTime}
        currentTheme={currentTheme}
        onClose={() => setSelectedFoodModal(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 8, borderRadius: 12, marginBottom: 4, elevation: 2, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  dayGroupContainer: { marginBottom: 8 },
  dayHeaderRow: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6, borderWidth: 1, marginBottom: 4 },
  dayHeaderTitle: { fontWeight: '700' },
  dayStatText: { fontWeight: '700' },
  historyList: { flex: 1, marginTop: 2 },
  emptyText: { textAlign: 'center', marginTop: 15, fontSize: 13 },
});