import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import { AdministradorApiService } from '../../../../core/api/administrador-api.service';
import {
  DEFAULT_HOME_BANNER,
  HOME_BANNER_SETTING_KEY,
  parseHomeBannerSettings,
  type HomeBannerSettings,
} from '../../../../core/config/home-banner.models';

interface AdminSetting {
  key: string;
  value: string | null;
}

@Injectable({ providedIn: 'root' })
export class HomeBannerAdminService {
  private readonly api = inject(ApiService);
  private readonly adminApi = inject(AdministradorApiService);

  cargar(): Observable<HomeBannerSettings> {
    return this.api.get<AdminSetting[]>('/admin/settings').pipe(
      map((settings) => {
        const bannerSetting = settings.find((setting) => setting.key === HOME_BANNER_SETTING_KEY);
        return parseHomeBannerSettings(bannerSetting?.value ?? null) ?? DEFAULT_HOME_BANNER;
      }),
    );
  }

  guardar(settings: HomeBannerSettings): Observable<{ updated: boolean }> {
    return this.adminApi.put('/admin/settings', {
      key: HOME_BANNER_SETTING_KEY,
      value: JSON.stringify(settings),
      description: 'Banner de temporada de la página de inicio',
    });
  }
}
