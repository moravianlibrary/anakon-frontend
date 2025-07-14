import { Component } from '@angular/core';

@Component({
  selector: 'app-style',
  templateUrl: './style.component.html',
  styleUrl: './style.component.scss'
})
export class StyleComponent {

  btnAccentIsRed = false;
  currentTab = 0;
  checkboxChecked = false;
  isCheckboxDisabled = false;
  checkbox2Checked = false;
  isCheckbox2Disabled = true;


  onBtnAccentClick() {
    this.btnAccentIsRed = !this.btnAccentIsRed;
  }

  onTabClick(tabNumber: number) {
    this.currentTab = tabNumber;
  }


}
