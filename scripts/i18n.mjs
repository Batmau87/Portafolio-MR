// Idiomas, textos de interfaz y mezcla de datos traducidos.
// Los textos tipo consola (etiquetas en mayúsculas) van en inglés en los dos idiomas, a propósito.
export const LANGS = ['es', 'en'];

export const ROUTES = {
  es: { prefix: '', about: 'sobre-mi/', projects: 'proyectos/' },
  en: { prefix: 'en/', about: 'about/', projects: 'projects/' }
};

/** Ruta desde la raíz del sitio. kind: home | about | project */
export function urlOf(lang, kind, slug) {
  const r = ROUTES[lang];
  if (kind === 'home') return r.prefix;
  if (kind === 'about') return r.prefix + r.about;
  return `${r.prefix}${r.projects}${slug}/`;
}

export const UI = {
  es: {
    skip: 'Saltar al contenido',
    homeLead: 'Diseñador multimedia en Quito. Videojuegos, realidad virtual y 3D.',
    contactH2: 'Si tienes algo en mente, escríbeme.',
    fullProfile: 'Ver perfil completo →',
    cv: 'CV en PDF ↓',
    profileTitle: 'Perfil',
    profileDesc: 'Diseñador de medios interactivos en la USFQ. Videojuegos, realidad virtual, 3D y motion.',
    skillsTitle: 'Habilidades',
    skillsDesc: 'Unity, Blender, After Effects, diseño, electrónica con Arduino y más.',
    cvTitle: 'CV',
    cvDesc: 'Mi currículum en PDF.',
    emailTitle: 'Correo',
    instagramDesc: 'Mis proyectos y lo que voy armando.',
    youtubeDesc: 'El canal de RVL.',
    linkedinDesc: 'Mi perfil profesional.',
    itchDesc: 'Mis juegos.',
    notesSub: 'En primera persona',
    next: 'Siguiente proyecto',
    aboutTitle: 'Sobre mí',
    aboutLead: 'Quién soy y qué busco.',
    h: { education: 'Estudios', experience: 'Experiencia', courses: 'Cursos y certificados', publications: 'Publicaciones', looking: 'Qué busco', skills: 'Lo que sé hacer' },
    in: 'En:',
    notFound: 'Esta página no existe',
    backHome: 'Volver al inicio',
    langName: 'Español',
    switchTo: 'Cambiar a inglés',
    logoAlt: 'RVL, inicio',
    mainNav: 'Principal',
    videoTitle: 'video',
    fieldLabels: { type: 'Type', role: 'Role', year: 'Year', status: 'Status', duration: 'Time', team: 'Team', tools: 'Tools' }
  },
  en: {
    skip: 'Skip to content',
    homeLead: 'Multimedia designer in Quito. Video games, virtual reality and 3D.',
    contactH2: 'If you have something in mind, write to me.',
    fullProfile: 'Full profile →',
    cv: 'CV as PDF ↓',
    profileTitle: 'Profile',
    profileDesc: 'Interactive media designer at USFQ. Video games, virtual reality, 3D and motion.',
    skillsTitle: 'Skills',
    skillsDesc: 'Unity, Blender, After Effects, design, Arduino electronics and more.',
    cvTitle: 'CV',
    cvDesc: 'My resume as a PDF.',
    emailTitle: 'Email',
    instagramDesc: "My projects and what I'm putting together.",
    youtubeDesc: 'The RVL channel.',
    linkedinDesc: 'My professional profile.',
    itchDesc: 'My games.',
    notesSub: 'In first person',
    next: 'Next project',
    aboutTitle: 'About me',
    aboutLead: 'Who I am and what I look for.',
    h: { education: 'Education', experience: 'Experience', courses: 'Courses and certificates', publications: 'Publications', looking: 'What I look for', skills: 'What I can do' },
    in: 'In:',
    notFound: "This page doesn't exist",
    backHome: 'Back to home',
    langName: 'English',
    switchTo: 'Switch to Spanish',
    logoAlt: 'RVL, home',
    mainNav: 'Main',
    videoTitle: 'video',
    fieldLabels: { type: 'Type', role: 'Role', year: 'Year', status: 'Status', duration: 'Time', team: 'Team', tools: 'Tools' }
  }
};

/** Mezcla `over` encima de `base`. Los objetos se mezclan por clave; las listas de objetos, por posición. */
export function merge(base, over) {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base) && Array.isArray(over)) {
    if (base.length && typeof base[0] === 'object' && base[0] !== null) return base.map((b, i) => merge(b, over[i]));
    return over.length ? over : base;
  }
  if (base && typeof base === 'object' && !Array.isArray(base) && typeof over === 'object' && !Array.isArray(over)) {
    const out = { ...base };
    for (const k of Object.keys(over)) out[k] = merge(base[k], over[k]);
    return out;
  }
  return over;
}

export function localize(lang, { site, projects, skills }, en) {
  if (lang === 'es') return { site, projects, skills };
  const e = en || {};
  return {
    site: { ...merge(site, e.site || {}), lang: 'en' },
    projects: projects.map((p) => merge(p, (e.projects || {})[p.slug])),
    skills: { ...skills, areas: skills.areas.map((a) => merge(a, (e.skills || {})[a.id])) }
  };
}
