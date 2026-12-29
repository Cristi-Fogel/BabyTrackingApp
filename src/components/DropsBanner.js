import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ImageBackground } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function DropsBanner({ babyName, t, onAdminister }) {
  return (
    <View style={styles.dropsCard}>
      <ImageBackground
        source={require('../../assets/bear-drops.jpg')}
        style={styles.bgImage}
        imageStyle={styles.bgImageStyle}
      >
        <View style={styles.overlay}>
          <View style={styles.mainRow}>
            <View style={{ flex: 1, marginRight: 10, justifyContent: 'center' }}>
              <Text style={styles.dropsTitle}>{t.dropsTitle}</Text>
              <Text style={styles.dropsSub}>{t.dropsSub(babyName)}</Text>
            </View>

            <TouchableOpacity style={styles.dropsBtn} onPress={onAdminister}>
              <Ionicons name="checkmark-circle-outline" size={16} color="#27AE60" style={{ marginRight: 4 }} />
              <Text style={styles.dropsBtnText}>{t.dropsBtn}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  dropsCard: { borderRadius: 10, marginBottom: 4, elevation: 1, overflow: 'hidden' },
  bgImage: { width: '100%' },
  bgImageStyle: { borderRadius: 10, resizeMode: 'cover', transform: [{ scaleX: -1 }] },
  overlay: { backgroundColor: 'rgba(20, 90, 50, 0.45)', paddingVertical: 17, paddingHorizontal: 8 },
  mainRow: { flexDirection: 'row', alignItems: 'stretch', justifyContent: 'space-between' },
  dropsTitle: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 15,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  dropsSub: {
    color: '#E8F8F5',
    fontSize: 12,
    marginTop: 1,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  dropsBtn: {
    backgroundColor: '#FFF',
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch' // Ia toată înălțimea cardului pe verticală
  },
  dropsBtnText: { color: '#27AE60', fontWeight: 'bold', fontSize: 11 },
});