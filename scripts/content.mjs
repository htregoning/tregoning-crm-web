// All the words on the public site live here, so they can be edited in one place.
export const COMPANY = {
  brand: 'Tregoning Maintenance',
  legal: 'Tregoning Technical Services LLC',
  phone: '058 585 1190', phoneIntl: '+971585851190', whatsapp: '971585851190',
  email: 'fixit@tregoningmaintenance.com',
  address: ['Office 7, Smartplace Business Center, Suite 222-228', 'The Iridium Building, Umm Suqeim Road', 'Al Barsha, Dubai, UAE'],
  facebook: 'https://www.facebook.com/tregmaint/', instagram: 'https://www.instagram.com/tregoningmaint/',
  googleReview: 'https://g.page/r/CR9uN6d8MfArEAI/review',
  site: 'https://www.tregoningmaintenance.com'
};

export const SERVICES = [
  { slug: 'handyman', name: 'Handyman and repairs', short: 'AC, plumbing, electrical, carpentry, tiling and more, by trained tradespeople.' },
  { slug: 'painting', name: 'Painting', short: 'Interior and exterior painting for apartments, townhouses and villas.' },
  { slug: 'home-improvement', name: 'Home improvement', short: 'Bathrooms, kitchens, tiling, wallpaper and wall panelling.' },
  { slug: 'interior-decoration', name: 'Interior decoration', short: 'Design-led decoration from studio apartments to large villas.' },
  { slug: 'annual-maintenance-contracts', name: 'Annual maintenance contracts', short: 'Homecare for residents and Officecare for businesses.' },
  { slug: 'moving-in-services', name: 'Moving-in services', short: 'A full turnkey service for people moving to or within Dubai.' }
];

export const PAGES = {
  'services': {
    title: 'Maintenance services in Dubai', description: 'Property maintenance, repairs, painting and renovation for villas and apartments across Dubai.',
    h1: 'Maintenance services', lead: 'A skilled team who can offer tailored solutions to all your property needs, from a dripping tap to a full renovation.',
    sections: [
      { h: 'Maintenance contracts', p: ['Annual maintenance contracts for homeowners, tenants and offices, with the packages and prices set out clearly.'], link: ['annual-maintenance-contracts', 'View the contracts'] },
      { h: 'Handyman services', p: ['A team of reputable tradesmen ready to tackle any project or unwanted issue.'], link: ['handyman', 'See what we cover'] },
      { h: 'Upgrades and renovations', p: ['We have upgraded and renovated many properties in Dubai, whether it is a new bathroom, floor or kitchen.'], link: ['home-improvement', 'Home improvement'] }
    ]
  },
  'handyman': {
    title: 'Handyman services in Dubai', description: 'AC cleaning and maintenance, water tank cleaning, painting, electrical, plumbing, carpentry, tiling and ceiling works across Dubai.',
    h1: 'Handyman services', lead: 'Whatever your project, we have a fully trained and professional team of tradespeople ready to help.',
    sections: [{ h: 'What we cover', list: ['AC cleaning, maintenance and installation', 'Water tank cleaning', 'Painting', 'Electrical services', 'Plumbing', 'Water-heating services', 'Carpentry', 'Tiling and masonry', 'Ceiling works'] }]
  },
  'painting': {
    title: 'Interior and exterior painting in Dubai', description: 'Interior and exterior painting for apartments, townhouses and villas in Dubai, prepared and primed for lasting results.',
    h1: 'Painting: interior and exterior', lead: 'Full interior and exterior painting for apartments, townhouses and villas across the city.',
    sections: [
      { h: 'Built for Dubai weather', p: ['We understand the impact harsh weather can have on exterior paintwork. Our team fully prepares and primes each surface to give the paintwork the longest life, so the job does not have to be repeated too often.'] },
      { h: 'Across the city', p: ['We have painted villas and townhouses in a variety of communities, and can advise on the permitted exterior paint codes for each developer.', 'Whether you are moving in or moving out, we provide an expert painting service at budget-friendly prices.'] }
    ]
  },
  'home-improvement': {
    title: 'Home improvement and renovation in Dubai', description: 'Bathroom and kitchen renovation, creative tiling, wallpaper and wall panelling by an in-house team in Dubai.',
    h1: 'Home improvement', lead: 'An efficient, expertly trained team of tradesmen, with clear and realistic timelines for every project.',
    sections: [
      { h: 'Our home improvement services include', list: ['Bathroom renovation', 'Kitchen preparation and installation', 'Creative tiling', 'Wallpaper service', 'Wall panelling'] },
      { h: 'Bathroom renovation', p: ['Full-scale bathroom renovation for a range of budgets and specifications. We have upgraded and installed bathrooms, shower rooms and powder rooms across a range of properties.'], list: ['Turning your ideas into well-designed spaces', 'A full renovation process with in-house designers, tilers, painters, plumbers and handymen', 'Working with all budgets and timeframes', 'On-time completion'] }
    ]
  },
  'interior-decoration': {
    title: 'Interior decoration in Dubai', description: 'Interior decoration for studio apartments, villas and commercial units, from first design ideas to final execution.',
    h1: 'Interior decoration', lead: 'Full-scale interior decoration for a range of projects, from studio apartments to large villas and commercial units.',
    sections: [
      { h: 'Our approach', p: ['We go beyond the visual elements of a property and focus on the aspiration of its space. Understanding the space, its function and its emotional requirements is key.', 'Whether you are a homeowner refreshing your interiors, a tenant moving into a new rental or a small business owner creating a concept for your clients, we work with you to make the space look great and work hard.', 'The journey is fluid, from first conversations and design ideas to final execution. We keep you updated on key decisions and offer you options to choose from.'] }
    ]
  },
  'annual-maintenance-contracts': {
    title: 'Annual maintenance contracts in Dubai', description: 'Tregoning Homecare for residents and Tregoning Officecare for offices: annual maintenance contracts for homeowners, tenants and businesses.',
    h1: 'Annual maintenance contracts', lead: 'Annual maintenance contracts for homeowners, tenants and offices.',
    sections: [
      { h: 'Tregoning Homecare', p: ['Our residential annual maintenance contract, for homeowners and tenants. Ask us for the brochure, membership guide and price list.'] },
      { h: 'Tregoning Officecare', p: ['Our annual maintenance contract for offices. Ask us for the brochure, membership guide and price list.'] },
      { h: 'To join', p: ['Call or message us and we will send the details and the registration form.'] }
    ]
  },
  'moving-in-services': {
    title: 'Moving-in and relocation services in Dubai', description: 'Moving to Dubai from abroad or across the city: sourcing the home, tenancy contracts, utilities, design, installation and settling in.',
    h1: 'Moving-in services', lead: 'Moving to Dubai from abroad, or simply across the city? We take the hassle out of moving.',
    sections: [
      { h: 'Moving house', list: ['Painting', 'Curtain installation', 'Picture hanging', 'Handyman services', 'Relocation services'] },
      { h: 'A full 360-degree turnkey service', p: ['Move straight to Dubai into a home tailored to your needs. The service includes:'], list: ['Sourcing the apartment or villa', 'Remote viewings', 'Negotiating the tenancy contract, including the legalities and conveyancing', 'Connecting Ejari, DEWA, du or Etisalat and energy services', 'Remote design consultation with our in-house designer', 'Complete unpacking and installation', 'Help hiring domestic staff', 'Ongoing household management'] }
    ]
  }
};
