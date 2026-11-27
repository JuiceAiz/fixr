export type Provider = {
  id: string
  name: string
  trade: string
  initials: string
  color: string
  image: string
  cover: string
  portfolio: string[]
  rating?: string
  jobs?: number
  response: string
  distance: string
  price: string
  featured?: boolean
  verified?: boolean
  description: string
  location: string
  skills: string[]
}

const unsplash = (id: string, width: number) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`

export const providers: Provider[] = [
  {
    id: 'femi-plumbing',
    name: 'Femi Plumbing Pro',
    trade: 'Plumbing & pipe repair',
    initials: 'FP',
    color: 'blue',
    image: unsplash('photo-1500648767791-00dcc994a43e', 240),
    cover: unsplash('photo-1607472586893-edb57bdc0e39', 1200),
    portfolio: [
      unsplash('photo-1558618666-fcd25c85cd64', 640),
      unsplash('photo-1600566753086-00f18fb6b3ea', 640),
      unsplash('photo-1621905251918-48416bd8575a', 640),
    ],
    response: 'Usually replies in 1 hour',
    distance: '2.4 km',
    price: 'From ₦2,000 call-out',
    description:
      'Reliable plumbing, leak fixes, and installations. Clear quotes, tidy work, and updates at every step.',
    location: 'Port Harcourt, Rivers',
    skills: ['Leak repairs', 'Pipe installation', 'Bathroom fittings', 'Water heaters'],
  },
  {
    id: 'amaka-cleaning',
    name: 'Amaka’s Cleaning Co.',
    trade: 'Home cleaning',
    initials: 'AC',
    color: 'green',
    image: unsplash('photo-1534528741775-53994a69daeb', 240),
    cover: unsplash('photo-1581578731548-c64695cc6952', 1200),
    portfolio: [
      unsplash('photo-1600210492486-724fe5c67fb0', 640),
      unsplash('photo-1600607687939-ce8a6c25118c', 640),
      unsplash('photo-1600566753190-17f0baa2a6c3', 640),
    ],
    response: 'Usually replies in 2 hours',
    distance: '3.1 km',
    price: 'Ask for a quote',
    description:
      'Home cleaning with a checklist tailored to your space and a flexible schedule.',
    location: 'Port Harcourt, Rivers',
    skills: ['Deep cleaning', 'Move-in cleaning', 'Kitchen cleaning', 'Laundry'],
  },
  {
    id: 'marcus-electricals',
    name: 'Marcus Electricals',
    trade: 'Electrical services',
    initials: 'ME',
    color: 'amber',
    image: unsplash('photo-1506794778202-cad84cf45f1d', 240),
    cover: unsplash('photo-1621905252507-b35492cc74b4', 1200),
    portfolio: [
      unsplash('photo-1621905251918-48416bd8575a', 640),
      unsplash('photo-1558008258-3256797b43f3', 640),
      unsplash('photo-1558618666-fcd25c85cd64', 640),
    ],
    response: 'Usually replies in 1 hour',
    distance: '4.6 km',
    price: 'Ask for a quote',
    description:
      'Careful electrical repairs and installations for homes and small businesses.',
    location: 'Port Harcourt, Rivers',
    skills: ['Fault finding', 'Lighting', 'Sockets and switches', 'Safety checks'],
  },
  {
    id: 'ada-home-care',
    name: 'Ada Home Care',
    trade: 'Home cleaning',
    initials: 'AH',
    color: 'green',
    image: unsplash('photo-1544005313-94ddf0286df2', 240),
    cover: unsplash('photo-1600210492486-724fe5c67fb0', 1200),
    portfolio: [
      unsplash('photo-1600566753190-17f0baa2a6c3', 640),
      unsplash('photo-1600607687939-ce8a6c25118c', 640),
      unsplash('photo-1616486338812-3dadae4b4ace', 640),
    ],
    response: 'Usually replies in 3 hours',
    distance: '3.8 km',
    price: 'Ask for a quote',
    description:
      'Thoughtful home cleaning for busy households, with clear arrival windows.',
    location: 'Port Harcourt, Rivers',
    skills: ['Regular cleaning', 'Deep cleaning', 'Bedrooms', 'Bathrooms'],
  },
  {
    id: 'ifeanyi-painting',
    name: 'Ifeanyi Painting & Decor',
    trade: 'Painting & decorating',
    initials: 'IP',
    color: 'violet',
    image: unsplash('photo-1507003211169-0a1dd7228f2d', 240),
    cover: unsplash('photo-1562259949-e8e7689d7828', 1200),
    portfolio: [
      unsplash('photo-1600607687920-4e2a09cf159d', 640),
      unsplash('photo-1600210491369-e753d80a41f3', 640),
      unsplash('photo-1600607687939-ce8a6c25118c', 640),
    ],
    response: 'Usually replies in 2 hours',
    distance: '5.2 km',
    price: 'Ask for a quote',
    description:
      'Interior painting and finishing, with help choosing colours and materials.',
    location: 'Port Harcourt, Rivers',
    skills: ['Interior painting', 'Wall preparation', 'Colour consultation', 'Finishing'],
  },
  {
    id: 'rivers-cooling',
    name: 'Rivers Cooling & HVAC',
    trade: 'Air conditioning',
    initials: 'RC',
    color: 'cyan',
    image: unsplash('photo-1507591064344-4c6ce005b128', 240),
    cover: unsplash('photo-1621905252507-b35492cc74b4', 1200),
    portfolio: [
      unsplash('photo-1621905252507-b35492cc74b4', 640),
      unsplash('photo-1621905252507-b35492cc74b4', 640),
      unsplash('photo-1581092918056-0c4c3acd3789', 640),
    ],
    response: 'Usually replies in 2 hours',
    distance: '6.1 km',
    price: 'Ask for a quote',
    description:
      'Air-conditioner installation, maintenance, and fault checks for home and office.',
    location: 'Port Harcourt, Rivers',
    skills: ['Installation', 'Cleaning and service', 'Fault diagnosis', 'Refrigerant checks'],
  },
  {
    id: 'emeka-handyman',
    name: 'Emeka Home Repairs',
    trade: 'General repairs',
    initials: 'EH',
    color: 'orange',
    image: unsplash('photo-1500648767791-00dcc994a43e', 240),
    cover: unsplash('photo-1581578731548-c64695cc6952', 1200),
    portfolio: [
      unsplash('photo-1558618666-fcd25c85cd64', 640),
      unsplash('photo-1621905251918-48416bd8575a', 640),
      unsplash('photo-1600566753086-00f18fb6b3ea', 640),
    ],
    response: 'Usually replies in 3 hours',
    distance: '4.3 km',
    price: 'Ask for a quote',
    description:
      'Small home fixes, fixture installation, and practical repairs for everyday problems.',
    location: 'Port Harcourt, Rivers',
    skills: ['Fixture installation', 'Doors and locks', 'Furniture assembly', 'Small repairs'],
  },
  {
    id: 'zara-appliances',
    name: 'Zara Appliance Care',
    trade: 'Appliance repairs',
    initials: 'ZA',
    color: 'rose',
    image: unsplash('photo-1531123897727-8f129e1688ce', 240),
    cover: unsplash('photo-1581092918056-0c4c3acd3789', 1200),
    portfolio: [
      unsplash('photo-1581092918056-0c4c3acd3789', 640),
      unsplash('photo-1621905251918-48416bd8575a', 640),
      unsplash('photo-1558618666-fcd25c85cd64', 640),
    ],
    response: 'Usually replies in 2 hours',
    distance: '5.7 km',
    price: 'Ask for a quote',
    description:
      'Careful appliance fault checks and repair advice before you commit to replacement parts.',
    location: 'Port Harcourt, Rivers',
    skills: ['Washing machines', 'Refrigerators', 'Cookers', 'Fault checks'],
  },
  {
    id: 'bright-plumbing',
    name: 'BrightFlow Plumbing',
    trade: 'Plumbing & pipe repair',
    initials: 'BP',
    color: 'blue',
    image: unsplash('photo-1506794778202-cad84cf45f1d', 240),
    cover: unsplash('photo-1607472586893-edb57bdc0e39', 1200),
    portfolio: [
      unsplash('photo-1607472586893-edb57bdc0e39', 640),
      unsplash('photo-1600566753086-00f18fb6b3ea', 640),
      unsplash('photo-1558618666-fcd25c85cd64', 640),
    ],
    response: 'Usually replies in 4 hours',
    distance: '7.2 km',
    price: 'Ask for a quote',
    description:
      'Residential pipework and plumbing maintenance, from inspection to clean-up.',
    location: 'Port Harcourt, Rivers',
    skills: ['Pipework', 'Leak repair', 'Drain clearing', 'Tap replacement'],
  },
  {
    id: 'tomi-painting',
    name: 'Tomi Colour Studio',
    trade: 'Painting & decorating',
    initials: 'TC',
    color: 'violet',
    image: unsplash('photo-1534528741775-53994a69daeb', 240),
    cover: unsplash('photo-1562259949-e8e7689d7828', 1200),
    portfolio: [
      unsplash('photo-1600607687920-4e2a09cf159d', 640),
      unsplash('photo-1600210491369-e753d80a41f3', 640),
      unsplash('photo-1600607687939-ce8a6c25118c', 640),
    ],
    response: 'Usually replies in 3 hours',
    distance: '8.0 km',
    price: 'Ask for a quote',
    description:
      'Colour planning and careful interior painting for homes and small work spaces.',
    location: 'Port Harcourt, Rivers',
    skills: ['Interior painting', 'Wall preparation', 'Colour consultation', 'Decor'],
  },
]

export const getProvider = (id: string) =>
  providers.find((provider) => provider.id === id) ?? providers[0]
