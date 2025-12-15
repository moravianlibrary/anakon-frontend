import { Component, OnInit } from '@angular/core';
import { StructuredDropdownGroup } from '../../models/structured-dropdown-group.model';

@Component({
  selector: 'app-style',
  templateUrl: './style.component.html',
  styleUrl: './style.component.scss'
})
export class StyleComponent implements OnInit {

  btnAccentIsRed = false;
  currentTab = 0;
  checkboxChecked = false;
  isCheckboxDisabled = false;
  checkbox2Checked = false;
  isCheckbox2Disabled = true;

  showDropdownButtonValue: "groupTitle" | "groupCode" | "groupBoth" | "itemTitle" | "itemCode" | "itemBoth" = 'groupTitle';

  isDropdownDisabled: boolean = true;

  testItems: StructuredDropdownGroup[] = [
    {
      groupTitle: 'Autor',
      groupCode: '100',
      iconLeft: 'folder',
      groupItems: [
        { title: 'Jméno', code: 'a', iconLeft: 'folder' },
        { title: 'datum', code: 'd', iconLeft: 'folder' },
        { title: 'Role', code: '4', iconLeft: 'folder' },
        { title: 'Číslo autority', code: '7', iconLeft: 'folder' }
      ]
    },
    {
      groupTitle: 'Vedlejší autor',
      groupCode: '700',
      iconLeft: 'settings',
      groupItems: [
        { title: 'jméno', code: 'a', iconLeft: 'folder' },
        { title: 'datum', code: 'd', iconLeft: 'folder' },
        { title: 'role', code: '4', iconLeft: 'folder' },
        { title: 'číslo autority', code: '7', iconLeft: 'folder' }
      ]
    }
  ];

  testItemsWithoutGroupTitle: StructuredDropdownGroup[] = [
    {
      groupItems: [
        { title: 'jméno', code: 'a', iconLeft: 'folder' },
        { title: 'datum', code: 'd', iconLeft: 'folder' },
        { title: 'role', code: '4', iconLeft: 'folder' },
        { title: 'číslo autority', code: '7', iconLeft: 'folder' }
      ]
    }
  ];

  ngOnInit(): void {
    // setTimeout(() => {
    //   this.showDropdownButtonValue = 'groupCode';
    //   console.log('changed');

    // }, 3000);

    // setTimeout(() => {
    //   this.isDropdownDisabled = false;
    //   console.log('changed');

    // }, 3000);
  }

  onDropdownSelect(dropdownId: string, event: any) {
    console.log(`Výběr v dropdownu ${dropdownId}:`, event);
  }



  onBtnAccentClick() {
    this.btnAccentIsRed = !this.btnAccentIsRed;
  }

  onTabClick(tabNumber: number) {
    this.currentTab = tabNumber;
  }


}
