import { Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'app-text-input',
  templateUrl: './text-input.component.html',
  styleUrl: './text-input.component.scss'
})
export class TextInputComponent {
  @ViewChild('inputField', { static: true }) inputField!: ElementRef;

  @Input() id!: string;
  @Input() styleClass: string;
  @Input() inputTerm: string = '';

  @Input() disabled = false;
  @Input() useRegex = false;

  @Output() inputTermChange = new EventEmitter<string>();
  @Output() useRegexChange = new EventEmitter<boolean>();

  isFocused: boolean = false;

  constructor(private elementRef: ElementRef) { }

  onChangeInputModel(value: string): void {
    this.inputTerm = value;
    this.inputTermChange.emit(value);
  }

  onToggleUseRegex(): void {
    this.useRegex = !this.useRegex;
    this.useRegexChange.emit(this.useRegex);
  }

  onClickInput(e?: MouseEvent): void {
    const t = e?.target as HTMLElement | undefined;
    if (t && t.closest('.actions') && this.isFocused) return;

    this.focusInput();
  }

  private focusInput(): void {
    this.isFocused = true;
    setTimeout(() => {
      const el = this.inputField?.nativeElement;
      if (!el) return;
      el.focus();
    }, 0);
  }

  onCleanInput(): void {
    this.inputTerm = '';
    this.inputTermChange.emit('');

    this.focusInput();
  }

  onNativeFocus(): void {
    this.focusInput();
  }

  onNativeBlur(): void {
    this.blurInput();
  }


  private blurInput(): void {
    const el = this.inputField?.nativeElement as HTMLInputElement | undefined;
    el?.blur();
    this.isFocused = false;
  }


  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event): void {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);
    if (!clickedInside && this.isFocused && !(event.target as HTMLElement).closest('.input-trigger')) {
      this.isFocused = false;
    }
  }

  @HostListener('document:keydown.enter', ['$event'])
  onEnterKey(event: KeyboardEvent) {
    if (!this.isFocused) return;
    event.preventDefault();
    event.stopPropagation();
    this.blurInput();
  }



}
