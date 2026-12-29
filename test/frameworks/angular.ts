// This smoke test bundles with bare esbuild, without the Angular linker.
import '@angular/compiler'
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { definePicker, defineButton } from 'playroom-theme/elements'

definePicker()
defineButton()
@Component({
  selector: 'app-test',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<section data-playroom="garden">
    <pr-picker [options]="settings" (pr-change)="pick($event)">
      <button>Shell</button><button>Leaf</button>
    </pr-picker>
    <pr-button tone="blue"><button (click)="count.set(0)">Reset count</button></pr-button>
    <output>{{ count() }}</output>
  </section>`,
})
export class TestComponent {
  // A non-default initial selection catches a silently ignored property binding.
  settings = { active: 1 }
  count = signal(0)
  pick(event: Event) {
    this.count.set((event as CustomEvent).detail.value)
  }
}
bootstrapApplication(TestComponent, { providers: [provideZonelessChangeDetection()] })
