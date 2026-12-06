import { registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { provideDesignSystemIcons } from './app/shared/components';

registerLocaleData(localeEsCo);

export default [provideDesignSystemIcons()];
