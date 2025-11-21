import { Directive, ElementRef, HostListener, Input, OnDestroy, ViewContainerRef } from '@angular/core';
import { Overlay, OverlayRef, OverlayPositionBuilder, ConnectedPosition } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { SmartTooltipPanelComponent } from './smart-tooltip-panel/smart-tooltip-panel.component';

@Directive({
  selector: '[appSmartTooltip]'
})
export class SmartTooltipDirective implements OnDestroy {
  private overlayRef?: OverlayRef;

  @Input('appSmartTooltip') text: string | null = null;

  @Input() smartTooltipWrap: 'auto' | 'hard' | 'soft' | 'nowrap' = 'auto';

  @Input() smartTooltipMinWidth: number | null = null;


  constructor(
    private overlay: Overlay,
    private vcr: ViewContainerRef,
    private host: ElementRef<HTMLElement>,
    private positionBuilder: OverlayPositionBuilder
  ) { }

  @HostListener('mouseenter')
  show(): void {
    const t = (this.text ?? '').trim();
    if (!t || this.overlayRef) return;

    const el = this.host.nativeElement;

    const hostRect = el.getBoundingClientRect();
    const positions: ConnectedPosition[] = [
      { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 12 },
      { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -12 },
    ];

    const positionStrategy = this.positionBuilder
      .flexibleConnectedTo(el)
      .withPositions(positions)
      .withFlexibleDimensions(false)
      .withPush(true);

    const wrapClass =
      this.smartTooltipWrap === 'hard' ? 'stp-hard' :
        this.smartTooltipWrap === 'soft' ? 'stp-soft' :
          this.smartTooltipWrap === 'nowrap' ? 'stp-nowrap' :
            'stp-auto';

    this.overlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      hasBackdrop: false,
      panelClass: ['smart-tooltip-panel', wrapClass],
      width: hostRect.width + 24,
      minWidth: this.smartTooltipMinWidth ?? undefined
    });

    const portal = new ComponentPortal(SmartTooltipPanelComponent, this.vcr);
    const ref = this.overlayRef.attach(portal);
    ref.instance.text = t;
    ref.changeDetectorRef.detectChanges();
  }

  @HostListener('mouseleave')
  @HostListener('mousedown')
  hide(): void {
    this.overlayRef?.dispose();
    this.overlayRef = undefined;
  }

  ngOnDestroy(): void {
    this.hide();
  }
}
