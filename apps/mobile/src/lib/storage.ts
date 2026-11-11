import AsyncStorage from "@react-native-async-storage/async-storage";
import type { KeyValueStore } from "@movesbook/data";

/**
 * Platform adapter. The data package only knows the port, so this file is the
 * single place that knows the book lives in AsyncStorage today.
 */
export const asyncStorageAdapter: KeyValueStore = {
  read: (key) => AsyncStorage.getItem(key),
  write: (key, value) => AsyncStorage.setItem(key, value),
  remove: (key) => AsyncStorage.removeItem(key),
};
