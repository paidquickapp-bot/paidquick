// @polsia:user-owned — phone app detection (Capacitor user agent from mobile/capacitor.config.ts).
import { describe, expect, it } from 'vitest';
import { nativeAppPlatformFromUserAgent } from '@/lib/business/native-app';

describe('nativeAppPlatformFromUserAgent', () => {
  it('detects the iPhone and Android apps', () => {
    expect(
      nativeAppPlatformFromUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 PaidQuickApp/1.0 (ios)',
      ),
    ).toBe('ios');
    expect(
      nativeAppPlatformFromUserAgent(
        'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 PaidQuickApp/1.0 (android)',
      ),
    ).toBe('android');
  });

  it('treats normal browsers as the website', () => {
    expect(
      nativeAppPlatformFromUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      ),
    ).toBeNull();
  });
});
