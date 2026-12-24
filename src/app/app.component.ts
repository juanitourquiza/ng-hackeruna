import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './layout/header/header.component';
import { FooterComponent } from './layout/footer/footer.component';
import { SeoService } from './core/seo/seo.service';
import { GoogleAnalyticsService } from './core/services/google-analytics.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  title = 'Hackeruna - Blog de Tecnología';
  
  private analytics = inject(GoogleAnalyticsService);
  private seo = inject(SeoService);

  ngOnInit(): void {
    // Metadatos por página
    this.seo.init();

    // Inicializar tracking de Google Analytics
    this.analytics.init();
    
    // Trackear fuente de tráfico (referrer)
    this.analytics.trackTrafficSource();
  }
}
