import { ENVIRONMENT_INITIALIZER, ApplicationConfig, inject } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { authInterceptor } from './auth/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withInMemoryScrolling({
        anchorScrolling: 'enabled',
        scrollPositionRestoration: 'enabled'
      })
    ),
    {
      provide: ENVIRONMENT_INITIALIZER,
      multi: true,
      useValue: () => {
        const scroller = inject(ViewportScroller);
        scroller.setOffset(() => {
          const header = typeof document !== 'undefined'
            ? document.querySelector<HTMLElement>('.site-header')
            : null;
          const headerHeight = header?.getBoundingClientRect().height ?? 76;
          return [0, headerHeight + 16];
        });
      }
    },
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideClientHydration()
  ]
};
