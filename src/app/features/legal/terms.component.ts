import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LegalPageComponent } from './legal-page.component';

@Component({
  selector: 'app-terms',
  imports: [RouterLink, LegalPageComponent],
  template: `
    <app-legal-page title="Términos de servicio" [sections]="sections">
      <p>
        Bienvenido a Hackeruna. Al acceder y utilizar este sitio web, aceptas cumplir con estos términos de servicio. Si no estás de acuerdo con alguno de estos términos, por favor no uses nuestro sitio.
      </p>
      <h2 id="aceptacion">1. Aceptación de Términos</h2>
      <p>
        Al utilizar Hackeruna, aceptas estar legalmente vinculado por estos términos de servicio, nuestra política de privacidad y todas las leyes y regulaciones aplicables.
      </p>
      <h2 id="uso-del-sitio">2. Uso del Sitio Web</h2>
      <h3>2.1 Uso Permitido</h3>
      <p>
        Puedes utilizar este sitio para:
      </p>
      <ul>
        <li>Leer y compartir contenido</li>
        <li>Comentar en artículos</li>
        <li>Contactarnos para consultas legítimas</li>
        <li>Suscribirte a actualizaciones</li>
      </ul>
      <h3>2.2 Uso Prohibido</h3>
      <p>
        No puedes:
      </p>
      <ul>
        <li>Copiar, reproducir o distribuir contenido sin permiso</li>
        <li>Usar el sitio para actividades ilegales</li>
        <li>Intentar hackear o comprometer la seguridad del sitio</li>
        <li>Enviar spam o contenido malicioso</li>
        <li>Usar bots o scrapers automatizados sin autorización</li>
        <li>Suplantar la identidad de otros usuarios</li>
        <li>Publicar contenido ofensivo, difamatorio o ilegal</li>
      </ul>
      <h2 id="propiedad-intelectual">3. Propiedad Intelectual</h2>
      <h3>3.1 Nuestro Contenido</h3>
      <p>
        Todo el contenido publicado en Hackeruna, incluyendo textos, imágenes, gráficos, logos, código y diseño, está protegido por derechos de autor y otras leyes de propiedad intelectual.
      </p>
      <h3>3.2 Licencia de Uso</h3>
      <p>
        Te otorgamos una licencia limitada, no exclusiva y revocable para:
      </p>
      <ul>
        <li>Ver y descargar contenido para uso personal y no comercial</li>
        <li>Compartir enlaces a nuestros artículos</li>
        <li>Citar fragmentos con atribución adecuada</li>
      </ul>
      <h3>3.3 Tu Contenido</h3>
      <p>
        Al enviar comentarios, mensajes o cualquier otro contenido:
      </p>
      <ul>
        <li>Mantienes la propiedad de tu contenido</li>
        <li>Nos otorgas una licencia para usar, modificar y mostrar tu contenido</li>
        <li>Garantizas que tienes derecho a compartir ese contenido</li>
        <li>Aceptas que podemos eliminar contenido inapropiado</li>
      </ul>
      <h2 id="contenido-de-terceros">4. Contenido de Terceros</h2>
      <p>
        Nuestro sitio puede contener:
      </p>
      <ul>
        <li>Enlaces a sitios web externos</li>
        <li>Contenido embebido de terceros (YouTube, GitHub, etc.)</li>
        <li>Anuncios de Google AdSense</li>
      </ul>
      <p>
        No somos responsables del contenido de terceros ni de las prácticas de sitios externos.
      </p>
      <h2 id="precision-del-contenido">5. Precisión del Contenido</h2>
      <p>
        Nos esforzamos por proporcionar información precisa y actualizada, pero:
      </p>
      <ul>
        <li>El contenido se proporciona "tal cual" sin garantías</li>
        <li>Las tecnologías cambian rápidamente y el contenido puede quedar obsoleto</li>
        <li>No garantizamos que el contenido esté libre de errores</li>
        <li>No somos responsables de daños causados por el uso de nuestro contenido</li>
      </ul>
      <h2 id="limitacion-de-responsabilidad">6. Limitación de Responsabilidad</h2>
      <p>
        En la medida permitida por la ley:
      </p>
      <ul>
        <li>No somos responsables de daños directos, indirectos o consecuentes</li>
        <li>No garantizamos disponibilidad ininterrumpida del sitio</li>
        <li>No somos responsables de pérdida de datos o beneficios</li>
        <li>Tu uso del sitio es bajo tu propio riesgo</li>
      </ul>
      <h2 id="comentarios-de-usuarios">7. Comentarios y Contenido de Usuarios</h2>
      <p>
        Nos reservamos el derecho de:
      </p>
      <ul>
        <li>Moderar todos los comentarios</li>
        <li>Eliminar contenido inapropiado sin previo aviso</li>
        <li>Banear usuarios que violen estos términos</li>
        <li>Reportar actividad ilegal a las autoridades</li>
      </ul>
      <h2 id="publicidad">8. Publicidad y Patrocinios</h2>
      <p>
        Este sitio utiliza:
      </p>
      <ul>
        <li><strong>Google AdSense:</strong> Para mostrar anuncios relevantes</li>
        <li><strong>Enlaces de afiliados:</strong> Algunos enlaces pueden generar comisiones</li>
        <li><strong>Contenido patrocinado:</strong> Claramente identificado como tal</li>
      </ul>
      <h2 id="modificaciones">9. Modificaciones del Servicio</h2>
      <p>
        Nos reservamos el derecho de:
      </p>
      <ul>
        <li>Modificar o descontinuar cualquier parte del sitio</li>
        <li>Cambiar estos términos en cualquier momento</li>
        <li>Suspender o terminar tu acceso al sitio</li>
      </ul>
      <h2 id="ley-aplicable">10. Ley Aplicable</h2>
      <p>
        Estos términos se rigen por las leyes aplicables en el país donde opera Hackeruna. Cualquier disputa se resolverá en los tribunales competentes.
      </p>
      <h2 id="contacto">11. Contacto</h2>
      <p>
        Para preguntas sobre estos términos:
      </p>
      <ul>
        <li>Email: <a href="mailto:j&#64;hackeruna.com">j&#64;hackeruna.com</a></li>
        <li>Formulario: <a routerLink="/es/contact">Contáctanos</a></li>
      </ul>
        <p>
          <strong>Nota Importante:</strong> Al continuar usando Hackeruna, aceptas estos términos. Si no estás de acuerdo, debes dejar de usar el sitio inmediatamente.
        </p>
    </app-legal-page>
  `
})
export class TermsComponent {
  readonly sections = [
    { id: 'aceptacion', label: '1. Aceptación de Términos' },
    { id: 'uso-del-sitio', label: '2. Uso del Sitio Web' },
    { id: 'propiedad-intelectual', label: '3. Propiedad Intelectual' },
    { id: 'contenido-de-terceros', label: '4. Contenido de Terceros' },
    { id: 'precision-del-contenido', label: '5. Precisión del Contenido' },
    { id: 'limitacion-de-responsabilidad', label: '6. Limitación de Responsabilidad' },
    { id: 'comentarios-de-usuarios', label: '7. Comentarios y Contenido de Usuarios' },
    { id: 'publicidad', label: '8. Publicidad y Patrocinios' },
    { id: 'modificaciones', label: '9. Modificaciones del Servicio' },
    { id: 'ley-aplicable', label: '10. Ley Aplicable' },
    { id: 'contacto', label: '11. Contacto' }
  ];
}
