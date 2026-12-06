import { VERSION as angularCompilerVersion } from '@angular/compiler';

if (!angularCompilerVersion.full) {
  throw new Error('The Angular compiler must be available in the test environment.');
}
