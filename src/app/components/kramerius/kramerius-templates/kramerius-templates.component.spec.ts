import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KrameriusTemplatesComponent } from './kramerius-templates.component';

describe('KrameriusTemplatesComponent', () => {
  let component: KrameriusTemplatesComponent;
  let fixture: ComponentFixture<KrameriusTemplatesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [KrameriusTemplatesComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(KrameriusTemplatesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
