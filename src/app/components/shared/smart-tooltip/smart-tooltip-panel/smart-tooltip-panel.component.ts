import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-smart-tooltip-panel',
  template: `<div class="smart-tooltip-content">{{ text }}</div>`,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SmartTooltipPanelComponent {
  @Input() text = '';
}
