import { describe, expect, it } from 'vitest';
import { DEFAULT_HOME_BANNER, parseHomeBannerSettings } from './home-banner.models';

describe('parseHomeBannerSettings', () => {
  it('accepts a banner that intentionally has no visible content', () => {
    const imageOnlyBanner = {
      ...DEFAULT_HOME_BANNER,
      show_content: false,
      title: '',
      description: '',
    };

    expect(parseHomeBannerSettings(JSON.stringify(imageOnlyBanner))).toEqual(imageOnlyBanner);
  });

  it('rejects image URLs that are not hosted by Cloudinary', () => {
    const invalidBanner = {
      ...DEFAULT_HOME_BANNER,
      image_url: 'https://example.com/image.jpg',
    };

    expect(() => parseHomeBannerSettings(JSON.stringify(invalidBanner))).toThrow(
      'La configuración del banner contiene campos no válidos.',
    );
  });
});
