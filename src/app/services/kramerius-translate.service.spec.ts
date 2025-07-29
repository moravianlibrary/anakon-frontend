import { TestBed } from '@angular/core/testing';

import { KrameriusTranslateService } from './kramerius-translate.service';

describe('KrameriusTranslateService', () => {
  let service: KrameriusTranslateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(KrameriusTranslateService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
