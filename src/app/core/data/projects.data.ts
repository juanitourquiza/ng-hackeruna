import { SeoLang } from '../seo/site-url';

/** Fuente única de los proyectos: portafolio, casos, portada, buscador y artículos. */

export type ProjectCategory = 'ai' | 'web' | 'blockchain' | 'fullstack' | 'pwa';

export interface ProjectText {
  /** Una línea, para listas y tarjetas. */
  summary: string;
  /** Párrafo de la página del proyecto. */
  description: string;
}

/** Contenido adicional de los productos propios. */
export interface CaseStudy {
  headline: string;
  lead: string;
  cta: string;
  stats: Array<[value: string, label: string]>;
  problem: string;
  steps: Array<[title: string, text: string]>;
  includedTitle: string;
  included: string[];
  question: string;
  answer: string;
}

export interface Project {
  id: number;
  slug: string;
  title: string;
  category: ProjectCategory;
  technologies: string[];
  link?: string;
  github?: string;
  period?: string;
  es: ProjectText;
  en: ProjectText;
  /** Producto propio, con captura y caso completo. */
  own?: { image: string; host: string; es: CaseStudy; en: CaseStudy };
}

export const PROJECTS: Project[] = [
  {
    id: 1,
    slug: 'pulsai',
    title: 'Pulsai',
    category: 'ai',
    technologies: ['Angular', 'Laravel 12', 'Python', 'MCP', 'FastMCP', 'Docker', 'MySQL'],
    link: 'https://pulsai.me/',
    period: '2026',
    es: {
      summary: 'Tu entrenador de IA conectado a Garmin y Apple Health.',
      description: 'Le preguntas a Claude, ChatGPT o Gemini cómo dormiste, cuánto cargaste y qué toca hoy. Pulsai les da tus datos reales a través de un servidor MCP.'
    },
    en: {
      summary: 'Your AI coach, connected to Garmin and Apple Health.',
      description: 'Ask Claude, ChatGPT or Gemini how you slept, how hard you trained and what comes next. Pulsai gives them your real data through an MCP server.'
    },
    own: {
      image: '/assets/projects/pulsai.jpg',
      host: 'pulsai.me',
      es: {
        headline: 'Pulsai: tu entrenador de IA conectado a Garmin',
        lead: 'Convierte tus datos de Garmin Connect y Apple Health en un servidor MCP que entienden Claude, ChatGPT y Gemini.',
        cta: 'Probar Pulsai',
        stats: [['130+', 'herramientas para el asistente'], ['100+', 'usuarios activos']],
        problem: 'El reloj mide sueño, HRV, carga y recuperación. Pero esos datos viven en una app que no conversa, y el asistente de IA que podría interpretarlos no los ve.',
        steps: [
          ['Vincula tu cuenta', 'Conectas Garmin o Apple Health una sola vez.'],
          ['Pregunta en tu idioma', 'El servidor MCP de Pulsai entrega tus datos a Claude, ChatGPT o Gemini.'],
          ['Entrena con el plan', 'El asistente también escribe entrenamientos estructurados en el calendario de Garmin. El plan PRO añade un coach semanal proactivo.']
        ],
        includedTitle: 'Construido con',
        included: ['Angular', 'Laravel 12', 'Python', 'MCP', 'FastMCP', 'Docker', 'MySQL'],
        question: '¿Tus datos también deberían hablar con la IA?',
        answer: 'Diseño y despliego servidores MCP sobre sistemas que ya existen.'
      },
      en: {
        headline: 'Pulsai: your AI coach, connected to Garmin',
        lead: 'It turns your Garmin Connect and Apple Health data into an MCP server that Claude, ChatGPT and Gemini understand.',
        cta: 'Try Pulsai',
        stats: [['130+', 'tools for the assistant'], ['100+', 'active users']],
        problem: 'Your watch measures sleep, HRV, load and recovery. But that data lives in an app you cannot talk to, and the AI assistant that could interpret it never sees it.',
        steps: [
          ['Link your account', 'Connect Garmin or Apple Health once.'],
          ['Ask in plain language', 'The Pulsai MCP server hands your data to Claude, ChatGPT or Gemini.'],
          ['Train with the plan', 'The assistant also writes structured workouts to your Garmin calendar. The PRO plan adds a proactive weekly coach.']
        ],
        includedTitle: 'Built with',
        included: ['Angular', 'Laravel 12', 'Python', 'MCP', 'FastMCP', 'Docker', 'MySQL'],
        question: 'Should your data talk to AI too?',
        answer: 'I design and deploy MCP servers on top of systems you already run.'
      }
    }
  },
  {
    id: 15,
    slug: 'mitimbra',
    title: 'MiTimbra',
    category: 'fullstack',
    technologies: ['Angular', 'Laravel', 'MySQL'],
    link: 'https://mitimbra.com/',
    es: {
      summary: 'Facturación electrónica del SRI desde el celular, en 10 segundos.',
      description: 'Facturación electrónica del SRI para personas naturales y RIMPE, con inventario y un resumen claro de cada mes.'
    },
    en: {
      summary: 'Electronic invoicing for Ecuador from your phone, in 10 seconds.',
      description: 'Electronic invoicing for Ecuadorian sole proprietors and small businesses, with inventory and a clear monthly summary.'
    },
    own: {
      image: '/assets/projects/mitimbra.jpg',
      host: 'mitimbra.com',
      es: {
        headline: 'MiTimbra: factura desde tu celular en 10 segundos',
        lead: 'Facturación electrónica del SRI para personas naturales y RIMPE, con inventario y un resumen claro de cada mes.',
        cta: 'Probar MiTimbra',
        stats: [['10 s', 'de venta a factura autorizada'], ['500', 'facturas al mes incluidas']],
        problem: 'Quien vende un servicio o atiende un local en Ecuador necesita facturar en el momento, no al final del día frente a una computadora.',
        steps: [
          ['Crea tu cuenta', 'Con Google o con tu correo, sin esperar aprobación.'],
          ['Haz una factura de prueba', 'En el ambiente de pruebas del SRI, gratis y sin límite.'],
          ['Sube tu firma y factura', 'El cliente recibe el XML y el RIDE por correo.']
        ],
        includedTitle: 'Qué incluye',
        included: ['Facturas electrónicas', 'Factura recurrente', 'Inventario', 'Cotizaciones en PDF', 'Resumen mensual', 'Invoices al exterior'],
        question: '¿Tu sistema necesita facturar con el SRI?',
        answer: 'Construyo facturación electrónica y la conecto con lo que ya usas.'
      },
      en: {
        headline: 'MiTimbra: invoice from your phone in 10 seconds',
        lead: 'Electronic invoicing with Ecuador’s tax authority (SRI) for sole proprietors and small businesses, with inventory and a clear monthly summary.',
        cta: 'Try MiTimbra',
        stats: [['10 s', 'from sale to authorized invoice'], ['500', 'invoices a month included']],
        problem: 'Anyone who sells a service or runs a shop in Ecuador needs to invoice on the spot, not at a computer at the end of the day.',
        steps: [
          ['Create your account', 'With Google or your email, with no approval wait.'],
          ['Issue a test invoice', 'In the SRI test environment, free and unlimited.'],
          ['Upload your signature and invoice', 'Your client gets the XML and the printable invoice by email.']
        ],
        includedTitle: 'What’s included',
        included: ['Electronic invoices', 'Recurring invoices', 'Inventory', 'PDF quotes', 'Monthly summary', 'Invoices for clients abroad'],
        question: 'Does your system need to invoice with the SRI?',
        answer: 'I build electronic invoicing and connect it to what you already use.'
      }
    }
  },
  {
    id: 16,
    slug: 'agendugo',
    title: 'Agendugo',
    category: 'fullstack',
    technologies: ['Angular', 'Laravel', 'MySQL'],
    link: 'https://agendugo.com/',
    es: {
      summary: 'Agenda, reservas y fidelización para salones, spas y clínicas.',
      description: 'Agenda en línea para salones, barberías, spas, podología y clínicas, pensada para Latinoamérica.'
    },
    en: {
      summary: 'Scheduling, bookings and loyalty for salons, spas and clinics.',
      description: 'Online scheduling for salons, barbershops, spas, podiatry and clinics, designed for Latin America.'
    },
    own: {
      image: '/assets/projects/agendugo.jpg',
      host: 'agendugo.com',
      es: {
        headline: 'Agendugo: tus clientes reservan solos',
        lead: 'Agenda en línea para salones, barberías, spas, podología y clínicas, pensada para Latinoamérica.',
        cta: 'Probar Agendugo',
        stats: [['24 h', 'reservas abiertas, sin crear cuenta'], ['3', 'idiomas: español, inglés y portugués']],
        problem: 'Coordinar citas por mensajes quita tiempo de atención y deja huecos en la agenda. El cliente quiere ver las horas libres y elegir.',
        steps: [
          ['Crea tu negocio', 'Agrega servicios con precio y duración, tu equipo y los horarios de cada profesional.'],
          ['Comparte tu enlace', 'Una página propia para Instagram, WhatsApp o Google Maps.'],
          ['Recibe reservas', 'La cita llega a tu agenda y la confirmación, al correo del cliente.']
        ],
        includedTitle: 'Qué incluye',
        included: ['Reservas en línea', 'Agenda por profesional', 'Recordatorios', 'Cambios sin llamadas', 'Historial de clientes', 'Tarjeta de fidelidad'],
        question: '¿Tu negocio funciona con citas?',
        answer: 'Te muestro Agendugo o construyo lo que tu operación necesita.'
      },
      en: {
        headline: 'Agendugo: your clients book themselves in',
        lead: 'Online scheduling for salons, barbershops, spas, podiatry and clinics, designed for Latin America.',
        cta: 'Try Agendugo',
        stats: [['24 h', 'bookings open, no account needed'], ['3', 'languages: Spanish, English and Portuguese']],
        problem: 'Arranging appointments by message takes time away from clients and leaves gaps in the calendar. People want to see the free slots and pick one.',
        steps: [
          ['Create your business', 'Add services with price and duration, your team and each person’s hours.'],
          ['Share your link', 'Your own page for Instagram, WhatsApp or Google Maps.'],
          ['Receive bookings', 'The appointment reaches your calendar and the confirmation reaches your client’s inbox.']
        ],
        includedTitle: 'What’s included',
        included: ['Online booking', 'Calendar per professional', 'Reminders', 'Changes without calls', 'Client history', 'Loyalty card'],
        question: 'Does your business run on appointments?',
        answer: 'I can show you Agendugo or build what your operation needs.'
      }
    }
  },
  {
    id: 2,
    slug: 'shipframe',
    title: 'ShipFrame',
    category: 'ai',
    technologies: ['Claude Code', 'MCP', 'TypeScript', 'ClickUp', 'Playwright'],
    link: 'https://shipframe.hackeruna.com/',
    period: '2026',
    es: {
      summary: 'Un ciclo de entrega completo para agentes que programan.',
      description: 'Agentes especializados que planifican, implementan, revisan y despliegan software, con evidencia en cada paso.'
    },
    en: {
      summary: 'A complete delivery cycle for coding agents.',
      description: 'Specialized agents that plan, implement, review and ship software, with evidence at every step.'
    },
    own: {
      image: '/assets/projects/shipframe.jpg',
      host: 'shipframe.hackeruna.com',
      es: {
        headline: 'ShipFrame: agentes que planifican, prueban y entregan',
        lead: 'Convierte un pedido en lenguaje natural en un ciclo de entrega repetible, con evidencia en cada paso.',
        cta: 'Instalar ShipFrame',
        stats: [['30+', 'skills reutilizables'], ['8', 'etapas del ciclo de entrega']],
        problem: 'Un agente de código puede escribir rápido y aun así saltarse el plan, las pruebas o la revisión. El equipo recibe cambios que nadie puede defender.',
        steps: [
          ['Entender el contexto', 'Lee la wiki, los agentes y el estado de git antes de tocar código.'],
          ['Definir y planificar', 'Preguntas estructuradas convierten una idea vaga en especificación y tareas.'],
          ['Construir y demostrar', 'Termina en un pull request con pruebas reales como respaldo.']
        ],
        includedTitle: 'Funciona con',
        included: ['Claude Code', 'Codex CLI', 'OpenCode', 'GitHub', 'GitLab', 'ClickUp'],
        question: '¿Tu equipo ya programa con IA?',
        answer: 'Le pongo proceso: agentes, revisión y evidencia antes de cada entrega.'
      },
      en: {
        headline: 'ShipFrame: agents that plan, test and ship',
        lead: 'It turns a plain-language request into a repeatable delivery cycle, with evidence at every step.',
        cta: 'Install ShipFrame',
        stats: [['30+', 'reusable skills'], ['8', 'stages in the delivery cycle']],
        problem: 'A coding agent can write fast and still skip the plan, the tests or the review. The team ends up with changes nobody can defend.',
        steps: [
          ['Understand the context', 'It reads the wiki, the agents and the git state before touching code.'],
          ['Define and plan', 'Structured questions turn a vague idea into a specification and tasks.'],
          ['Build and prove', 'It ends in a pull request backed by real tests.']
        ],
        includedTitle: 'Works with',
        included: ['Claude Code', 'Codex CLI', 'OpenCode', 'GitHub', 'GitLab', 'ClickUp'],
        question: 'Does your team already code with AI?',
        answer: 'I add the process: agents, review and evidence before every release.'
      }
    }
  },
  {
    id: 3,
    slug: 'herald-greenway',
    title: 'GreenWay Platform',
    category: 'fullstack',
    technologies: ['Angular', 'Angular Material', '.NET 8', 'C#', 'CQRS', 'SQL Server', 'Azure AD'],
    link: 'https://www.heraldgreenway.com/',
    period: '2024 – 2026',
    es: {
      summary: 'ERP, CRM e intranet empresarial.',
      description: 'Sistema empresarial que reúne ventas, operaciones, finanzas, RRHH, proyectos, inventario y colaboración interna en una sola aplicación. Frontend en Angular con librerías internas; backend en .NET 8 con Clean Architecture, CQRS, Entity Framework Core sobre SQL Server, autenticación con Azure AD y reportes en PDF y Excel. Trabajo profesional para cliente, con repositorios privados.'
    },
    en: {
      summary: 'Enterprise ERP, CRM and intranet.',
      description: 'A business system that brings sales, operations, finance, HR, projects, inventory and internal collaboration into one application. Angular frontend with in-house libraries; .NET 8 backend with Clean Architecture, CQRS, Entity Framework Core on SQL Server, Azure AD authentication and PDF and Excel reports. Client work, with private repositories.'
    }
  },
  {
    id: 4,
    slug: 'kupyo',
    title: 'Kupyo',
    category: 'fullstack',
    technologies: ['Laravel 12', 'PostgreSQL', 'Angular', 'Stripe', 'GCP', 'Firebase'],
    link: 'https://kupyo.com',
    period: '2024 – 2026',
    es: {
      summary: 'Marketplace con apps iOS y Android.',
      description: 'Plataforma de comercio electrónico en producción, con apps nativas para iOS y Android sobre una API compartida. Son tres aplicaciones coordinadas: API REST en Laravel 12 y PostgreSQL con pagos Stripe, OAuth, 2FA, chat con IA y notificaciones bilingües; sitio público en Angular con SSR; y panel de administración en Angular Material. Desplegada en Google Cloud App Engine y Firebase Hosting.'
    },
    en: {
      summary: 'Marketplace with iOS and Android apps.',
      description: 'An e-commerce platform in production, with native iOS and Android apps on a shared API. Three coordinated applications: a Laravel 12 and PostgreSQL REST API with Stripe payments, OAuth, 2FA, AI chat and bilingual notifications; a public Angular site with SSR; and an Angular Material admin panel. Deployed on Google Cloud App Engine and Firebase Hosting.'
    }
  },
  {
    id: 5,
    slug: 'prislash',
    title: 'PrisLash',
    category: 'fullstack',
    technologies: ['Angular 19', 'Laravel 11', 'Bootstrap 5.3', 'Pusher', 'MySQL', 'PayPhone'],
    link: 'https://prislash.com/',
    github: 'https://github.com/juanitourquiza/ng-pris',
    period: '2025',
    es: {
      summary: 'Reservas, tienda y club VIP para un salón de belleza.',
      description: 'Plataforma completa para un salón de belleza: tarjeta de lealtad con QR, tienda en línea con carrito persistente, reserva de citas y pagos con PayPhone. Frontend en Angular 19 y backend en Laravel 11, con Pusher para actualizaciones en tiempo real.'
    },
    en: {
      summary: 'Bookings, shop and VIP club for a beauty salon.',
      description: 'A complete platform for a beauty salon: QR loyalty card, online shop with a persistent cart, appointment booking and PayPhone payments. Angular 19 frontend and Laravel 11 backend, with Pusher for real-time updates.'
    }
  },
  {
    id: 6,
    slug: 'medicproof',
    title: 'medicProof MVP',
    category: 'blockchain',
    technologies: ['Laravel 11', 'Angular 20', 'Noir', 'ZK-Proofs', 'MySQL'],
    github: 'https://github.com/juanitourquiza/medicProof',
    period: '2025',
    es: {
      summary: 'Compras verificadas con Zero-Knowledge Proofs.',
      description: 'Verifica compras de medicamentos a partir de facturas electrónicas del SRI. Usa circuitos de Zero-Knowledge Proofs escritos en Noir para demostrar un hecho sin exponer información personal.'
    },
    en: {
      summary: 'Purchases verified with Zero-Knowledge Proofs.',
      description: 'It verifies medicine purchases from Ecuadorian electronic invoices. Zero-Knowledge Proof circuits written in Noir prove a fact without exposing personal information.'
    }
  },
  {
    id: 9,
    slug: 'ficha-catastral',
    title: 'Ficha Catastral',
    category: 'pwa',
    technologies: ['PWA', 'Angular', 'REST APIs', 'Java', 'Git'],
    period: '2025',
    es: {
      summary: 'Gestión catastral para trabajo en campo.',
      description: 'Aplicación web progresiva para gestión catastral, diseñada para trabajar en campo. Frontend en Angular y backend en Java.'
    },
    en: {
      summary: 'Land registry management for field work.',
      description: 'A progressive web app for land registry management, designed for work in the field. Angular frontend and Java backend.'
    }
  },
  {
    id: 10,
    slug: 'facturacion-electronica',
    title: 'Facturación Electrónica',
    category: 'fullstack',
    technologies: ['Angular', 'Laravel', 'PostgreSQL', 'PHP'],
    period: '2024 – 2025',
    es: {
      summary: 'Emisión y validación conforme al SRI.',
      description: 'Sistema de facturación electrónica con frontend en Angular y backend en Laravel. Cumple la normativa del SRI para emitir, validar y almacenar comprobantes.'
    },
    en: {
      summary: 'Issuing and validation under Ecuador’s tax rules.',
      description: 'An electronic invoicing system with an Angular frontend and a Laravel backend. It follows the rules of Ecuador’s tax authority (SRI) for issuing, validating and storing documents.'
    }
  },
  {
    id: 7,
    slug: 'kipubank',
    title: 'KipuBank',
    category: 'blockchain',
    technologies: ['Solidity ^0.8.29', 'Ethereum', 'Sepolia', 'Remix IDE'],
    link: 'https://sepolia.etherscan.io/address/0x3aCA094C70D5198541BE52C828703A84D66deE94',
    github: 'https://github.com/juanitourquiza/kipu-bank',
    period: '2024',
    es: {
      summary: 'Bóveda de ahorros en Ethereum.',
      description: 'Contrato inteligente que funciona como bóveda de ahorros personal en Ethereum, con protección contra reentrancy, límites de retiro y documentación NatSpec completa.'
    },
    en: {
      summary: 'A savings vault on Ethereum.',
      description: 'A smart contract that works as a personal savings vault on Ethereum, with reentrancy protection, withdrawal limits and full NatSpec documentation.'
    }
  },
  {
    id: 8,
    slug: 'financial-products',
    title: 'Financial Products App',
    category: 'web',
    technologies: ['Angular 20', 'TypeScript', 'Jest', 'Reactive Forms', 'SOLID'],
    github: 'https://github.com/juanitourquiza/ng-bank',
    period: '2024',
    es: {
      summary: 'Productos financieros con 74% de cobertura de pruebas.',
      description: 'Aplicación web para gestionar productos financieros, con CRUD completo, búsqueda avanzada, paginación dinámica y una cobertura de pruebas del 74,11%.'
    },
    en: {
      summary: 'Financial products with 74% test coverage.',
      description: 'A web application for managing financial products, with full CRUD, advanced search, dynamic pagination and 74.11% test coverage.'
    }
  },
  {
    id: 11,
    slug: 'tots-reservas',
    title: 'TOTS',
    category: 'fullstack',
    technologies: ['Angular 19', 'Symfony 6.4', 'JWT', 'MySQL', 'Material Design'],
    github: 'https://github.com/juanitourquiza/ng-tots',
    period: '2024',
    es: {
      summary: 'Reservas de espacios.',
      description: 'Plataforma para gestionar reservas de espacios. Frontend en Angular 19 con Material Design, API en Symfony 6.4 con autenticación JWT y panel de administración.'
    },
    en: {
      summary: 'Venue bookings.',
      description: 'A platform for managing venue bookings. Angular 19 frontend with Material Design, Symfony 6.4 API with JWT authentication and an admin panel.'
    }
  },
  {
    id: 12,
    slug: 'declaracion-juramentada',
    title: 'Declaración Juramentada',
    category: 'fullstack',
    technologies: ['Angular', 'Laravel', 'PHP', 'TypeScript', 'MySQL'],
    link: 'https://declaracion.abgalapagos.gob.ec/',
    period: '2024',
    es: {
      summary: 'Control cuarentenario en aeropuertos, para Galápagos.',
      description: 'Automatiza la declaración jurada de mercancías para el control cuarentenario en aeropuertos de la Agencia de Bioseguridad de Galápagos. Agiliza los controles, mejora la trazabilidad y reduce los tiempos de espera.'
    },
    en: {
      summary: 'Airport quarantine control for Galápagos.',
      description: 'It automates the sworn goods declaration for airport quarantine control at the Galápagos Biosecurity Agency. It speeds up inspections, improves traceability and shortens waiting times.'
    }
  },
  {
    id: 13,
    slug: 'siic',
    title: 'SIIC',
    category: 'fullstack',
    technologies: ['Angular', 'MySQL', 'PostgreSQL', 'Laravel', 'REST APIs'],
    link: 'https://siic.abgalapagos.gob.ec/',
    period: '2021',
    es: {
      summary: 'Inspección de carga marítima a Galápagos.',
      description: 'Automatiza la inspección y el control cuarentenario de la carga marítima que viaja de Guayaquil a Galápagos, para la Agencia de Regulación y Control de la Bioseguridad y Cuarentena (ABG).'
    },
    en: {
      summary: 'Inspection of sea cargo to Galápagos.',
      description: 'It automates the inspection and quarantine control of sea cargo travelling from Guayaquil to Galápagos, for the Galápagos Biosecurity and Quarantine Agency (ABG).'
    }
  },
  {
    id: 14,
    slug: 'hackeruna-blog',
    title: 'Hackeruna',
    category: 'web',
    technologies: ['Angular 22', 'TypeScript', 'WordPress API', 'Transloco'],
    link: 'https://hackeruna.com',
    github: 'https://github.com/juanitourquiza/ng-hackeruna',
    period: '2025 – 2026',
    es: {
      summary: 'Esta revista, con código abierto.',
      description: 'La revista que estás leyendo: Angular 22 con páginas generadas de antemano y WordPress como gestor de contenido. En español e inglés, con RSS y comentarios en GitHub Discussions.'
    },
    en: {
      summary: 'This magazine, open source.',
      description: 'The magazine you are reading: Angular 22 with pre-generated pages and WordPress as the content manager. In Spanish and English, with RSS and comments on GitHub Discussions.'
    }
  }
];

export type OwnProject = Project & Required<Pick<Project, 'own'>>;

/** Productos propios, en orden de aparición. */
export const OWN_PROJECTS = PROJECTS.filter((project): project is OwnProject => !!project.own);

export const projectBySlug = (slug: string | undefined): Project | undefined =>
  PROJECTS.find(project => project.slug === slug);

const AI_TOPICS = ['ia', 'inteligencia-artificial'];

/** Producto que acompaña a un artículo: uno de IA si habla de IA; si no, va rotando. */
export function projectForArticle(id: number, topics: string[], text: string): OwnProject {
  const named = OWN_PROJECTS.find(({ title }) => text.toLowerCase().includes(title.toLowerCase()));
  if (named) return named;
  if (/garmin/i.test(text)) return OWN_PROJECTS[0];
  const pool = topics.some(topic => AI_TOPICS.includes(topic))
    ? OWN_PROJECTS.filter(({ category }) => category === 'ai')
    : OWN_PROJECTS;
  return pool[id % pool.length];
}

export const projectText = (project: Project, lang: SeoLang): ProjectText => project[lang];
