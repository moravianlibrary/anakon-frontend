import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-special-keyboard',
  templateUrl: './special-keyboard.component.html',
  styleUrls: ['./special-keyboard.component.scss']
})
export class SpecialKeyboardComponent {
  @Input() characters: string[] = ['*', '"', '/', ';', '@', '#'];

  @Output() charSelected = new EventEmitter<string>();

  onKeyClick(char: string): void {
    this.charSelected.emit(char);
  }
}