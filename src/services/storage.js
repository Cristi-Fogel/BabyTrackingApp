import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ENTRIES: '@baby_tracker_entries',
  SHEET_URL: '@baby_tracker_sheet_url',
  BABY_NAME: '@baby_tracker_baby_name',
  DROPS_ENABLED: '@baby_tracker_drops_enabled',
};

// --- Local Storage (AsyncStorage) ---

export const getLocalEntries = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(KEYS.ENTRIES);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.error('Eroare la citirea datelor locale:', e);
    return [];
  }
};

export const saveLocalEntries = async (entries) => {
  try {
    const jsonValue = JSON.stringify(entries);
    await AsyncStorage.setItem(KEYS.ENTRIES, jsonValue);
  } catch (e) {
    console.error('Eroare la salvarea datelor locale:', e);
  }
};

export const getStoredSheetUrl = async () => {
  try {
    return await AsyncStorage.getItem(KEYS.SHEET_URL);
  } catch (e) {
    console.error('Eroare la preluarea URL-ului Sheet:', e);
    return null;
  }
};

export const saveSheetUrl = async (url) => {
  try {
    await AsyncStorage.setItem(KEYS.SHEET_URL, url);
  } catch (e) {
    console.error('Eroare la salvarea URL-ului Sheet:', e);
  }
};

export const getBabyName = async () => {
  try {
    return await AsyncStorage.getItem(KEYS.BABY_NAME);
  } catch (e) {
    console.error('Eroare la citirea numelui bebelușului:', e);
    return 'Bebelușul';
  }
};

export const saveBabyName = async (name) => {
  try {
    await AsyncStorage.setItem(KEYS.BABY_NAME, name);
  } catch (e) {
    console.error('Eroare la salvarea numelui bebelușului:', e);
  }
};

export const getDropsEnabled = async () => {
  try {
    const val = await AsyncStorage.getItem(KEYS.DROPS_ENABLED);
    return val !== null ? JSON.parse(val) : false;
  } catch (e) {
    console.error('Eroare la citirea setării pentru picături:', e);
    return false;
  }
};

export const saveDropsEnabled = async (enabled) => {
  try {
    await AsyncStorage.setItem(KEYS.DROPS_ENABLED, JSON.stringify(enabled));
  } catch (e) {
    console.error('Eroare la salvarea setării pentru picături:', e);
  }
};

// --- Google Sheets Network Sync ---

const fetchWithTimeout = async (url, options = {}, timeoutMs = 10000) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
};

export const fetchFromSheet = async (url) => {
  if (!url) return [];
  try {
    const response = await fetchWithTimeout(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      redirect: 'follow',
    });

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('text/html')) {
      console.log('Info: Google Sheet a returnat HTML (posibil eroare de deployment/permisiuni). Folosim datele locale.');
      return [];
    }

    const text = await response.text();
    if (!text || text.trim() === '') return [];

    const json = JSON.parse(text);
    return Array.isArray(json) ? json : [];
  } catch (error) {
    console.log('Sincronizare Sheet indisponibilă (offline sau eroare format):', error.message);
    return [];
  }
};

export const sendToSheet = async (url, data) => {
  if (!url) return;
  try {
    const nowString = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const payload = {
      id: String(data.id || '').replace(/^'/, '').trim(),
      date: data.date || '',
      time: data.time || '',
      type: data.type || '',
      value: data.value !== undefined ? String(data.value) : '',
      amount: data.amount !== undefined ? String(data.amount) : '',
      fullDateTime: data.fullDateTime || nowString,
      drops: data.drops !== undefined ? Number(data.drops) : 0,
    };

    const response = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('text/html')) {
      console.log('Info: Răspuns HTML primit la POST în Sheet.');
      return { status: 'ok' };
    }

    const text = await response.text();
    return text ? JSON.parse(text) : { status: 'ok' };
  } catch (error) {
    console.log('Eroare trimitere în Sheet (se va sincroniza local):', error.message);
    return null;
  }
};


// --- HELPERE GENERICE PENTRU EDITARE ȘI ȘTERGERE ---

export const deleteEntryById = async (itemId, currentEntries, sheetUrl) => {
  try {
    const cleanId = String(itemId).replace(/^'/, '').trim();

    const targetItem = (currentEntries || []).find(
      (item) => String(item?.id || '').replace(/^'/, '').trim() === cleanId
    );

    const updatedEntries = (currentEntries || []).filter(
      (item) => String(item?.id || '').replace(/^'/, '').trim() !== cleanId
    );
    await saveLocalEntries(updatedEntries);

    const forcedOffline = await getForceOffline();
    if (sheetUrl && !forcedOffline) {
      const deletionPayload = {
        id: cleanId,
        date: targetItem?.date || '',
        time: targetItem?.time || '',
        type: targetItem?.type || '',
        value: '',
        fullDateTime: targetItem?.fullDateTime || '',
      };

      await sendToSheet(sheetUrl, deletionPayload);
    }

    return updatedEntries;
  } catch (e) {
    console.error('Eroare la ștergerea înregistrării:', e);
    return currentEntries;
  }
};

export const updateEntryValue = async (itemToEdit, newValue, currentEntries, sheetUrl) => {
  if (!itemToEdit) return currentEntries;

  const cleanTargetId = String(itemToEdit.id || '').replace(/^'/, '').trim();
  const nowString = new Date().toISOString().replace('T', ' ').substring(0, 19);

  const updatedEntry = {
    ...itemToEdit,
    id: cleanTargetId,
    value: newValue,
    fullDateTime: nowString,
  };

  const updatedEntries = currentEntries.map((item) => {
    const cleanId = String(item.id || '').replace(/^'/, '').trim();
    return cleanId === cleanTargetId ? updatedEntry : item;
  });

  await saveLocalEntries(updatedEntries);

  const forceOffline = await getForceOffline();
  if (sheetUrl && !forceOffline) {
    sendToSheet(sheetUrl, updatedEntry).catch((err) => {
      console.log('Eroare la salvarea modificării în fundal:', err);
    });
  }

  return updatedEntries;
};


// --- Setări Extinse (Offline & Theme) ---

export const getForceOffline = async () => {
  try {
    const val = await AsyncStorage.getItem('@baby_tracker_force_offline');
    return val !== null ? JSON.parse(val) : false;
  } catch (e) {
    console.error('Eroare la citirea setării force_offline:', e);
    return false;
  }
};

export const saveForceOffline = async (enabled) => {
  try {
    await AsyncStorage.setItem('@baby_tracker_force_offline', JSON.stringify(enabled));
  } catch (e) {
    console.error('Eroare la salvarea setării force_offline:', e);
  }
};

export const getTheme = async () => {
  try {
    const val = await AsyncStorage.getItem('@baby_tracker_theme');
    return val || 'default';
  } catch (e) {
    console.error('Eroare la citirea temei:', e);
    return 'default';
  }
};

export const saveTheme = async (theme) => {
  try {
    await AsyncStorage.setItem('@baby_tracker_theme', theme);
  } catch (e) {
    console.error('Eroare la salvarea temei:', e);
  }
};

const LANGUAGE_KEY = '@baby_tracker_language';

export async function getLanguage() {
  try {
    const lang = await AsyncStorage.getItem(LANGUAGE_KEY);
    return lang || 'ro';
  } catch (e) {
    return 'ro';
  }
}

export async function saveLanguage(lang) {
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  } catch (e) {
    console.error('Eroare la salvarea limbii:', e);
  }
}

const FONT_SIZE_KEY = '@baby_track_font_size';

export const saveFontSize = async (size) => {
  try {
    await AsyncStorage.setItem(FONT_SIZE_KEY, size);
  } catch (e) {
    console.error('Eroare la salvarea dimensiunii fontului:', e);
  }
};

export const getFontSize = async () => {
  try {
    const size = await AsyncStorage.getItem(FONT_SIZE_KEY);
    return size || 'normal';
  } catch (e) {
    console.error('Eroare la citirea dimensiunii fontului:', e);
    return 'normal';
  }
};

export const getLastEventsDefault = async () => {
  try {
    const value = await AsyncStorage.getItem('@BabyTrack_lastEventsDefault');
    return value !== null ? JSON.parse(value) : true;
  } catch (e) {
    return true;
  }
};

export const saveLastEventsDefault = async (value) => {
  try {
    await AsyncStorage.setItem('@BabyTrack_lastEventsDefault', JSON.stringify(value));
  } catch (e) {
    console.error(e);
  }
};

export const getStatsDefault = async () => {
  try {
    const value = await AsyncStorage.getItem('@BabyTrack_statsDefault');
    return value !== null ? JSON.parse(value) : false;
  } catch (e) {
    return false;
  }
};

export const saveStatsDefault = async (value) => {
  try {
    await AsyncStorage.setItem('@BabyTrack_statsDefault', JSON.stringify(value));
  } catch (e) {
    console.error(e);
  }
};

export const getBabyBirthDate = async () => {
  try {
    return await AsyncStorage.getItem('@baby_birth_date');
  } catch (e) {
    console.error('Eroare la citirea datei de naștere:', e);
    return null;
  }
};

export const saveBabyBirthDate = async (dateStr) => {
  try {
    await AsyncStorage.setItem('@baby_birth_date', dateStr);
  } catch (e) {
    console.error('Eroare la salvarea datei de naștere:', e);
  }
};

export const syncBabySettingsToSheet = async (sheetUrl, babyName, birthDate) => {
  const forcedOffline = await getForceOffline();
  if (forcedOffline || !sheetUrl) return;

  try {
    const payload = {
      type: 'settings',
      babyName: babyName || '',
      babyBirthDate: birthDate || '',
      timestamp: new Date().toISOString(),
    };

    await fetch(sheetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.log('Eroare la sincronizarea setărilor în Sheet:', err);
  }
};

// --- Pentru diversificare (Setat pe false implicit) ---
export const getDiversificationEnabled = async () => {
  try {
    const val = await AsyncStorage.getItem('@diversification_enabled');
    return val !== null ? JSON.parse(val) : false; // 👈 Implicit dezactivat (false)
  } catch (e) {
    console.error('Eroare la citirea setării de diversificare:', e);
    return false;
  }
};

export const saveDiversificationEnabled = async (isEnabled) => {
  try {
    await AsyncStorage.setItem('@diversification_enabled', JSON.stringify(isEnabled));
  } catch (e) {
    console.error('Eroare la salvarea setării de diversificare:', e);
  }
};