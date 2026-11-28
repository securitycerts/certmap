// Funding request letter. Builds a formal letter asking an employer or a
// sponsor to pay for one certification, in five languages, from the facts in
// data/certs.json (level, domain, exam, validity, renewal, DoD 8140, price).
// Everything happens in the browser: nothing typed here or the logo picked is
// sent anywhere. The letter is drawn with textContent only, links are shown
// only if they parse as http or https, and "Download PDF" uses the browser's
// own print to PDF, with a print stylesheet that keeps only the letter.

(() => {
  const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
  const base = new URL("../../", document.currentScript?.src || location.href);
  const $ = id => document.getElementById(id);
  const form = $("lt-form"), out = $("lt-letter");
  if (!form || !out) return;

  const LEVELS = {
    en: { beginner: "entry", intermediate: "intermediate", advanced: "advanced", expert: "expert" },
    es: { beginner: "inicial", intermediate: "intermedio", advanced: "avanzado", expert: "experto" },
    pt: { beginner: "inicial", intermediate: "intermediário", advanced: "avançado", expert: "especialista" },
    fr: { beginner: "débutant", intermediate: "intermédiaire", advanced: "avancé", expert: "expert" },
    de: { beginner: "Einstiegs", intermediate: "Fortgeschrittenen", advanced: "Experten", expert: "Spezialisten" },
  };

  // Area name and why it matters to an organisation, per domain.
  const D = {
    "Penetration Testing": {
      en: ["penetration testing", "It would let me find weaknesses in our systems before an attacker does and explain the risk in terms the business can act on."],
      es: ["pruebas de penetración", "Me permitiría encontrar debilidades en nuestros sistemas antes que un atacante y explicar el riesgo en términos útiles para la toma de decisiones."],
      pt: ["testes de intrusão", "Ela me permitiria encontrar fraquezas em nossos sistemas antes de um atacante e explicar o risco em termos úteis para a tomada de decisão."],
      fr: ["tests d'intrusion", "Elle me permettrait de détecter les faiblesses de nos systèmes avant un attaquant et d'expliquer le risque en des termes utiles à la décision."],
      de: ["Penetrationstests", "Sie würde es mir ermöglichen, Schwachstellen in unseren Systemen vor einem Angreifer zu finden und das Risiko so darzustellen, dass die Organisation danach handeln kann."],
    },
    "Security Operations": {
      en: ["security operations", "It would improve how quickly and accurately I detect, investigate and contain security events in our environment."],
      es: ["operaciones de seguridad", "Mejoraría la rapidez y la precisión con que detecto, investigo y contengo eventos de seguridad en nuestro entorno."],
      pt: ["operações de segurança", "Ela melhoraria a rapidez e a precisão com que detecto, investigo e contenho eventos de segurança em nosso ambiente."],
      fr: ["opérations de sécurité", "Elle améliorerait la rapidité et la précision avec lesquelles je détecte, analyse et contiens les événements de sécurité dans notre environnement."],
      de: ["Sicherheitsbetrieb", "Sie würde verbessern, wie schnell und genau ich Sicherheitsereignisse in unserer Umgebung erkenne, untersuche und eindämme."],
    },
    "Cloud/SysOps": {
      en: ["cloud and systems operations", "It would help me design, run and secure our cloud services with fewer errors and better control of cost."],
      es: ["nube y operación de sistemas", "Me ayudaría a diseñar, operar y proteger nuestros servicios en la nube con menos errores y mejor control de costos."],
      pt: ["nuvem e operação de sistemas", "Ela me ajudaria a projetar, operar e proteger nossos serviços em nuvem com menos erros e melhor controle de custos."],
      fr: ["cloud et exploitation des systèmes", "Elle m'aiderait à concevoir, exploiter et sécuriser nos services cloud avec moins d'erreurs et une meilleure maîtrise des coûts."],
      de: ["Cloud und Systembetrieb", "Sie würde mir helfen, unsere Clouddienste mit weniger Fehlern und besserer Kostenkontrolle zu planen, zu betreiben und abzusichern."],
    },
    "Forensics": {
      en: ["digital forensics", "It would allow me to preserve and analyse evidence correctly after an incident, which supports both recovery and any legal process."],
      es: ["informática forense", "Me permitiría preservar y analizar evidencia de forma correcta después de un incidente, lo cual respalda tanto la recuperación como cualquier proceso legal."],
      pt: ["forense digital", "Ela me permitiria preservar e analisar evidências corretamente após um incidente, o que apoia a recuperação e qualquer processo legal."],
      fr: ["investigation numérique", "Elle me permettrait de préserver et d'analyser correctement les preuves après un incident, ce qui soutient la reprise d'activité comme toute procédure judiciaire."],
      de: ["digitale Forensik", "Sie würde es mir ermöglichen, Beweise nach einem Vorfall korrekt zu sichern und auszuwerten, was sowohl die Wiederherstellung als auch rechtliche Verfahren unterstützt."],
    },
    "GRC": {
      en: ["governance, risk and compliance", "It would strengthen how I assess risk, prepare for audits and keep our controls aligned with the regulations that apply to us."],
      es: ["gobierno, riesgo y cumplimiento", "Fortalecería la forma en que evalúo riesgos, preparo auditorías y mantengo nuestros controles alineados con las normas que nos aplican."],
      pt: ["governança, risco e conformidade", "Ela fortaleceria a forma como avalio riscos, preparo auditorias e mantenho nossos controles alinhados às normas que se aplicam a nós."],
      fr: ["gouvernance, risque et conformité", "Elle renforcerait ma manière d'évaluer les risques, de préparer les audits et de garder nos contrôles conformes aux réglementations applicables."],
      de: ["Governance, Risiko und Compliance", "Sie würde stärken, wie ich Risiken bewerte, Audits vorbereite und unsere Kontrollen an den für uns geltenden Vorschriften ausrichte."],
    },
    "Security & Risk Management": {
      en: ["security and risk management", "It would give me a common framework to manage security risk across the organisation and to communicate it clearly to management."],
      es: ["gestión de la seguridad y del riesgo", "Me daría un marco común para gestionar el riesgo de seguridad en toda la organización y comunicarlo con claridad a la dirección."],
      pt: ["gestão de segurança e de riscos", "Ela me daria uma estrutura comum para gerir o risco de segurança em toda a organização e comunicar esse risco com clareza à direção."],
      fr: ["gestion de la sécurité et des risques", "Elle me donnerait un cadre commun pour gérer le risque de sécurité dans toute l'organisation et le présenter clairement à la direction."],
      de: ["Sicherheitsmanagement und Risikomanagement", "Sie würde mir einen gemeinsamen Rahmen geben, um Sicherheitsrisiken in der gesamten Organisation zu steuern und der Leitung klar zu vermitteln."],
    },
    "Communication & Network Security": {
      en: ["network security", "It would help me build and protect a more reliable network and solve connectivity and security problems faster."],
      es: ["seguridad de redes", "Me ayudaría a construir y proteger una red más confiable y a resolver con mayor rapidez los problemas de conectividad y de seguridad."],
      pt: ["segurança de redes", "Ela me ajudaria a construir e proteger uma rede mais confiável e a resolver mais rápido problemas de conectividade e de segurança."],
      fr: ["sécurité des réseaux", "Elle m'aiderait à construire et protéger un réseau plus fiable et à résoudre plus vite les problèmes de connectivité et de sécurité."],
      de: ["Netzwerksicherheit", "Sie würde mir helfen, ein zuverlässigeres Netzwerk aufzubauen und zu schützen und Verbindungsprobleme und Sicherheitsprobleme schneller zu lösen."],
    },
    "Software Security": {
      en: ["software security", "It would help me catch security flaws while software is being built, when they cost the least to fix."],
      es: ["seguridad del software", "Me ayudaría a detectar fallas de seguridad mientras el software se desarrolla, que es cuando menos cuesta corregirlas."],
      pt: ["segurança de software", "Ela me ajudaria a detectar falhas de segurança enquanto o software é desenvolvido, quando custam menos para corrigir."],
      fr: ["sécurité logicielle", "Elle m'aiderait à repérer les failles de sécurité pendant le développement, au moment où leur correction coûte le moins."],
      de: ["Softwaresicherheit", "Sie würde mir helfen, Sicherheitsmängel schon während der Entwicklung zu finden, wenn ihre Behebung am wenigsten kostet."],
    },
    "Incident Handling": {
      en: ["incident response", "It would prepare me to lead our response to a security incident and reduce its impact and its cost."],
      es: ["respuesta a incidentes", "Me prepararía para conducir nuestra respuesta ante un incidente de seguridad y reducir su impacto y su costo."],
      pt: ["resposta a incidentes", "Ela me prepararia para conduzir nossa resposta a um incidente de segurança e reduzir seu impacto e seu custo."],
      fr: ["réponse aux incidents", "Elle me préparerait à conduire notre réponse à un incident de sécurité et à en réduire l'impact et le coût."],
      de: ["Reaktion auf Sicherheitsvorfälle", "Sie würde mich darauf vorbereiten, unsere Reaktion auf einen Sicherheitsvorfall zu leiten und dessen Auswirkungen und Kosten zu verringern."],
    },
    "Security Architecture & Engineering": {
      en: ["security architecture", "It would help me design systems that are secure from the start instead of adding controls after the fact."],
      es: ["arquitectura de seguridad", "Me ayudaría a diseñar sistemas seguros desde el inicio en lugar de agregar controles después."],
      pt: ["arquitetura de segurança", "Ela me ajudaria a projetar sistemas seguros desde o início em vez de acrescentar controles depois."],
      fr: ["architecture de sécurité", "Elle m'aiderait à concevoir des systèmes sûrs dès le départ au lieu d'ajouter des contrôles après coup."],
      de: ["Sicherheitsarchitektur", "Sie würde mir helfen, Systeme von Anfang an sicher zu entwerfen, statt Kontrollen nachträglich hinzuzufügen."],
    },
    "OSINT": {
      en: ["open source intelligence", "It would let me gather and verify public information about threats and exposure in a lawful and methodical way."],
      es: ["inteligencia de fuentes abiertas", "Me permitiría reunir y verificar información pública sobre amenazas y exposición de manera legal y metódica."],
      pt: ["inteligência de fontes abertas", "Ela me permitiria reunir e verificar informações públicas sobre ameaças e exposição de forma legal e metódica."],
      fr: ["renseignement en sources ouvertes", "Elle me permettrait de recueillir et vérifier des informations publiques sur les menaces et l'exposition de manière légale et méthodique."],
      de: ["Open Source Intelligence", "Sie würde es mir ermöglichen, öffentliche Informationen über Bedrohungen und Angriffsflächen rechtmäßig und methodisch zu sammeln und zu prüfen."],
    },
    "Exploitation": {
      en: ["exploit development and advanced testing", "It would deepen my understanding of how real attacks work, which makes our defences and our testing more realistic."],
      es: ["explotación y pruebas avanzadas", "Profundizaría mi comprensión de cómo funcionan los ataques reales, lo que vuelve más realistas nuestras defensas y nuestras pruebas."],
      pt: ["exploração e testes avançados", "Ela aprofundaria minha compreensão de como funcionam os ataques reais, o que torna nossas defesas e nossos testes mais realistas."],
      fr: ["exploitation et tests avancés", "Elle approfondirait ma compréhension du fonctionnement des attaques réelles, ce qui rend nos défenses et nos tests plus réalistes."],
      de: ["Entwicklung von Exploits und fortgeschrittene Tests", "Sie würde mein Verständnis dafür vertiefen, wie echte Angriffe ablaufen, und damit unsere Abwehr und unsere Tests realistischer machen."],
    },
    "ICS/IoT": {
      en: ["industrial control systems and IoT security", "It would help me protect operational technology where an incident can stop production or affect physical safety."],
      es: ["seguridad de sistemas de control industrial e IoT", "Me ayudaría a proteger la tecnología operativa, donde un incidente puede detener la producción o afectar la seguridad física."],
      pt: ["segurança de sistemas de controle industrial e IoT", "Ela me ajudaria a proteger a tecnologia operacional, onde um incidente pode parar a produção ou afetar a segurança física."],
      fr: ["sécurité des systèmes industriels et de l'IoT", "Elle m'aiderait à protéger les technologies opérationnelles, où un incident peut arrêter la production ou toucher la sécurité physique."],
      de: ["Sicherheit industrieller Steuerungssysteme und IoT", "Sie würde mir helfen, Betriebstechnik zu schützen, bei der ein Vorfall die Produktion stoppen oder die physische Sicherheit gefährden kann."],
    },
    "IAM": {
      en: ["identity and access management", "It would help me make sure the right people have the right access, which is the basis of most security controls."],
      es: ["gestión de identidades y accesos", "Me ayudaría a garantizar que cada persona tenga el acceso que corresponde, que es la base de la mayoría de los controles de seguridad."],
      pt: ["gestão de identidades e acessos", "Ela me ajudaria a garantir que cada pessoa tenha o acesso adequado, que é a base da maioria dos controles de segurança."],
      fr: ["gestion des identités et des accès", "Elle m'aiderait à garantir que chaque personne dispose des accès appropriés, ce qui est la base de la plupart des contrôles de sécurité."],
      de: ["Identitätsverwaltung und Zugriffsverwaltung", "Sie würde mir helfen sicherzustellen, dass die richtigen Personen die richtigen Zugriffe haben, was die Grundlage der meisten Sicherheitskontrollen ist."],
    },
    "Cyber Threat Intelligence": {
      en: ["cyber threat intelligence", "It would help me turn information about attackers into priorities that focus our defence where it matters most."],
      es: ["inteligencia de amenazas", "Me ayudaría a convertir la información sobre atacantes en prioridades que concentren nuestra defensa donde más importa."],
      pt: ["inteligência de ameaças", "Ela me ajudaria a transformar informações sobre atacantes em prioridades que concentrem nossa defesa onde mais importa."],
      fr: ["renseignement sur les menaces", "Elle m'aiderait à transformer l'information sur les attaquants en priorités qui concentrent notre défense là où elle compte le plus."],
      de: ["Cyber Threat Intelligence", "Sie würde mir helfen, Informationen über Angreifer in Prioritäten zu übersetzen, die unsere Abwehr dort bündeln, wo es am meisten zählt."],
    },
    "*nix": {
      en: ["Linux and Unix administration", "It would make me more effective at running and securing the Linux and Unix systems we depend on."],
      es: ["administración de Linux y Unix", "Me haría más eficaz en la operación y protección de los sistemas Linux y Unix de los que dependemos."],
      pt: ["administração de Linux e Unix", "Ela me tornaria mais eficaz na operação e proteção dos sistemas Linux e Unix dos quais dependemos."],
      fr: ["administration Linux et Unix", "Elle me rendrait plus efficace dans l'exploitation et la sécurisation des systèmes Linux et Unix dont nous dépendons."],
      de: ["Administration von Linux und Unix", "Sie würde mich wirksamer im Betrieb und in der Absicherung der Systeme unter Linux und Unix machen, auf die wir angewiesen sind."],
    },
    "Asset Security": {
      en: ["asset and data security", "It would help me classify and protect our information according to its value and its legal obligations."],
      es: ["seguridad de activos y datos", "Me ayudaría a clasificar y proteger nuestra información según su valor y sus obligaciones legales."],
      pt: ["segurança de ativos e dados", "Ela me ajudaria a classificar e proteger nossas informações de acordo com seu valor e suas obrigações legais."],
      fr: ["sécurité des actifs et des données", "Elle m'aiderait à classer et protéger nos informations selon leur valeur et leurs obligations légales."],
      de: ["Schutz von Werten und Daten", "Sie würde mir helfen, unsere Informationen nach ihrem Wert und ihren rechtlichen Pflichten einzustufen und zu schützen."],
    },
    "SABSA": {
      en: ["business driven security architecture", "It would help me tie security decisions directly to business goals and risk."],
      es: ["arquitectura de seguridad orientada al negocio", "Me ayudaría a vincular las decisiones de seguridad directamente con los objetivos y los riesgos del negocio."],
      pt: ["arquitetura de segurança orientada ao negócio", "Ela me ajudaria a ligar as decisões de segurança diretamente aos objetivos e aos riscos do negócio."],
      fr: ["architecture de sécurité orientée métier", "Elle m'aiderait à relier directement les décisions de sécurité aux objectifs et aux risques de l'organisation."],
      de: ["geschäftsorientierte Sicherheitsarchitektur", "Sie würde mir helfen, Sicherheitsentscheidungen direkt mit Geschäftszielen und Risiken zu verbinden."],
    },
    "F5": {
      en: ["application delivery", "It would help me run and secure the application delivery platform our services rely on."],
      es: ["entrega de aplicaciones", "Me ayudaría a operar y proteger la plataforma de entrega de aplicaciones de la que dependen nuestros servicios."],
      pt: ["entrega de aplicações", "Ela me ajudaria a operar e proteger a plataforma de entrega de aplicações da qual nossos serviços dependem."],
      fr: ["distribution d'applications", "Elle m'aiderait à exploiter et sécuriser la plateforme de distribution d'applications dont dépendent nos services."],
      de: ["Application Delivery", "Sie würde mir helfen, die Plattform für die Auslieferung von Anwendungen zu betreiben und abzusichern, auf die unsere Dienste angewiesen sind."],
    },
  };

  const T = {
    en: {
      locale: "en-US", subject: c => `Subject: Request for funding of the ${c.name} certification`,
      dear: n => (n ? `Dear ${n},` : "Dear Sir or Madam,"),
      open: c => `I am writing to request funding for the ${c.name} (${c.acronym}) certification, issued by ${c.vendor}.`,
      about: (c, lv, area) => `It is a certification at the ${lv} level in the area of ${area}.`,
      hands: "The exam is practical and assesses applied skills, not only theory.",
      exam: (m, n) => (n > 1 ? `It requires ${n} exams.` : m ? `The exam lasts ${m} minutes.` : ""),
      valid: y => `It remains valid for ${y} ${y === 1 ? "year" : "years"}, after which it must be renewed.`,
      dod: "It is approved under the United States Department of Defense DoD 8140 framework, which is widely used as a reference for cybersecurity roles.",
      cost: p => `The exam fee published by the issuer is ${p}.`,
      renew: p => `Renewal costs ${p} per year.`,
      linksIntro: "For reference, please find the following information:",
      commit: "I commit to preparing for the exam with dedication and to sharing what I learn with the team.",
      close: "I remain at your disposal to discuss any detail of this request. Thank you for your time and consideration.",
      sign: "Yours sincerely,",
    },
    es: {
      locale: "es-AR", subject: c => `Asunto: Solicitud de financiamiento de la certificación ${c.name}`,
      dear: n => (n ? `Estimado/a ${n}:` : "A quien corresponda:"),
      open: c => `Me dirijo a usted para solicitar el financiamiento de la certificación ${c.name} (${c.acronym}), emitida por ${c.vendor}.`,
      about: (c, lv, area) => `Se trata de una certificación de nivel ${lv} en el área de ${area}.`,
      hands: "El examen es práctico y evalúa habilidades aplicadas, no solo conocimientos teóricos.",
      exam: (m, n) => (n > 1 ? `Requiere aprobar ${n} exámenes.` : m ? `El examen tiene una duración de ${m} minutos.` : ""),
      valid: y => `Tiene una vigencia de ${y} ${y === 1 ? "año" : "años"}, tras lo cual debe renovarse.`,
      dod: "Está aprobada dentro del marco DoD 8140 del Departamento de Defensa de los Estados Unidos, una referencia ampliamente utilizada para los roles de ciberseguridad.",
      cost: p => `El costo del examen publicado por el emisor es de ${p}.`,
      renew: p => `La renovación tiene un costo de ${p} por año.`,
      linksIntro: "Como referencia, adjunto la siguiente información:",
      commit: "Me comprometo a preparar el examen con dedicación y a compartir lo aprendido con el equipo.",
      close: "Quedo a su disposición para ampliar cualquier detalle de esta solicitud. Agradezco desde ya su tiempo y consideración.",
      sign: "Atentamente,",
    },
    pt: {
      locale: "pt-BR", subject: c => `Assunto: Solicitação de financiamento da certificação ${c.name}`,
      dear: n => (n ? `Prezado(a) ${n},` : "A quem possa interessar,"),
      open: c => `Venho por meio desta solicitar o financiamento da certificação ${c.name} (${c.acronym}), emitida por ${c.vendor}.`,
      about: (c, lv, area) => `É uma certificação de nível ${lv} na área de ${area}.`,
      hands: "O exame é prático e avalia habilidades aplicadas, não apenas conhecimento teórico.",
      exam: (m, n) => (n > 1 ? `Exige a aprovação em ${n} exames.` : m ? `O exame tem duração de ${m} minutos.` : ""),
      valid: y => `Ela tem validade de ${y} ${y === 1 ? "ano" : "anos"}, após os quais deve ser renovada.`,
      dod: "Ela é aprovada no âmbito do DoD 8140 do Departamento de Defesa dos Estados Unidos, uma referência amplamente usada para funções de cibersegurança.",
      cost: p => `O valor do exame publicado pelo emissor é de ${p}.`,
      renew: p => `A renovação custa ${p} por ano.`,
      linksIntro: "Como referência, seguem as seguintes informações:",
      commit: "Eu me comprometo a preparar o exame com dedicação e a compartilhar o que aprender com a equipe.",
      close: "Permaneço à disposição para esclarecer qualquer detalhe desta solicitação. Agradeço desde já pelo seu tempo e consideração.",
      sign: "Atenciosamente,",
    },
    fr: {
      locale: "fr-FR", subject: c => `Objet : Demande de financement de la certification ${c.name}`,
      dear: () => "Madame, Monsieur,",
      open: c => `Je me permets de vous solliciter afin d'obtenir le financement de la certification ${c.name} (${c.acronym}), délivrée par ${c.vendor}.`,
      about: (c, lv, area) => `Il s'agit d'une certification de niveau ${lv} dans le domaine suivant : ${area}.`,
      hands: "L'examen est pratique et évalue des compétences appliquées, pas seulement des connaissances théoriques.",
      exam: (m, n) => (n > 1 ? `Elle nécessite la réussite de ${n} examens.` : m ? `L'examen dure ${m} minutes.` : ""),
      valid: y => `Elle est valable ${y} ${y === 1 ? "an" : "ans"}, après quoi elle doit être renouvelée.`,
      dod: "Elle est reconnue dans le cadre DoD 8140 du Département de la Défense américain, une référence largement utilisée pour les métiers de la cybersécurité.",
      cost: p => `Le tarif de l'examen publié par l'organisme est de ${p}.`,
      renew: p => `Le renouvellement coûte ${p} par an.`,
      linksIntro: "À titre de référence, vous trouverez les informations suivantes :",
      commit: "Je m'engage à préparer l'examen avec sérieux et à partager mes acquis avec l'équipe.",
      close: "Je reste à votre disposition pour tout complément d'information. Je vous remercie par avance de l'attention portée à cette demande.",
      sign: "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
    },
    de: {
      locale: "de-DE", subject: c => `Betreff: Antrag auf Finanzierung der Zertifizierung ${c.name}`,
      dear: n => (n ? `Sehr geehrte/r ${n},` : "Sehr geehrte Damen und Herren,"),
      open: c => `hiermit bitte ich um die Finanzierung der Zertifizierung ${c.name} (${c.acronym}), die von ${c.vendor} vergeben wird.`,
      about: (c, lv, area) => `Es handelt sich um eine Zertifizierung auf ${lv}niveau im Bereich ${area}.`,
      hands: "Die Prüfung ist praktisch und bewertet angewandte Fähigkeiten, nicht nur theoretisches Wissen.",
      exam: (m, n) => (n > 1 ? `Sie erfordert das Bestehen von ${n} Prüfungen.` : m ? `Die Prüfung dauert ${m} Minuten.` : ""),
      valid: y => `Sie ist ${y} ${y === 1 ? "Jahr" : "Jahre"} gültig und muss danach erneuert werden.`,
      dod: "Sie ist im Rahmen von DoD 8140 des Verteidigungsministeriums der Vereinigten Staaten anerkannt, einer weithin genutzten Referenz für Rollen in der Cybersicherheit.",
      cost: p => `Die vom Anbieter veröffentlichte Prüfungsgebühr beträgt ${p}.`,
      renew: p => `Die Erneuerung kostet ${p} pro Jahr.`,
      linksIntro: "Zur Information füge ich folgende Angaben bei:",
      commit: "Ich verpflichte mich, mich gewissenhaft auf die Prüfung vorzubereiten und das Gelernte mit dem Team zu teilen.",
      close: "Für Rückfragen zu diesem Antrag stehe ich Ihnen gerne zur Verfügung. Vielen Dank für Ihre Zeit und Ihre Prüfung.",
      sign: "Mit freundlichen Grüßen",
    },
  };

  let certs = new Map();
  const money = (v, cur, locale) => {
    try { return new Intl.NumberFormat(locale, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(v); }
    catch { return `${cur} ${v}`; }
  };
  const safeUrl = s => {
    try { const u = new URL(String(s).trim()); return /^https?:$/.test(u.protocol) ? u.href : ""; } catch { return ""; }
  };
  const clean = (s, max = 200) => String(s || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

  function letter() {
    const lang = T[form.lang.value] ? form.lang.value : "en";
    const L = T[lang];
    const c = certs.get(form.cert.value);
    out.replaceChildren();
    const font = ["serif", "book", "sans"].includes(form.font.value) ? form.font.value : "serif";
    const paper = ["a4", "letter", "legal"].includes(form.paper.value) ? form.paper.value : "a4";
    const size = ["10", "11", "12", "13", "14"].includes(form.size.value) ? form.size.value : "12";
    const align = form.align.value === "justify" ? "justify" : "left";
    out.className = `lt-letter font-${font} paper-${paper} size-${size} align-${align}`;
    if (!c) return;
    const add = (tag, text, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; out.append(e); return e; };

    const logo = $("lt-logo-preview");
    if (logo && logo.getAttribute("src") && !logo.hidden) { const img = document.createElement("img"); img.src = logo.src; img.alt = ""; img.className = "lt-logo"; out.append(img); }

    const place = clean(form.place.value, 80);
    const date = new Intl.DateTimeFormat(L.locale, { dateStyle: "long" }).format(new Date());
    add("p", place ? `${place}, ${date}` : date, "lt-date");

    const rName = clean(form.rname.value, 120), rRole = clean(form.rrole.value, 120), org = clean(form.org.value, 120);
    const to = [rName, rRole, org].filter(Boolean);
    if (to.length) { const p = document.createElement("p"); p.className = "lt-to"; to.forEach((t, i) => { if (i) p.append(document.createElement("br")); p.append(t); }); out.append(p); }

    add("p", L.subject(c), "lt-subject");
    add("p", L.dear(rName));

    const lv = LEVELS[lang][c.level] || c.level;
    const area = (D[c.domain] && D[c.domain][lang]) || [c.domain, ""];
    add("p", [L.open(c), L.about(c, lv, area[0]), c.hands_on ? L.hands : "", L.exam(c.duration_min, c.exam_count)].filter(Boolean).join(" "));
    if (area[1]) add("p", lang === "es" ? "Esta certificación " + area[1][0].toLowerCase() + area[1].slice(1) : area[1]);

    const price = c.price_original && c.currency && c.currency !== "USD" ? money(c.price_original, c.currency, L.locale) : c.price_usd ? money(c.price_usd, "USD", L.locale) : "";
    add("p", [price ? L.cost(price) : "", c.validity_years ? L.valid(c.validity_years) : "", c.renewal_cost ? L.renew(money(c.renewal_cost, "USD", L.locale)) : "", c.dod_8140 ? L.dod : ""].filter(Boolean).join(" "));

    const links = [safeUrl(c.url), ...form.links.value.split(/\s+/).map(safeUrl)].filter(Boolean).filter((u, i, a) => a.indexOf(u) === i).slice(0, 8);
    if (links.length) {
      add("p", L.linksIntro);
      const ul = document.createElement("ul"); ul.className = "lt-links";
      for (const u of links) { const li = document.createElement("li"); const a = document.createElement("a"); a.href = u; a.rel = "noopener noreferrer"; a.textContent = u; li.append(a); ul.append(li); }
      out.append(ul);
    }

    add("p", L.commit);
    add("p", L.close);
    add("p", L.sign, "lt-sign");
    const name = clean(form.name.value, 120), role = clean(form.role.value, 120);
    if (name || role) { const p = document.createElement("p"); p.className = "lt-signer"; [name, role].filter(Boolean).forEach((t, i) => { if (i) p.append(document.createElement("br")); p.append(t); }); out.append(p); }

    requestAnimationFrame(fit);
    document.title = `${c.acronym} ${lang === "en" ? "funding request" : lang === "es" ? "solicitud de financiamiento" : lang === "pt" ? "solicitação de financiamento" : lang === "fr" ? "demande de financement" : "Finanzierungsantrag"}`;
  }

  // The preview is laid out at the real page size (so line breaks match the
  // PDF) and scaled down to fit the column.
  const stage = $("lt-stage");
  function fit() {
    if (!stage) return;
    out.style.transform = "none";
    const k = Math.min(1, stage.clientWidth / out.offsetWidth);
    out.style.transform = `scale(${k})`;
    stage.style.height = Math.ceil(out.offsetHeight * k) + "px";
  }
  if (stage && "ResizeObserver" in window) new ResizeObserver(fit).observe(stage);
  window.addEventListener("beforeprint", () => { out.style.transform = "none"; });
  window.addEventListener("afterprint", fit);

  // Logo: a local image file only (PNG, JPEG or WebP, at most 2 MB). It is
  // shown from a blob URL in this tab and never leaves the browser.
  let blobUrl = "";
  form.logo.addEventListener("change", () => {
    const f = form.logo.files && form.logo.files[0];
    const img = $("lt-logo-preview"), err = $("lt-logo-err");
    if (blobUrl) URL.revokeObjectURL(blobUrl), (blobUrl = "");
    img.hidden = true; img.removeAttribute("src"); err.textContent = "";
    if (f) {
      if (!/^image\/(png|jpeg|webp)$/.test(f.type)) err.textContent = "Use a PNG, JPEG or WebP image.";
      else if (f.size > 2 * 1024 * 1024) err.textContent = "The image must be 2 MB or smaller.";
      else { blobUrl = URL.createObjectURL(f); img.src = blobUrl; img.hidden = false; }
      if (err.textContent) form.logo.value = "";
    }
    const fn = $("lt-file-name"); if (fn) fn.textContent = blobUrl && f ? f.name.slice(0, 60) : "No image";
    img.onload = letter;
    letter();
  });
  $("lt-logo-clear")?.addEventListener("click", () => { form.logopick.value = ""; form.logopick.dispatchEvent(new Event("change", { bubbles: true })); });

  // Logo list: the vendor logos the site already ships (images/), plus an
  // upload option. A listed logo is a same-origin file name from logo.js.
  const LOGO_FILE = /^[a-z0-9_]+\.(webp|svg|png)$/;
  let logoFiles = {};
  function pickLogo() {
    const v = form.logopick.value, img = $("lt-logo-preview"), row = $("lt-file-row");
    row.hidden = v !== "upload";
    if (v === "upload") { if (!blobUrl) { img.hidden = true; img.removeAttribute("src"); } else { img.src = blobUrl; img.hidden = false; } }
    else if (LOGO_FILE.test(v) && Object.values(logoFiles).includes(v)) { img.onload = letter; img.src = new URL("images/" + v, base).href; img.hidden = false; }
    else { img.hidden = true; img.removeAttribute("src"); }
    letter();
  }
  form.logopick.addEventListener("change", pickLogo);

  form.addEventListener("input", letter);
  form.addEventListener("change", e => {
    if (e.target.name === "cert" && ID.test(e.target.value)) {
      history.replaceState(null, "", "#" + e.target.value);
      if (form.logopick.value !== "upload") { form.logopick.value = logoFiles[(certs.get(e.target.value)?.vendor || "").toLowerCase()] || ""; pickLogo(); return; }
    }
    if (e.target.name !== "logopick") letter();
  });
  form.addEventListener("submit", e => e.preventDefault());
  $("lt-print").addEventListener("click", () => { letter(); window.print(); });

  fetch(new URL("data/certs.json", base), { credentials: "omit" }).then(r => r.json()).then(list => {
    const sel = form.cert;
    const sorted = list.filter(c => c && ID.test(c.id)).sort((a, b) => a.acronym.localeCompare(b.acronym));
    certs = new Map(sorted.map(c => [c.id, c]));
    sel.replaceChildren(...sorted.map(c => { const o = document.createElement("option"); o.value = c.id; o.textContent = `${c.acronym} · ${c.name}`; return o; }));
    const want = decodeURIComponent(location.hash.slice(1));
    if (ID.test(want) && certs.has(want)) sel.value = want;
    const lang = (new URLSearchParams(location.search).get("lang") || navigator.language || "en").slice(0, 2).toLowerCase();
    if (T[lang]) form.lang.value = lang;
    // US and Canada use Letter, everyone else A4.
    if (/-(US|CA)$/i.test(navigator.language || "")) form.paper.value = "letter";
    letter();
    // Same drop-down as the app, with search.
    import(new URL("assets/js/logo.js", base).href).then(({ VENDOR_IMAGE }) => {
      logoFiles = VENDOR_IMAGE || {};
      const names = Object.keys(logoFiles).sort((a, b) => a.localeCompare(b));
      const title = n => n.replace(/\b[a-z]/g, ch => ch.toUpperCase()).replace(/^(Aws|Isc2|Isaca|Iapp|Ine|Lpi|Isa|Csa|Cncf|Mcsi|Giac|Sans|Crest|Arcx|Tcm)\b/, w => w.toUpperCase());
      form.logopick.replaceChildren(
        new Option("No logo", ""),
        ...names.filter(n => LOGO_FILE.test(logoFiles[n])).map(n => new Option(title(n), logoFiles[n])),
        new Option("Upload my own image…", "upload"),
      );
      const own = logoFiles[(certs.get(form.cert.value)?.vendor || "").toLowerCase()];
      if (own) form.logopick.value = own;
      pickLogo();
    }).catch(() => {});
    import(new URL("assets/js/picker.js", base).href).then(({ enhanceSelect }) => {
      enhanceSelect(form.cert, { search: true, placeholder: "Search certification" });
      enhanceSelect(form.lang, { search: true, placeholder: "Search language" });
      enhanceSelect(form.font);
      enhanceSelect(form.paper);
      enhanceSelect(form.size);
      enhanceSelect(form.align);
      enhanceSelect(form.logopick, { search: true, placeholder: "Search logo" });
    }).catch(() => {});
  }).catch(() => { out.textContent = "The certification list could not be loaded."; });
})();
