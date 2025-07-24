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
        { groupItemTitle: 'Jméno', groupItemCode: 'a', iconLeft: 'folder' },
        { groupItemTitle: 'datum', groupItemCode: 'd', iconLeft: 'folder' },
        { groupItemTitle: 'Role', groupItemCode: '4', iconLeft: 'folder' },
        { groupItemTitle: 'Číslo autority', groupItemCode: '7', iconLeft: 'folder' }
      ]
    },
    {
      groupTitle: 'Vedlejší autor',
      groupCode: '700',
      iconLeft: 'settings',
      groupItems: [
        { groupItemTitle: 'jméno', groupItemCode: 'a', iconLeft: 'folder' },
        { groupItemTitle: 'datum', groupItemCode: 'd', iconLeft: 'folder' },
        { groupItemTitle: 'role', groupItemCode: '4', iconLeft: 'folder' },
        { groupItemTitle: 'číslo autority', groupItemCode: '7', iconLeft: 'folder' }
      ]
    }
  ];

  testItemsWithoutGroupTitle: StructuredDropdownGroup[] = [
    {
      groupItems: [
        { groupItemTitle: 'jméno', groupItemCode: 'a', iconLeft: 'folder' },
        { groupItemTitle: 'datum', groupItemCode: 'd', iconLeft: 'folder' },
        { groupItemTitle: 'role', groupItemCode: '4', iconLeft: 'folder' },
        { groupItemTitle: 'číslo autority', groupItemCode: '7', iconLeft: 'folder' }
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
