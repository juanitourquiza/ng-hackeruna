import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LegalPageComponent } from './legal-page.component';

@Component({
  selector: 'app-privacy',
  imports: [RouterLink, LegalPageComponent],
  template: `
    <app-legal-page title="Política de privacidad" [sections]="sections">
      <p>
        En Hackeruna, nos tomamos muy en serio la privacidad de nuestros usuarios. Esta política describe qué información recopilamos y cómo la utilizamos.
      </p>
      <h2 id="informacion-recopilamos">1. Información que Recopilamos</h2>
      <p>
        Recopilamos información cuando usas el sitio, nos contactas o navegas por nuestro contenido.
      </p>
      <h3>1.1 Información Personal</h3>
      <ul>
        <li>Nombre y dirección de correo electrónico (cuando usas el formulario de contacto)</li>
        <li>Comentarios y mensajes que envías</li>
        <li>Información de uso del sitio web</li>
      </ul>
      <h3>1.2 Información Técnica</h3>
      <ul>
        <li>Dirección IP</li>
        <li>Tipo de navegador</li>
        <li>Sistema operativo</li>
        <li>Páginas visitadas y tiempo de permanencia</li>
        <li>Cookies (ver sección de cookies)</li>
      </ul>
      <h2 id="como-usamos-tu-informacion">2. Cómo Usamos tu Información</h2>
      <p>
        Utilizamos la información recopilada para:
      </p>
      <ul>
        <li>Responder a tus consultas y comentarios</li>
        <li>Mejorar nuestro contenido y experiencia de usuario</li>
        <li>Analizar tendencias y comportamiento de los usuarios</li>
        <li>Enviar actualizaciones sobre nuevos artículos (solo si te suscribes)</li>
        <li>Proteger la seguridad del sitio web</li>
      </ul>
      <h2 id="cookies">3. Cookies</h2>
      <p>
        Utilizamos cookies para mejorar tu experiencia en nuestro sitio web. Las cookies son pequeños archivos de texto que se almacenan en tu navegador.
      </p>
      <h3>Tipos de Cookies que Usamos:</h3>
      <ul>
        <li><strong>Cookies esenciales:</strong> Necesarias para el funcionamiento del sitio</li>
        <li><strong>Cookies de análisis:</strong> Google Analytics para entender cómo usas el sitio</li>
        <li><strong>Cookies de publicidad:</strong> Google AdSense para mostrar anuncios relevantes</li>
        <li><strong>Cookies de preferencias:</strong> Recordar tu tema (claro/oscuro)</li>
      </ul>
      <h2 id="compartir-informacion">4. Compartir Información</h2>
      <p>
        No vendemos, alquilamos ni compartimos tu información personal con terceros, excepto en los siguientes casos:
      </p>
      <ul>
        <li><strong>Servicios de terceros:</strong> Google Analytics y Google AdSense</li>
        <li><strong>Requisitos legales:</strong> Si la ley lo requiere</li>
        <li><strong>Protección de derechos:</strong> Para proteger nuestros derechos legales</li>
      </ul>
      <h2 id="seguridad">5. Seguridad</h2>
      <p>
        Implementamos medidas de seguridad para proteger tu información:
      </p>
      <ul>
        <li>Conexión HTTPS/SSL encriptada</li>
        <li>Almacenamiento seguro de datos</li>
        <li>Acceso restringido a información personal</li>
        <li>Actualizaciones regulares de seguridad</li>
      </ul>
      <h2 id="tus-derechos">6. Tus Derechos</h2>
      <p>
        Tienes derecho a:
      </p>
      <ul>
        <li><strong>Acceso:</strong> Solicitar una copia de tu información personal</li>
        <li><strong>Rectificación:</strong> Corregir información incorrecta</li>
        <li><strong>Eliminación:</strong> Solicitar la eliminación de tu información</li>
        <li><strong>Oposición:</strong> Oponerte al procesamiento de tu información</li>
        <li><strong>Portabilidad:</strong> Recibir tu información en formato digital</li>
      </ul>
      <h2 id="sitios-externos">7. Enlaces a Sitios Externos</h2>
      <p>
        Nuestro sitio puede contener enlaces a sitios web externos. No somos responsables de las prácticas de privacidad de estos sitios. Te recomendamos leer sus políticas de privacidad.
      </p>
      <h2 id="cambios-politica">8. Cambios a Esta Política</h2>
      <p>
        Podemos actualizar esta política de privacidad ocasionalmente. Te notificaremos sobre cambios significativos publicando la nueva política en esta página con una fecha de actualización.
      </p>
      <h2 id="contacto">9. Contacto</h2>
      <p>
        Si tienes preguntas sobre esta política de privacidad, puedes contactarnos:
      </p>
      <ul>
        <li>Email: <a href="mailto:j&#64;hackeruna.com">j&#64;hackeruna.com</a></li>
        <li>Formulario de contacto: <a routerLink="/es/contact">Contáctanos</a></li>
      </ul>
    </app-legal-page>
  `
})
export class PrivacyComponent {
  readonly sections = [
    { id: 'informacion-recopilamos', label: '1. Información que Recopilamos' },
    { id: 'como-usamos-tu-informacion', label: '2. Cómo Usamos tu Información' },
    { id: 'cookies', label: '3. Cookies' },
    { id: 'compartir-informacion', label: '4. Compartir Información' },
    { id: 'seguridad', label: '5. Seguridad' },
    { id: 'tus-derechos', label: '6. Tus Derechos' },
    { id: 'sitios-externos', label: '7. Enlaces a Sitios Externos' },
    { id: 'cambios-politica', label: '8. Cambios a Esta Política' },
    { id: 'contacto', label: '9. Contacto' }
  ];
}
