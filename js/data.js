'use strict';

/* Le Vampire de la nuit — données des zones et questions (fr/en).
   Prévention uniquement : aucun diagnostic, aucun traitement ni dosage.
   Chaque question a un « poids » (weight) utilisé par computeScore (tâche 3)
   et un conseil (advice) affiché quand la réponse est « Non ».
   Pas de statistiques inventées dans les textes. */

(function (VN) {
  var zones = [
    {
      id: 'bedroom',
      icon: '🛏️',
      title: { fr: 'La chambre', en: 'The bedroom' },
      intro: {
        fr: 'Le vampire frappe la nuit, pendant le sommeil. Vérifions ta chambre.',
        en: 'The vampire strikes at night, while you sleep. Let us check your bedroom.'
      },
      questions: [
        {
          id: 'net-used',
          ask: {
            fr: 'Ce soir, tout le monde dormira-t-il sous une moustiquaire imprégnée d\u2019insecticide ?',
            en: 'Tonight, will everyone sleep under an insecticide-treated bed net?'
          },
          weight: 25,
          advice: {
            fr: 'Installe la moustiquaire sur le lit et rentre les bords sous le matelas avant la nuit.',
            en: 'Hang the bed net over the bed and tuck its edges under the mattress before nightfall.'
          }
        },
        {
          id: 'net-good',
          ask: {
            fr: 'Ta moustiquaire est-elle en bon état, sans trous ni déchirures ?',
            en: 'Is your bed net in good condition, with no holes or tears?'
          },
          weight: 15,
          advice: {
            fr: 'Coud ou colmate les trous de la moustiquaire, ou change-la si elle est trop abîmée.',
            en: 'Sew or patch the holes in the bed net, or replace it if it is too damaged.'
          }
        }
      ]
    },
    {
      id: 'windows',
      icon: '🪟',
      title: { fr: 'Les fenêtres', en: 'The windows' },
      intro: {
        fr: 'Les ouvertures laissées ouvertes au crépuscule sont des portes d\u2019entrée pour le vampire.',
        en: 'Openings left open at dusk are doorways for the vampire.'
      },
      questions: [
        {
          id: 'screens-good',
          ask: {
            fr: 'Les fenêtres ont-elles des grillages (moustiquaires) en bon état ?',
            en: 'Do the windows have screens (mesh) in good condition?'
          },
          weight: 10,
          advice: {
            fr: 'Répare ou pose des grillages aux fenêtres de la chambre, surtout là où l\u2019on dort.',
            en: 'Repair or fit window screens, especially in the room where people sleep.'
          }
        },
        {
          id: 'closed-dusk',
          ask: {
            fr: 'Fermez-vous fenêtres et volets entre le crépuscule et l\u2019aube ?',
            en: 'Do you close windows and shutters between dusk and dawn?'
          },
          weight: 5,
          advice: {
            fr: 'Ce soir, ferme fenêtres et volets dès que le soleil descend.',
            en: 'Tonight, close the windows and shutters as soon as the sun goes down.'
          }
        }
      ]
    },
    {
      id: 'door',
      icon: '🚪',
      title: { fr: 'La porte', en: 'The door' },
      intro: {
        fr: 'Une porte ouverte au crépuscule invite le vampire à entrer.',
        en: 'A door left open at dusk invites the vampire in.'
      },
      questions: [
        {
          id: 'door-closed',
          ask: {
            fr: 'La porte d\u2019entrée reste-t-elle fermée en soirée et la nuit ?',
            en: 'Does the front door stay closed in the evening and at night?'
          },
          weight: 10,
          advice: {
            fr: 'Garde la porte fermée le soir, ou ajoute un rideau ou un grillage derrière elle.',
            en: 'Keep the door closed in the evening, or add a curtain or a screen behind it.'
          }
        },
        {
          id: 'covering-clothes',
          ask: {
            fr: 'Le soir, portes-tu des vêtements couvrant bras et jambes à la maison ?',
            en: 'In the evening, do you wear clothes covering arms and legs at home?'
          },
          weight: 5,
          advice: {
            fr: 'En soirée, mets des manches longues et un pantalon pour laisser moins de peau exposée.',
            en: 'In the evening, wear long sleeves and trousers to leave less skin exposed.'
          }
        }
      ]
    },
    {
      id: 'yard',
      icon: '🌳',
      title: { fr: 'La cour', en: 'The yard' },
      intro: {
        fr: 'La cour cache souvent des flaques où le vampire naît et grandit.',
        en: 'The yard often hides puddles where the vampire is born and grows.'
      },
      questions: [
        {
          id: 'standing-water',
          ask: {
            fr: 'As-tu vidé ou retourné les récipients, vieux pneus et boîtes qui gardent de l\u2019eau dans la cour ?',
            en: 'Have you emptied or turned over containers, old tyres and tins that hold water in the yard?'
          },
          weight: 15,
          advice: {
            fr: 'Ce soir, vide et retourne les récipients qui accumulent la pluie, ou couvre-les.',
            en: 'Tonight, empty and turn over the containers that collect rainwater, or cover them.'
          }
        }
      ]
    },
    {
      id: 'water',
      icon: '💧',
      title: { fr: 'Le point d\u2019eau', en: 'The water point' },
      intro: {
        fr: 'L\u2019eau stockée sans couvercle devient un nid pour le vampire.',
        en: 'Stored water left uncovered becomes a nest for the vampire.'
      },
      questions: [
        {
          id: 'water-covered',
          ask: {
            fr: 'Tes réserves d\u2019eau (bassines, bidons, jarres) sont-elles bien couvertes ?',
            en: 'Are your water stores (basins, jerrycans, jars) properly covered?'
          },
          weight: 10,
          advice: {
            fr: 'Couvre tous les récipients d\u2019eau stockée, sans laisser d\u2019espace ouvert pour les moustiques.',
            en: 'Cover every container of stored water, leaving no open gap for mosquitoes.'
          }
        },
        {
          id: 'yard-clean',
          ask: {
            fr: 'La cour et les caniveaux autour de la maison sont-ils dégagés pour que l\u2019eau s\u2019écoule ?',
            en: 'Are the yard and gutters around the house cleared so water can drain away?'
          },
          weight: 5,
          advice: {
            fr: 'Débarrasse les caniveaux et les endroits où l\u2019eau stagne pour qu\u2019elle s\u2019écoule.',
            en: 'Clear the gutters and any spots where water stands so it can flow away.'
          }
        }
      ]
    }
  ];

  // Exposition : window.VN.zones (main.js ajoutera els, i18n, etc.)
  VN.zones = zones;
})(window.VN = window.VN || {});
