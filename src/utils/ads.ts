import { Capacitor } from '@capacitor/core';
import { AdMob, RewardAdOptions, AdOptions } from '@capacitor-community/admob';

// Google's official Android Test Ad Unit IDs (safe for APK / debug testing)
const TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';
const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712';

const REWARDED_AD_ID = import.meta.env.VITE_ADMOB_REWARDED_ID || TEST_REWARDED_ID;
const INTERSTITIAL_AD_ID = import.meta.env.VITE_ADMOB_INTERSTITIAL_ID || TEST_INTERSTITIAL_ID;

let initialized = false;

export async function initAds(): Promise<void> {
  if (!Capacitor.isNativePlatform() || initialized) return;
  try {
    await AdMob.initialize({
      initializeForTesting: REWARDED_AD_ID === TEST_REWARDED_ID,
    });
    initialized = true;
  } catch {
    // Ignore on unsupported devices
  }
}

export async function showRewardedAd(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    return true; // Web fallback grants reward immediately
  }
  try {
    await initAds();
    const options: RewardAdOptions = {
      adId: REWARDED_AD_ID,
      isTesting: REWARDED_AD_ID === TEST_REWARDED_ID,
    };
    await AdMob.prepareRewardVideoAd(options);
    const reward = await AdMob.showRewardVideoAd();
    return Boolean(reward);
  } catch {
    return false;
  }
}

export async function maybeShowInterstitial(completedCount: number): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  // Show every 3 completed levels (skipping first 2)
  if (completedCount < 3 || completedCount % 3 !== 0) return;

  try {
    await initAds();
    const options: AdOptions = {
      adId: INTERSTITIAL_AD_ID,
      isTesting: INTERSTITIAL_AD_ID === TEST_INTERSTITIAL_ID,
    };
    await AdMob.prepareInterstitial(options);
    await AdMob.showInterstitial();
  } catch {
    // Fail silently so gameplay is never blocked
  }
}
