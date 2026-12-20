export interface HomeBannerSettings {
  image_url: string;
  image_alt: string;
  show_content: boolean;
  title: string;
  description: string;
}

export const HOME_BANNER_SETTING_KEY = 'home_banner';

export const DEFAULT_HOME_BANNER: HomeBannerSettings = {
  image_url:
    'https://res.cloudinary.com/mmmlbu8v/image/upload/v1797046159/Papeler%C3%ADa_creativa_en_tonos_lavanda.png',
  image_alt: 'Papelería creativa y personalizada de Design Lila',
  show_content: true,
  title: 'Papelería creativa y personalizada para momentos especiales',
  description:
    'Descubre agendas, artículos de papelería, detalles personalizados y regalos únicos diseñados para inspirar tu creatividad y hacer especial cada ocasión.',
};

export function parseHomeBannerSettings(value: string | null): HomeBannerSettings | null {
  if (value === null || value === '') {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error('La configuración del banner no contiene un JSON válido.');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('La configuración del banner tiene un formato no válido.');
  }

  const settings = parsed as Record<string, unknown>;
  if (
    typeof settings['image_url'] !== 'string' ||
    !isCloudinaryImageUrl(settings['image_url']) ||
    typeof settings['image_alt'] !== 'string' ||
    settings['image_alt'].length > 250 ||
    typeof settings['show_content'] !== 'boolean' ||
    typeof settings['title'] !== 'string' ||
    settings['title'].length > 180 ||
    typeof settings['description'] !== 'string' ||
    settings['description'].length > 600
  ) {
    throw new Error('La configuración del banner contiene campos no válidos.');
  }

  return {
    image_url: settings['image_url'],
    image_alt: settings['image_alt'],
    show_content: settings['show_content'],
    title: settings['title'],
    description: settings['description'],
  };
}

function isCloudinaryImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'res.cloudinary.com' &&
      url.pathname.includes('/image/upload/')
    );
  } catch {
    return false;
  }
}
