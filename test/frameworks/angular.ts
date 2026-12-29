// This smoke test bundles with bare esbuild, without the Angular linker.
import '@angular/compiler'
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  inject,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { linkControls } from 'playroom-theme/links'
import { definePicker, defineButton } from 'playroom-theme/elements'

definePicker()
defineButton()
@Component({
  selector: 'app-test',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<section data-playroom="garden">
    <pr-picker [options]="settings" (pr-change)="pick($event)">
      <button data-key="shell">Shell</button><button data-key="leaf">Leaf</button>
    </pr-picker>
    <select aria-label="Specimen">
      <option value="shell">Shell</option><option value="leaf">Leaf</option>
    </select>
    <span data-switches>{{ switches() }}</span>
    <pr-button tone="blue"><button (click)="count.set(0)">Reset count</button></pr-button>
    <output>{{ count() }}</output>
  </section>`,
})
export class TestComponent {
  // A non-default initial selection catches a silently ignored property binding.
  settings = { active: 1 }
  count = signal(0)
  switches = signal(0)
  root = inject(ElementRef<HTMLElement>).nativeElement
  life = new AbortController()
  ngAfterViewInit() {
    const picker = this.root.querySelector('pr-picker')!
    const menu = this.root.querySelector('select')!
    linkControls({ specimen: [picker, menu] }, {
      initial: { specimen: picker.querySelectorAll('button')[this.settings.active].dataset.key! },
      onChange: () => this.switches.update(n => n + 1),
      signal: this.life.signal,
    })
  }
  ngOnDestroy() { this.life.abort() }
  pick(event: Event) {
    this.count.set((event as CustomEvent).detail.value)
  }
}
bootstrapApplication(TestComponent, { providers: [provideZonelessChangeDetection()] })
