import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiService } from '../../../../core/api/api.service';
import {
  HOME_BANNER_SETTING_KEY,
  parseHomeBannerSettings,
  type HomeBannerSettings,
} from '../../../../core/config/home-banner.models';

@Injectable({ providedIn: 'root' })
export class HomeBannerService {
  private readonly api = inject(ApiService);

  cargar(): Observable<HomeBannerSettings | null> {
    return this.api.get<Record<string, string | null>>('/config').pipe(
      map((settings) => parseHomeBannerSettings(settings[HOME_BANNER_SETTING_KEY] ?? null)),
    );
  }
}
