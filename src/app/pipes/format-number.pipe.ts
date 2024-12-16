import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'formatNumber'
})
export class FormatNumberPipe implements PipeTransform {

    transform(value: number | string): string {
        if (value === null || value === undefined) return '';

        const numberValue = typeof value === 'string' ? parseFloat(value) : value;

        if (isNaN(numberValue)) return value.toString();

        return numberValue.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    }
}
