import { Component } from '@angular/core';

interface ContactLink {
  label: string;
  href: string;
}

const LINKEDIN_URL = 'https://www.linkedin.com/in/amonlemes';

@Component({
  selector: 'app-about',
  standalone: true,
  template: `
    <article class="about">
      <img class="about-photo" src="/aboutme.jpg" alt="Amon rindo, com fone de ouvido no pescoço" width="800" height="800" />

      <div class="about-text">
        <h3 class="about-title">Sobre mim</h3>

        <p>
          Oi! Sou o Amon, dev em Itajubá-MG e estudante de Sistemas de Informação na UNIFEI.
          No dia a dia mexo com dados, mapas e rastreamento de veículos, e ando cada vez mais
          apaixonado por backend e arquitetura de sistemas.
        </p>
        <p>
          Fora do código, sou movido a café e tenho um gosto peculiar por mapas. E cinema, claro: qualquer gênero, qualquer época,
          do clássico ao filme trash que a gente ama mesmo assim.
        </p>
        <p>
          O rolo futil é o lugar onde vou dar voz pras minhas resenhas e pra minha visão sobre cinema,
          com toda a (limitada) propriedade que me cabe.
        </p>
        <p class="about-ps">
          P.S.: é "futil" sem acento mesmo. No logo ficou mais bonito assim.
        </p>

        <ul class="about-links">
          @for (link of links; track link.href) {
            <li>
              <a [href]="link.href" target="_blank" rel="noopener noreferrer">{{ link.label }}</a>
            </li>
          }
        </ul>
      </div>
    </article>
  `,
  styles: [`
    .about {
      display: grid;
      grid-template-columns: minmax(0, 28rem) minmax(0, 1fr);
      gap: 4rem;
      align-items: center;
      max-width: 88rem;
      margin: 0 auto;
      padding: 2rem 0 4rem;
    }
    .about-photo {
      width: 100%;
      height: auto;
      aspect-ratio: 1;
      object-fit: cover;
      border-radius: 50%;
      border: 1px solid var(--bg-tertiary);
    }
    .about-title { margin-bottom: 2rem; }
    .about .about-ps { color: var(--color-muted); font-size: 0.9em; font-style: italic; }
    .about p { line-height: 1.8; margin-bottom: 1.6rem; }
    .about-links {
      list-style: none;
      display: flex;
      flex-wrap: wrap;
      gap: 2.4rem;
      margin: 2.4rem 0 0;
      padding-top: 2rem;
      border-top: 1px solid var(--bg-tertiary);
    }
    .about-links li { margin: 0; }

    @media (max-width: 750px) {
      .about { grid-template-columns: 1fr; gap: 2.4rem; justify-items: center; }
      .about-photo { max-width: 20rem; }
      .about-text { width: 100%; }
    }
  `]
})
export class AboutComponent {
  protected readonly links: ContactLink[] = [
    { label: 'GitHub', href: 'https://github.com/amonlsantos' },
    { label: 'LinkedIn', href: LINKEDIN_URL },
    { label: 'Email', href: 'mailto:amonlsantos.cp@gmail.com' },
  ].filter(link => link.href);
}
