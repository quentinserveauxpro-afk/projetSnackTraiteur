// Créneaux de commande, partagés par le site (affichage) et l'API (contrôle).
// Heure locale de La Réunion. Les heures de retrait viennent de la maquette.

export const FUSEAU = 'Indian/Reunion';

// Interrupteur du contrôle des horaires de service.
// false : les commandes sont acceptées à toute heure (site et API).
// true  : commandes seulement pendant les créneaux de SERVICES ci-dessous.
// Le calcul des créneaux reste en place ; il suffit de repasser à true.
export const CONTROLE_HORAIRES = false;

// Bandeau et retrait affichés quand le contrôle des horaires est désactivé.
export const BANDEAU_SANS_HORAIRES = {
  ouvert: true,
  texte: 'Commandes ouvertes. Retrait au snack, paiement en espèces.',
};
export const SERVICE_SANS_HORAIRES = {
  id: 'libre',
  retrait: 'Retrait au snack, paiement en espèces.',
  confirmation: 'Retrait au snack',
};

export const SERVICES = [
  {
    id: 'midi',
    debut: '09:00',
    fin: '11:00',
    retrait: 'Service du midi, retrait de 11 h à 14 h.',
    confirmation: 'Retrait le midi, 11 h à 14 h',
  },
  {
    id: 'soir',
    debut: '17:00',
    fin: '21:00',
    retrait: 'Service du soir, retrait jusqu’à 21 h.',
    confirmation: 'Retrait le soir, jusqu’à 21 h',
  },
];

// Compatibilité : liste simple des créneaux.
export const CRENEAUX = SERVICES.map(({ debut, fin }) => ({ debut, fin }));

function enMinutes(hhmm) {
  const [heures, minutes] = hhmm.split(':').map(Number);
  return heures * 60 + minutes;
}

export function minutesLocales(date = new Date(), fuseau = FUSEAU) {
  const parties = new Intl.DateTimeFormat('fr-FR', {
    timeZone: fuseau,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const heures = Number(parties.find((p) => p.type === 'hour').value);
  const minutes = Number(parties.find((p) => p.type === 'minute').value);
  return heures * 60 + minutes;
}

export function serviceEnCours(date = new Date(), fuseau = FUSEAU) {
  const maintenant = minutesLocales(date, fuseau);
  return SERVICES.find((s) => maintenant >= enMinutes(s.debut) && maintenant < enMinutes(s.fin)) ?? null;
}

export function priseDeCommandeOuverte(date = new Date(), fuseau = FUSEAU) {
  return serviceEnCours(date, fuseau) !== null;
}

// Message du bandeau horaire (maquettes M1 et M5).
export function bandeauHoraire(date = new Date(), fuseau = FUSEAU) {
  const service = serviceEnCours(date, fuseau);
  if (service) {
    const fin = service.fin.replace(':00', ' h');
    return {
      ouvert: true,
      texte: `Commandes ouvertes jusqu'à ${fin}. Retrait au snack, paiement en espèces.`,
    };
  }
  const maintenant = minutesLocales(date, fuseau);
  if (maintenant < enMinutes('09:00')) {
    return {
      ouvert: false,
      texte: 'Commandes fermées. Ouverture à 9 h pour le service du midi.',
    };
  }
  if (maintenant < enMinutes('17:00')) {
    return {
      ouvert: false,
      texte: 'Commandes du midi fermées. Réouverture à 17 h pour le service du soir.',
    };
  }
  return {
    ouvert: false,
    texte: 'Commandes fermées. Réouverture demain à 9 h.',
  };
}
