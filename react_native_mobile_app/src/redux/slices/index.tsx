import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { 
  persistStore, 
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import { MMKVLoader } from 'react-native-mmkv';
import { createTransform } from 'redux-persist';
import CryptoJS from 'crypto-js';

import { api } from '../api/baseApi';
import authSlice from '../slices/authSlice';
import todosSlice from '../slices/todosSlice';
import notesSlice from '../slices/notesSlice';
import settingsSlice from '../slices/settingsSlice';
import syncSlice from '../slices/syncSlice';
import { offlineMiddleware } from '../middleware/offlineMiddleware';
import { syncMiddleware } from '../middleware/syncMiddleware';

// Initialize MMKV storage
const mmkvStorage = new MMKVLoader().withInstanceID('productivity-suite').initialize();

// Encryption transform for sensitive data
const encryptTransform = createTransform(
  (inboundState: any, key: string) => {
    if (key === 'auth') {
      return CryptoJS.AES.encrypt(JSON.stringify(inboundState), 'SECRET_KEY').toString();
    }
    return inboundState;
  },
  (outboundState: any, key: string) => {
    if (key === 'auth') {
      try {
        const bytes = CryptoJS.AES.decrypt(outboundState, 'SECRET_KEY');
        return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
      } catch {
        return outboundState;
      }
    }
    return outboundState;
  }
);

// MMKV Redux Persist Storage
const storage = {
  setItem: (key: string, value: string) => {
    mmkvStorage.setString(key, value);
    return Promise.resolve(true);
  },
  getItem: (key: string) => {
    const value = mmkvStorage.getString(key);
    return Promise.resolve(value);
  },
  removeItem: (key: string) => {
    mmkvStorage.delete(key);
    return Promise.resolve();
  },
};

const rootReducer = combineReducers({
  [api.reducerPath]: api.reducer,
  auth: authSlice,
  todos: todosSlice,
  notes: notesSlice,
  settings: settingsSlice,
  sync: syncSlice,
});

const persistConfig = {
  key: 'root',
  storage,
  whitelist: ['auth', 'settings', 'todos', 'notes'],
  transforms: [encryptTransform],
  version: 1,
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
        ignoredActionsPaths: ['meta.arg', 'payload.timestamp'],
        ignoredPaths: ['items.dates'],
      },
    })
    .concat(api.middleware)
    .concat(offlineMiddleware)
    .concat(syncMiddleware),
  devTools: __DEV__,
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Reset store (useful for logout)
export const resetStore = () => {
  persistor.purge();
  return store.dispatch({ type: 'RESET_STORE' });
};