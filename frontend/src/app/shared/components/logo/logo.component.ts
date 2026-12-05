import { Component } from '@angular/core';

/**
 * Logo "rolo futil": public/logo-rolo-futil.svg (para trocar a logo, troque o arquivo). O arquivo é usado como máscara: a cor vem de `color` (currentColor),
 * então a logo segue o tema claro/escuro. Os furos dos rolos são recortados no SVG
 * e mostram o fundo da página.
 */
@Component({
  selector: 'app-logo',
  standalone: true,
  template: '',
  host: { role: 'img', 'aria-label': 'rolo futil' },
  styles: [`
    :host {
      display: inline-block;
      height: 100%;
      aspect-ratio: 340 / 455;
      background-color: currentColor;
      mask: url('/logo-rolo-futil.svg') center / contain no-repeat;
      -webkit-mask: url('/logo-rolo-futil.svg') center / contain no-repeat;
    }
  `],
})
export class LogoComponent {}
