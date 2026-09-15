/**
 * Every piece of text, date, address and photo on the site lives here.
 * Edit this file to make the template your own — nothing else needs to change.
 *
 * `tradition` on an event is one of: 'gujarati' | 'bengali' | 'both'.
 * It drives the ritual filter tabs and the colour accent on each card.
 */

export const config = {
  /* ---------------------------------------------------------------- couple */
  couple: {
    // The order here is the order the names appear in the hero.
    groom: {
      name: 'Rohan',
      fullName: 'Rohan Desai',
      script: 'રોહન',            // Gujarati
      scriptLang: 'gu',
      side: 'gujarati',
      parents: 'Son of Nilesh & Falguni Desai, Ahmedabad',
      about:
        'Grew up on his Ba’s undhiyu and his father’s garba playlist. ' +
        'Builds bridges for a living, and has been building one between two ' +
        'families since the day he met Ananya.',
    },
    bride: {
      name: 'Ananya',
      fullName: 'Ananya Chatterjee',
      script: 'অনন্যা',           // Bengali
      scriptLang: 'bn',
      side: 'bengali',
      parents: 'Daughter of Subhro & Rituparna Chatterjee, Kolkata',
      about:
        'Raised in a house where every argument was settled over kosha mangsho. ' +
        'Reads too much, sleeps too little, and can now make dhokla that her ' +
        'future mother-in-law approves of.',
    },
  },

  hashtag: '#RohanWedsAnanya',

  /* ---------------------------------------------------------------- timing */
  // ISO 8601 with offset. Drives the countdown and the "save the date" line.
  weddingDate: '2026-12-06T19:30:00+05:30',
  dateLine: 'Sunday, 6 December 2026',
  cityLine: 'Kolkata · Ahmedabad',

  /* ------------------------------------------------------------ invitation */
  invitation: {
    blessingGu: 'શ્રી ગણેશાય નમઃ',  // Shri Ganeshaya Namah
    blessingBn: 'শুভ বিবাহ',                                  // Shubho Bibaho
    heading: 'Together with our families',
    body:
      'One wedding, two languages, and an unreasonable number of meals. ' +
      'We would be honoured to have you with us as a Gujarati boy and a ' +
      'Bengali girl work out whose rituals go first — and then do both.',
    signoff: 'With love, and a lot of marigolds',
  },

  /* ----------------------------------------------------------------- story */
  story: [
    {
      date: 'March 2019',
      title: 'A badly lit coffee shop',
      text:
        'Introduced by a mutual friend who insisted we would either get married ' +
        'or never speak again. She was right about one of those.',
    },
    {
      date: 'October 2021',
      title: 'Durga Pujo, Ballygunge',
      text:
        'Rohan ate his first bhog, mispronounced "ashtami" four times, and was ' +
        'quietly adopted by half of the para.',
    },
    {
      date: 'September 2023',
      title: 'Navratri, Ahmedabad',
      text:
        'Ananya learned dodhiya in an evening and out-danced everyone by night ' +
        'three. The Desai household has not stopped bringing it up since.',
    },
    {
      date: 'February 2026',
      title: 'The question',
      text:
        'Asked on a Kolkata rooftop at 2am, with a ring that had been in a ' +
        'coat pocket for eleven days waiting for the right silence.',
    },
  ],

  /* ---------------------------------------------------------------- events */
  events: [
    {
      tradition: 'gujarati',
      name: 'Ganesh Sthapana & Griha Shanti',
      script: 'ગણેશ સ્થાપના',
      scriptLang: 'gu',
      date: 'Wed, 2 December 2026',
      time: '9:00 AM',
      venue: 'Desai Residence, Satellite, Ahmedabad',
      dress: 'Traditional Indian',
      note:
        'The first ritual of any Gujarati wedding — Lord Ganesh is invited ' +
        'before anyone else is, to clear the way for everything that follows.',
    },
    {
      tradition: 'bengali',
      name: 'Aiburobhat',
      script: 'আইবুড়োভাত',
      scriptLang: 'bn',
      date: 'Thu, 3 December 2026',
      time: '12:30 PM',
      venue: 'Chatterjee Residence, Ballygunge, Kolkata',
      dress: 'Daytime traditional',
      note:
        'The last meal eaten as an unmarried person, served by the family on a ' +
        'kansa thali. Expect more fish than any one person can finish.',
    },
    {
      tradition: 'gujarati',
      name: 'Mehndi & Pithi',
      script: 'મહેંદી • પીઠી',
      scriptLang: 'gu',
      date: 'Fri, 4 December 2026',
      time: '11:00 AM',
      venue: 'The Courtyard, Hotel Rajmahal, Kolkata',
      dress: 'Yellows, greens, anything you can get haldi on',
      note:
        'Henna for the hands, turmeric paste for everything else. Wear what you ' +
        'are not precious about — the pithi does not negotiate.',
    },
    {
      tradition: 'bengali',
      name: 'Gaye Holud',
      script: 'গায়ে হলুদ',
      scriptLang: 'bn',
      date: 'Fri, 4 December 2026',
      time: '4:00 PM',
      venue: 'The Courtyard, Hotel Rajmahal, Kolkata',
      dress: 'Yellow and white',
      note:
        'Turmeric sent from the groom’s house to the bride’s, then rubbed ' +
        'on by every relative with an opinion. Conch shells, ululation, the works.',
    },
    {
      tradition: 'both',
      name: 'Sangeet & Garba',
      script: 'સંગીત • ગરબા',
      scriptLang: 'gu',
      date: 'Sat, 5 December 2026',
      time: '7:00 PM till late',
      venue: 'Grand Ballroom, Hotel Rajmahal, Kolkata',
      dress: 'Festive — chaniya choli, dhoti, or whatever you can spin in',
      note:
        'Rabindrasangeet for the first hour, dandiya sticks for the rest. Both ' +
        'families have prepared performances and neither will admit to rehearsing.',
    },
    {
      tradition: 'bengali',
      name: 'Bor Boron & Shubho Drishti',
      script: 'শুভ দৃষ্টি',
      scriptLang: 'bn',
      date: 'Sun, 6 December 2026',
      time: '7:30 PM',
      venue: 'Lawn, Hotel Rajmahal, Kolkata',
      dress: 'Wedding finery — red, white and gold',
      note:
        'The groom is welcomed at the gate; the bride is carried in on a piri, ' +
        'circles him seven times, and the betel leaves come down for the first look.',
    },
    {
      tradition: 'both',
      name: 'Mala Badal, Mangal Pheras & Sindoor Daan',
      script: 'મંગળ ફેરા • সিঁদুরদান',
      scriptLang: 'gu',
      date: 'Sun, 6 December 2026',
      time: '9:15 PM (muhurat)',
      venue: 'Mandap, Hotel Rajmahal, Kolkata',
      dress: 'Wedding finery',
      note:
        'The part we argued about for six months and solved by doing all of it: ' +
        'garlands exchanged, four pheras around the fire, and sindoor at the end.',
    },
    {
      tradition: 'bengali',
      name: 'Bou Bhaat & Reception',
      script: 'বৌভাত',
      scriptLang: 'bn',
      date: 'Tue, 8 December 2026',
      time: '7:00 PM',
      venue: 'Riverfront Lawns, Ahmedabad',
      dress: 'Cocktail or Indian formal',
      note:
        'The bride’s first meal served to the groom’s family, followed by ' +
        'a reception where the two menus finally meet on one table.',
    },
  ],

  /* ---------------------------------------------------------------- travel */
  travel: {
    note:
      'Most functions are at Hotel Rajmahal in Kolkata, with the reception in ' +
      'Ahmedabad two days later. We have held rooms at both ends — mention ' +
      'the wedding when you book.',
    stays: [
      {
        name: 'Hotel Rajmahal',
        detail: 'Main venue, Kolkata · group rate until 1 Nov 2026',
        link: '',
      },
      {
        name: 'The Park Street Residency',
        detail: '10 minutes away, Kolkata · a gentler budget',
        link: '',
      },
      {
        name: 'Riverside Grand',
        detail: 'Reception venue, Ahmedabad · shuttle to the lawns',
        link: '',
      },
    ],
    getting: [
      'Fly into Kolkata (CCU) for 2–6 December.',
      'Fly into Ahmedabad (AMD) for the 8 December reception.',
      'Shuttles run between the hotels and every function — times will be in your room.',
    ],
  },

  /* --------------------------------------------------------------- gallery */
  // Drop your own photos into assets/img/ and point `src` at them.
  // Any entry left without a `src` renders as a decorative motif tile.
  gallery: [
    { src: '', alt: 'The coffee shop, 2019', caption: 'Where it started' },
    { src: '', alt: 'Durga Pujo in Ballygunge', caption: 'Pujo, 2021' },
    { src: '', alt: 'Garba night in Ahmedabad', caption: 'Navratri, 2023' },
    { src: '', alt: 'The rooftop proposal', caption: 'She said yes' },
    { src: '', alt: 'Both families, first meeting', caption: 'Two families, one table' },
    { src: '', alt: 'Engagement, Kolkata', caption: 'Ashirbad' },
  ],

  /* ------------------------------------------------------------------ rsvp */
  rsvp: {
    // Paste a form endpoint (Formspree, Getform, Basin, a Google Form action…).
    // Left blank, the form falls back to opening a pre-filled email instead.
    endpoint: '',
    fallbackEmail: 'rsvp@example.com',
    deadline: 'Please reply by 1 November 2026',
  },

  /* ------------------------------------------------------------------- faq */
  faq: [
    {
      q: 'What should I wear?',
      a:
        'Colour, as much as you own. Indian or western both work — the only ' +
        'rule is comfortable shoes for the sangeet, because the garba does not stop early.',
    },
    {
      q: 'I don’t know either family. Will I be lost?',
      a:
        'Every ritual on this page has a one-line explanation, and there will be ' +
        'cousins on hand whose entire job is to tell you when to stand up.',
    },
    {
      q: 'Can I bring my children?',
      a:
        'Yes. There is a supervised room next to the ballroom during the sangeet ' +
        'and the wedding night.',
    },
    {
      q: 'Are the events vegetarian?',
      a:
        'The Gujarati functions are fully vegetarian; the Bengali ones are ' +
        'emphatically not. Both options are marked at every meal.',
    },
    {
      q: 'Gifts?',
      a:
        'Your presence, genuinely. If you insist, a contribution to the school ' +
        'library we are building in Rohan’s grandmother’s name.',
    },
  ],

  /* -------------------------------------------------------------- contacts */
  contacts: [
    { name: 'Meera Desai', role: 'Groom’s sister · Ahmedabad events', phone: '+91 98XXX XXXXX' },
    { name: 'Arko Chatterjee', role: 'Bride’s brother · Kolkata events', phone: '+91 98XXX XXXXX' },
  ],
};
