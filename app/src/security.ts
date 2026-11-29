import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import { uid } from './util';

export async function pinHash(pin: string, salt: string) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salt + '|' + pin);
}
export const newSalt = () => uid() + uid();

export async function bioAvailable() {
  try { return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync()); } catch { return false; }
}
export async function bioUnlock() {
  try {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Sblocca GymFlow', cancelLabel: 'Usa il PIN', disableDeviceFallback: true });
    return r.success;
  } catch { return false; }
}
