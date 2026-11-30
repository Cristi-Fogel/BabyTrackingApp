import React from 'react';
import { StyleSheet, View, TouchableOpacity } from 'react-native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';

export default function HistoryFilterBar({
  filterType,
  setFilterType,
  isDivEnabled,
  currentTheme,
}) {
  return (
    <View style={[styles.filterRowContainer, { borderBottomColor: currentTheme.border }]}>
      <TouchableOpacity
        style={[
          styles.filterIconChip,
          filterType === 'all' && styles.filterIconChipActive,
          { borderColor: currentTheme.border, backgroundColor: filterType === 'all' ? '#D35400' : currentTheme.inputBackground },
        ]}
        onPress={() => setFilterType('all')}
      >
        <Ionicons name="apps-outline" size={17} color={filterType === 'all' ? '#FFF' : currentTheme.textSub} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.filterIconChip,
          filterType === 'milk' && styles.filterIconChipActive,
          { borderColor: currentTheme.border, backgroundColor: filterType === 'milk' ? '#D35400' : currentTheme.inputBackground },
        ]}
        onPress={() => setFilterType('milk')}
      >
        <FontAwesome5 name="wine-bottle" size={15} color={filterType === 'milk' ? '#FFF' : '#D35400'} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.filterIconChip,
          filterType === 'sleep' && styles.filterIconChipActive,
          { borderColor: currentTheme.border, backgroundColor: filterType === 'sleep' ? '#D35400' : currentTheme.inputBackground },
        ]}
        onPress={() => setFilterType('sleep')}
      >
        <Ionicons name="moon-outline" size={17} color={filterType === 'sleep' ? '#FFF' : '#2980B9'} />
      </TouchableOpacity>

      {isDivEnabled && (
        <TouchableOpacity
          style={[
            styles.filterIconChip,
            filterType === 'diversification' && styles.filterIconChipActive,
            { borderColor: currentTheme.border, backgroundColor: filterType === 'diversification' ? '#D35400' : currentTheme.inputBackground },
          ]}
          onPress={() => setFilterType('diversification')}
        >
          <Ionicons name="nutrition-outline" size={17} color={filterType === 'diversification' ? '#FFF' : '#E67E22'} />
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={[
          styles.filterIconChip,
          filterType === 'growth' && styles.filterIconChipActive,
          { borderColor: currentTheme.border, backgroundColor: filterType === 'growth' ? '#D35400' : currentTheme.inputBackground },
        ]}
        onPress={() => setFilterType('growth')}
      >
        <MaterialCommunityIcons name="ruler" size={17} color={filterType === 'growth' ? '#FFF' : '#27AE60'} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.filterIconChip,
          filterType === 'mama' && styles.filterIconChipActive,
          { borderColor: currentTheme.border, backgroundColor: filterType === 'mama' ? '#D35400' : currentTheme.inputBackground },
        ]}
        onPress={() => setFilterType('mama')}
      >
        <Ionicons name="woman-outline" size={17} color={filterType === 'mama' ? '#FFF' : '#D81B60'} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  filterRowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 6,
    marginBottom: 6,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  filterIconChip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginHorizontal: 2,
  },
  filterIconChipActive: {
    borderColor: '#D35400',
  },
});