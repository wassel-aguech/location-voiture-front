import { Directive, HostListener } from '@angular/core';
import { DEFAULT_VEHICLE_IMAGE } from '../vehicle/vehicle.models';

@Directive({
  selector: 'img[appImageFallback]',
  standalone: true
})
export class ImageFallbackDirective {
  @HostListener('error', ['$event'])
  onError(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (image.src !== DEFAULT_VEHICLE_IMAGE) {
      image.src = DEFAULT_VEHICLE_IMAGE;
    }
  }
}
