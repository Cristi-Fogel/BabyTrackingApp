import React, { useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Animated, Vibration } from 'react-native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';

const renderIconForType = (type, value) => {
  const cleanType = String(type || '').toLowerCase();
  const cleanValue = String(value || '').toLowerCase();

  if (cleanType === 'diaper' || cleanType === 'scutec' || cleanType === 'scutece') {
    return <Ionicons name="water-outline" size={17} color="#9B59B6" style={{ marginRight: 8 }} />;
  }
  if (cleanType === 'diversification' || cleanType === 'food' || cleanType === 'solid') {
    return <Ionicons name="nutrition-outline" size={17} color="#E67E22" style={{ marginRight: 8 }} />;
  }
  if (cleanValue.includes('sân') || cleanValue.includes('sâni') || cleanValue.includes('alăptare')) {
    return <Ionicons name="heart" size={17} color="#D81B60" style={{ marginRight: 8 }} />;
  }
  if (cleanType === 'milk' || cleanType === 'lapte') {
    return <FontAwesome5 name="wine-bottle" size={15} color="#D35400" style={{ marginRight: 8 }} />;
  }
  if (cleanType === 'growth' || cleanType === 'crestere') {
    return <MaterialCommunityIcons name="ruler" size={17} color="#27AE60" style={{ marginRight: 8 }} />;
  }
  if (cleanType === 'mama' || cleanType === 'alaptare') {
    return <Ionicons name="woman-outline" size={17} color="#D81B60" style={{ marginRight: 8 }} />;
  }
  return <Ionicons name="moon-outline" size={17} color="#2980B9" style={{ marginRight: 8 }} />;
};

export default React.memo(function HistoryEntryItem({
  item,
  formattedTime,
  currentTheme,
  dynamicFont,
  translateType,
  isSleep,
  isGrowth,
  heightDiff,
  weightDiff,
  sleepDurationLabel,
  onLongPress,
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(scaleAnim, {
      toValue: 0.97,
      duration: 150,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      useNativeDriver: true,
    }).start();
  };

  const handleLongPress = () => {
    Vibration.vibrate(15);
    handlePressOut();
    onLongPress?.();
  };
  const renderSleepDetails = (value, sleepItem) => {
    if (!value) {
      return (
        <Text style={[styles.historyValue, { color: currentTheme.tint, fontSize: dynamicFont.value }]}>
          -
        </Text>
      );
    }

    const isSleepingNow =
      value.toLowerCase().includes('adormit la') &&
      !value.toLowerCase().includes('trezit la') &&
      sleepItem?.displayPart === 'active';

    if (isSleepingNow) {
      return (
        <View style={styles.sleepDetailsContainer}>
          <Text style={[styles.sleepDetailTextActive, { color: '#2980B9', fontSize: dynamicFont.sub }]}>
            Doarme în curs...
          </Text>
        </View>
      );
    }

    const sleepMatch = value.match(/Adormit la\s+([\d:A-Za-z\s ]+?)(?=\s*-|\s*Trezit|$)/i);
    const wakeMatch = value.match(/Trezit la\s+([\d:A-Za-z\s ]+?)(?=\s*-|$)/i);

    const sleepTimeStr = sleepMatch ? sleepMatch[1].trim() : '';
    const wakeTimeStr = wakeMatch ? wakeMatch[1].trim() : '';

    if (sleepTimeStr || wakeTimeStr) {
      return (
        <View style={styles.sleepDetailsContainer}>
          {sleepTimeStr ? (
            <View style={styles.sleepDetailRow}>
              <Ionicons name="moon" size={12} color="#2980B9" style={{ marginRight: 3 }} />
              <Text style={[styles.sleepDetailTextSleep, { color: '#2980B9', fontSize: dynamicFont.sub }]}>
                {sleepTimeStr}
              </Text>
            </View>
          ) : null}
          {wakeTimeStr ? (
            <View style={[styles.sleepDetailRow, { marginTop: 2 }]}>
              <Ionicons name="sunny" size={12} color="#E67E22" style={{ marginRight: 3 }} />
              <Text style={[styles.sleepDetailTextWake, { color: '#E67E22', fontSize: dynamicFont.sub }]}>
                {wakeTimeStr}
              </Text>
            </View>
          ) : null}
        </View>
      );
    }

    return (
      <Text style={[styles.historyValue, { color: currentTheme.tint, fontSize: dynamicFont.value }]}>
        {value}
      </Text>
    );
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[
          styles.historyItemCard,
          { backgroundColor: currentTheme.cardBackground, borderColor: currentTheme.border },
        ]}
        activeOpacity={0.85}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onLongPress={handleLongPress}
      >
      <View style={[styles.row, { flex: 1, marginRight: 8 }]}>
        {renderIconForType(item?.type, item?.value)}
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Text style={[styles.historyType, { color: currentTheme.textMain, fontSize: dynamicFont.title }]}>
            {translateType(item?.type)}
          </Text>
          {isGrowth ? (
            <View style={{ marginTop: 1 }}>
              {heightDiff ? (
                <Text style={[styles.growthSubText, { fontSize: dynamicFont.sub }]}>
                  📏 {heightDiff}
                </Text>
              ) : null}
              {weightDiff ? (
                <Text style={[styles.growthSubText, { fontSize: dynamicFont.sub }]}>
                  ⚖️ {weightDiff}
                </Text>
              ) : null}
            </View>
          ) : (
            <Text style={[styles.historyDateTime, { color: currentTheme.textSub, fontSize: dynamicFont.sub }]}>
              {isSleep && sleepDurationLabel ? sleepDurationLabel : formattedTime}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.valueRightContainer}>
        {isSleep ? (
          renderSleepDetails(item?.value, item)
        ) : (
          <Text
            style={[
              styles.historyValue,
              { color: isGrowth ? '#27AE60' : currentTheme.tint, fontSize: dynamicFont.value },
            ]}
          >
            {item?.value ? item.value : '-'}
          </Text>
        )}
      </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  historyItemCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 4,
  },
  historyType: { fontWeight: '700', marginBottom: 0 },
  historyDateTime: { fontWeight: '500' },
  growthSubText: { fontWeight: '600', color: '#27AE60', marginTop: 1 },
  valueRightContainer: { alignItems: 'flex-end', justifyContent: 'center' },
  historyValue: { fontWeight: '700', textAlign: 'right' },
  sleepDetailsContainer: { alignItems: 'flex-end' },
  sleepDetailRow: { flexDirection: 'row', alignItems: 'center' },
  sleepDetailTextSleep: { fontWeight: '700' },
  sleepDetailTextWake: { fontWeight: '700' },
  sleepDetailTextActive: { fontWeight: '700', fontStyle: 'italic' },
});