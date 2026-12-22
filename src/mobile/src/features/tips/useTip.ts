// LEX-93: shows a tip the first time a screen opens.
// Usage on any screen:  const tip = useTip('reader');  ...  <TipModal tipId="reader" visible={tip.visible} onClose={tip.dismiss} />
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { hasSeenTip, markTipSeen, resetTips, type TipId } from './tips-store';

export function useTip(id: TipId) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    hasSeenTip(AsyncStorage, id).then((seen) => {
      if (active && !seen) setVisible(true);
    });
    return () => {
      active = false;
    };
  }, [id]);

  const dismiss = useCallback(() => {
    setVisible(false);
    markTipSeen(AsyncStorage, id).catch(() => {
      // If saving fails, the tip just shows once more next time.
    });
  }, [id]);

  return { visible, dismiss };
}

/** Used by "Show tips again" on the home screen. */
export function resetAllTips(): Promise<void> {
  return resetTips(AsyncStorage);
}
