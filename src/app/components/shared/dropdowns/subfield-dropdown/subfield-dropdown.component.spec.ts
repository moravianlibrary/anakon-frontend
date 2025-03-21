import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubfieldDropdownComponent } from './subfield-dropdown.component';

describe('SubfieldDropdownComponent', () => {
  let component: SubfieldDropdownComponent;
  let fixture: ComponentFixture<SubfieldDropdownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SubfieldDropdownComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SubfieldDropdownComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
