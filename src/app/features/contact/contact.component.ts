import { Component, afterNextRender, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';
import { LanguageService } from '../../core/services/language.service';

interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const EMPTY: ContactForm = { name: '', email: '', subject: '', message: '' };
const ENDPOINT = `${environment.wordpressApiUrl.replace('/wp/v2', '')}/hackeruna/v1/contact`;
const RECAPTCHA_TIMEOUT_MS = 15_000;

@Component({
  selector: 'app-contact',
  imports: [FormsModule, RouterLink, TranslocoDirective],
  template: `
    <section class="w entrada cierre" *transloco="let t"><div class="g12">
      <div class="c5 pila">
        <h1 class="t0">{{ t('contact.title') }}</h1>
        <p class="dek">{{ t('contact.dek') }}</p>
        <p>{{ t('contact.byEmail') }}<br><a class="t2 enlace" href="mailto:j&#64;hackeruna.com" style="display: inline-block; padding-block: 8px">j&#64;hackeruna.com</a></p>
      </div>
      <form class="c7" style="display: grid; gap: 22px" novalidate (ngSubmit)="onSubmit()">
        <fieldset>
          <legend>{{ t('contact.about') }}</legend>
          <div class="chips">
            @for (topic of topics; track topic) {
              @let label = t('contact.topics.' + topic);
              <span>
                <input class="chip-radio" type="radio" name="subject" [id]="'tema-' + topic" [value]="label" [checked]="formData().subject === label" (change)="update('subject', label)">
                <label class="chip" [for]="'tema-' + topic">{{ label }}</label>
              </span>
            }
          </div>
        </fieldset>
        <label class="campo">{{ t('contact.name') }}<input name="name" type="text" autocomplete="name" required [ngModel]="formData().name" (ngModelChange)="update('name', $event)"></label>
        <label class="campo">{{ t('contact.email') }}<input name="email" type="email" autocomplete="email" required [ngModel]="formData().email" (ngModelChange)="update('email', $event)"></label>
        <label class="campo">{{ t('contact.message') }}<textarea name="message" rows="6" required [ngModel]="formData().message" (ngModelChange)="update('message', $event)"></textarea></label>
        <div role="status">
          @if (successMessage()) { <p class="aviso">{{ successMessage() }}</p> }
          @if (errorMessage()) { <p class="aviso mal">{{ errorMessage() }}</p> }
        </div>
        <div><button class="bt" type="submit" [disabled]="loading()">{{ t(loading() ? 'contact.sending' : 'contact.send') }}</button></div>
        <p class="gris" style="font-size: 15px">{{ t('contact.privacyNote') }} <a class="enlace" [routerLink]="['/', lang(), 'privacy']">{{ t('footer.privacy') }}</a></p>
      </form>
    </div></section>
  `
})
export class ContactComponent {
  private http = inject(HttpClient);
  private analytics = inject(GoogleAnalyticsService);
  private transloco = inject(TranslocoService);
  protected lang = inject(LanguageService).currentLang;
  protected topics = ['project', 'article', 'other'];

  formData = signal<ContactForm>({ ...EMPTY });
  loading = signal(false);
  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  constructor() {
    const topic = inject(ActivatedRoute).snapshot.queryParamMap.get('topic');
    afterNextRender(() => {
      if (topic && this.topics.includes(topic)) this.update('subject', this.text(`topics.${topic}`));
      this.loadRecaptcha();
    });
  }

  update(field: keyof ContactForm, value: string): void {
    this.formData.update(data => ({ ...data, [field]: value }));
  }

  async onSubmit(): Promise<void> {
    if (this.loading()) return;
    this.successMessage.set(null);
    this.errorMessage.set(null);
    if (Object.values(this.formData()).some(value => !value.trim())) {
      this.errorMessage.set(this.text('required'));
      return;
    }

    this.loading.set(true);
    try {
      const recaptchaToken = await this.recaptchaToken();
      const response = await firstValueFrom(
        this.http.post<{ status: string; message?: string }>(ENDPOINT, { ...this.formData(), recaptchaToken }));
      if (response.status !== 'mail_sent') throw new Error(response.message);
      this.successMessage.set(this.text('success'));
      this.formData.set({ ...EMPTY });
      this.analytics.trackContactFormSubmit(true);
    } catch (error) {
      console.error('No se pudo enviar el formulario:', error);
      this.errorMessage.set(this.text('error'));
      this.analytics.trackContactFormSubmit(false);
    } finally {
      this.loading.set(false);
    }
  }

  private text(key: string): string {
    return this.transloco.translate(`contact.${key}`);
  }

  private loadRecaptcha(): void {
    if ((window as any).grecaptcha) return;
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${environment.recaptchaV3SiteKey}`;
    script.async = true;
    document.head.appendChild(script);
  }

  private recaptchaToken(): Promise<string> {
    const recaptcha = (window as any).grecaptcha;
    // El servidor lo rechaza; así el formulario responde aunque un bloqueador impida cargar reCAPTCHA.
    if (!recaptcha) return Promise.resolve('dummy-token-development');
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('reCAPTCHA no respondió')), RECAPTCHA_TIMEOUT_MS);
      recaptcha.ready(() => recaptcha
        .execute(environment.recaptchaV3SiteKey, { action: 'submit' })
        .then(resolve, reject)
        .finally(() => clearTimeout(timer)));
    });
  }
}
