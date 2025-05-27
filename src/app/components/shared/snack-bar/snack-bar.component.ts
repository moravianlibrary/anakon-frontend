import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-snack-bar',
  templateUrl: './snack-bar.component.html',
  styleUrl: './snack-bar.component.scss'
})
export class SnackBarComponent {

  @Input() isVisible = false;
  @Input() message: string = '';
  @Input() status: 'info' | 'success' | 'error' = 'info';
  @Output() close = new EventEmitter<void>();

  onCloseSnackbar() {
    this.isVisible = false;
    this.close.emit();
  }
}