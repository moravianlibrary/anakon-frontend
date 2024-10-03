import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'highlight'
})
export class HighlightPipe implements PipeTransform {
  transform(value: string, args: string): string {
    if (!args) { return value; }

    const re = new RegExp(args, 'gi');
    const lowercaseValue = value.toLowerCase();
    const lowercaseArgs = args.toLowerCase();
    const match = lowercaseValue.match(re);

    if (!match) { return value; }

    return value.replace(new RegExp(match[0], 'gi'), (matchedText) => {
      return `<span class="highlight">${matchedText}</span>`;
    });
  }
}
