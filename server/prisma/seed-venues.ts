import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { searchPlace } from '../src/utils/google-places.js';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 'postgresql://emmabrossman@localhost:5432/olove_martinis';
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const bars = [
  // ─── Manhattan: Upper East Side / Upper West Side ───
  {
    name: 'Bemelmans Bar',
    address: '35 E 76th St, New York, NY 10021',
    neighborhood: 'Upper East Side',
    resyUrl: 'https://resy.com/cities/ny/bemelmans-bar',
    note: 'Jacket suggested. Iconic Madeline murals. Live piano nightly.',
  },
  {
    name: 'King Cole Bar',
    address: '2 E 55th St, New York, NY 10022',
    neighborhood: 'Midtown East',
    resyUrl: null,
    note: 'St. Regis hotel. Birthplace of the Red Snapper. Old money glamour.',
  },
  {
    name: 'The Polo Bar',
    address: '1 E 55th St, New York, NY 10022',
    neighborhood: 'Midtown',
    resyUrl: 'https://resy.com/cities/ny/the-polo-bar',
    note: 'Reservations essential. Ralph Lauren\'s equestrian-themed spot.',
  },
  {
    name: 'Café Carlyle',
    address: '35 E 76th St, New York, NY 10021',
    neighborhood: 'Upper East Side',
    resyUrl: 'https://resy.com/cities/ny/cafe-carlyle',
    note: 'Cover charge for performances. Woody Allen played here on Mondays.',
  },
  {
    name: 'Café Luxembourg',
    address: '200 W 70th St, New York, NY 10023',
    neighborhood: 'Upper West Side',
    resyUrl: 'https://resy.com/cities/ny/cafe-luxembourg',
    note: 'Pre-Lincoln Center classic. Been here since 1983.',
  },
  {
    name: 'JG Melon',
    address: '1291 Third Ave, New York, NY 10021',
    neighborhood: 'Upper East Side',
    resyUrl: null,
    note: 'Cash only. Burger + martini is the move. No frills.',
  },

  // ─── Manhattan: Midtown ───
  {
    name: 'The Campbell',
    address: '15 Vanderbilt Ave, New York, NY 10017',
    neighborhood: 'Midtown',
    resyUrl: 'https://resy.com/cities/ny/the-campbell',
    note: 'Inside Grand Central. Stunning 1920s painted ceiling. Great pre-train drink.',
  },
  {
    name: 'P.J. Clarke\'s',
    address: '915 Third Ave, New York, NY 10022',
    neighborhood: 'Midtown East',
    resyUrl: null,
    note: 'Old-school NYC saloon since 1884. No-nonsense martini. Walk-ins only.',
  },
  {
    name: 'Dear Irving on Hudson',
    address: '310 W 40th St, New York, NY 10018',
    neighborhood: 'Hudson Yards',
    resyUrl: 'https://resy.com/cities/ny/dear-irving-on-hudson',
    note: 'Rooftop with skyline views. Time-travel themed decor. Reserve ahead.',
  },
  {
    name: 'The Flatiron Room',
    address: '37 W 26th St, New York, NY 10010',
    neighborhood: 'NoMad',
    resyUrl: 'https://resy.com/cities/ny/the-flatiron-room',
    note: 'Whiskey-focused but the martini is excellent. Live jazz most nights.',
  },
  {
    name: 'Martiny\'s',
    address: '3 W 18th St, New York, NY 10011',
    neighborhood: 'Flatiron',
    resyUrl: null,
    note: 'Literally a martini bar. Dozens of variations. This is your place.',
  },
  {
    name: 'Cote',
    address: '16 W 22nd St, New York, NY 10010',
    neighborhood: 'Flatiron',
    resyUrl: 'https://resy.com/cities/ny/cote',
    note: 'Michelin-starred Korean steakhouse. Killer martini program at the bar.',
  },

  // ─── Manhattan: West Village / Greenwich Village ───
  {
    name: 'Employees Only',
    address: '510 Hudson St, New York, NY 10014',
    neighborhood: 'West Village',
    resyUrl: 'https://resy.com/cities/ny/employees-only',
    note: 'Psychic at the entrance. Late-night burger is legendary. Open till 4am.',
  },
  {
    name: 'Dante',
    address: '79-81 MacDougal St, New York, NY 10012',
    neighborhood: 'Greenwich Village',
    resyUrl: 'https://resy.com/cities/ny/dante',
    note: 'World\'s Best Bar winner. Walk-ins welcome at the bar. Negroni famous.',
  },
  {
    name: 'Katana Kitten',
    address: '531 Hudson St, New York, NY 10014',
    neighborhood: 'West Village',
    resyUrl: 'https://resy.com/cities/ny/katana-kitten',
    note: 'Japanese-American cocktails. Great happy hour. Lively crowd.',
  },
  {
    name: 'Bar Pisellino',
    address: '52 Grove St, New York, NY 10014',
    neighborhood: 'West Village',
    resyUrl: 'https://resy.com/cities/ny/bar-pisellino',
    note: 'Italian aperitivo bar. Beautiful tiled interior. Afternoon martini spot.',
  },
  {
    name: 'Slowly Shirley',
    address: '121 W 10th St, New York, NY 10011',
    neighborhood: 'West Village',
    resyUrl: null,
    note: 'Downstairs from The Happiest Hour. Retro supper-club underground bar.',
  },
  {
    name: 'The Happiest Hour',
    address: '121 W 10th St, New York, NY 10011',
    neighborhood: 'West Village',
    resyUrl: null,
    note: 'Retro-fun upstairs bar. Head downstairs to Slowly Shirley for cocktails.',
  },
  {
    name: 'The Up & Up',
    address: '116 MacDougal St, New York, NY 10012',
    neighborhood: 'Greenwich Village',
    resyUrl: null,
    note: 'Basement bar below a pizza shop. Excellent classic cocktails. No sign.',
  },
  {
    name: 'Minetta Tavern',
    address: '113 MacDougal St, New York, NY 10012',
    neighborhood: 'Greenwich Village',
    resyUrl: 'https://resy.com/cities/ny/minetta-tavern',
    note: 'Keith McNally classic. Black Label burger + dry martini is the move.',
  },
  {
    name: 'Little Branch',
    address: '22 7th Ave S, New York, NY 10014',
    neighborhood: 'West Village',
    resyUrl: null,
    note: 'Sasha Petraske\'s basement gem. Ring the doorbell. No standing.',
  },

  // ─── Manhattan: East Village / LES ───
  {
    name: 'Attaboy',
    address: '134 Eldridge St, New York, NY 10002',
    neighborhood: 'Lower East Side',
    resyUrl: null,
    note: 'No menu, no sign. Tell the bartender what you like. Magic happens.',
  },
  {
    name: 'PDT (Please Don\'t Tell)',
    address: '113 St Marks Pl, New York, NY 10009',
    neighborhood: 'East Village',
    resyUrl: 'https://resy.com/cities/ny/pdt',
    note: 'Enter through the phone booth inside Crif Dogs. Reservations recommended.',
  },
  {
    name: 'Death & Co',
    address: '433 E 6th St, New York, NY 10009',
    neighborhood: 'East Village',
    resyUrl: 'https://resy.com/cities/ny/death-co',
    note: 'Pioneered the craft cocktail revival. Reservations or early walk-in.',
  },
  {
    name: 'Bar Goto',
    address: '245 Eldridge St, New York, NY 10002',
    neighborhood: 'Lower East Side',
    resyUrl: null,
    note: 'Japanese-inspired cocktails by Kenta Goto. Try the sakura martini.',
  },
  {
    name: 'Amor y Amargo',
    address: '443 E 6th St, New York, NY 10009',
    neighborhood: 'East Village',
    resyUrl: null,
    note: 'Tiny amaro-focused bar. Standing room mostly. Bitter martini riff is unreal.',
  },
  {
    name: 'Holiday Cocktail Lounge',
    address: '75 St Marks Pl, New York, NY 10003',
    neighborhood: 'East Village',
    resyUrl: null,
    note: 'Dive bar reborn as a cocktail spot. Great no-frills martini. Cash preferred.',
  },
  {
    name: 'Suffolk Arms',
    address: '269 E Houston St, New York, NY 10002',
    neighborhood: 'Lower East Side',
    resyUrl: null,
    note: 'Serious bartenders, casual vibe. Good happy hour. Exposed brick.',
  },
  {
    name: 'Double Chicken Please',
    address: '115 Allen St, New York, NY 10002',
    neighborhood: 'Lower East Side',
    resyUrl: 'https://resy.com/cities/ny/double-chicken-please',
    note: 'World\'s Best Bars list. Innovative food-inspired cocktails. Two floors.',
  },

  // ─── Manhattan: NoHo / SoHo / Tribeca / FiDi ───
  {
    name: 'Temple Bar',
    address: '332 Lafayette St, New York, NY 10012',
    neighborhood: 'NoHo',
    resyUrl: 'https://resy.com/cities/ny/temple-bar',
    note: 'Dark, moody, romantic. One of NYC\'s original martini bars. Date night.',
  },
  {
    name: 'Balthazar',
    address: '80 Spring St, New York, NY 10012',
    neighborhood: 'SoHo',
    resyUrl: 'https://resy.com/cities/ny/balthazar',
    note: 'Iconic French brasserie. Bar seats are walk-in only. Order the raw bar.',
  },
  {
    name: 'Raoul\'s',
    address: '180 Prince St, New York, NY 10012',
    neighborhood: 'SoHo',
    resyUrl: 'https://resy.com/cities/ny/raouls',
    note: 'French bistro with a legendary bar scene. Steak au poivre after your martini.',
  },
  {
    name: 'Frenchette',
    address: '241 W Broadway, New York, NY 10013',
    neighborhood: 'Tribeca',
    resyUrl: 'https://resy.com/cities/ny/frenchette',
    note: 'Natural wine focused but they make a proper martini. Michelin-starred.',
  },
  {
    name: 'The Bar Room at The Beekman',
    address: '5 Beekman St, New York, NY 10038',
    neighborhood: 'Financial District',
    resyUrl: 'https://resy.com/cities/ny/the-bar-room',
    note: 'Nine-story Victorian atrium. Tom Colicchio restaurant. Jaw-dropping space.',
  },
  {
    name: 'Overstory',
    address: '70 Pine St, New York, NY 10005',
    neighborhood: 'Financial District',
    resyUrl: 'https://resy.com/cities/ny/overstory',
    note: '64th floor rooftop. Reserve a window seat. Stunning skyline views.',
  },
  {
    name: 'Fanelli\'s Cafe',
    address: '94 Prince St, New York, NY 10012',
    neighborhood: 'SoHo',
    resyUrl: null,
    note: 'Since 1847. Cash only. One of the oldest bars in NYC. No-frills perfection.',
  },

  // ─── Brooklyn ───
  {
    name: 'Maison Premiere',
    address: '298 Bedford Ave, Brooklyn, NY 11249',
    neighborhood: 'Williamsburg',
    resyUrl: 'https://resy.com/cities/ny/maison-premiere',
    note: 'New Orleans meets Brooklyn. Oysters + martinis. Absinthe rinse option.',
  },
  {
    name: 'The Long Island Bar',
    address: '110 Atlantic Ave, Brooklyn, NY 11201',
    neighborhood: 'Cobble Hill',
    resyUrl: null,
    note: 'Classic diner-turned-cocktail-bar. Incredible neon sign. Walk-ins only.',
  },
  {
    name: 'Clover Club',
    address: '210 Smith St, Brooklyn, NY 11201',
    neighborhood: 'Cobble Hill',
    resyUrl: 'https://resy.com/cities/ny/clover-club',
    note: 'Brooklyn cocktail institution. Beautiful parlor room. Excellent brunch too.',
  },
  {
    name: 'Grand Army',
    address: '336 State St, Brooklyn, NY 11217',
    neighborhood: 'Boerum Hill',
    resyUrl: 'https://resy.com/cities/ny/grand-army',
    note: 'Oyster bar + cocktails. Dirty martini with house olive brine. Cozy.',
  },
  {
    name: 'Gage & Tollner',
    address: '372 Fulton St, Brooklyn, NY 11201',
    neighborhood: 'Downtown Brooklyn',
    resyUrl: 'https://resy.com/cities/ny/gage-tollner',
    note: 'Reopened 1879 restaurant. Gaslight chandeliers. The most beautiful room in Brooklyn.',
  },
  {
    name: 'Sauvage',
    address: '905 Lorimer St, Brooklyn, NY 11222',
    neighborhood: 'Greenpoint',
    resyUrl: 'https://resy.com/cities/ny/sauvage',
    note: 'French Mediterranean. Beautiful garden. Walk-ins at the bar.',
  },
  {
    name: 'Le Crocodile',
    address: '80 Wythe Ave, Brooklyn, NY 11249',
    neighborhood: 'Williamsburg',
    resyUrl: 'https://resy.com/cities/ny/le-crocodile',
    note: 'French bistro at Wythe Hotel. Great bar scene. Steak frites afterward.',
  },
  {
    name: 'Fresh Kills',
    address: '161 Grand St, Brooklyn, NY 11249',
    neighborhood: 'Williamsburg',
    resyUrl: null,
    note: 'Named after the landfill. Don\'t let that stop you. Seriously good drinks.',
  },
  {
    name: 'Diamond Reef',
    address: '1025 Manhattan Ave, Brooklyn, NY 11222',
    neighborhood: 'Greenpoint',
    resyUrl: null,
    note: 'Tropical dive bar with surprisingly legit cocktails. Cash only.',
  },

  // ─── Manhattan: Chelsea ───
  {
    name: 'Serpentine',
    address: '64 Greenwich Ave, New York, NY 10011',
    neighborhood: 'West Village',
    resyUrl: 'https://resy.com/cities/new-york-ny/venues/serpentine',
    note: 'Creative cocktails + upscale bites. Indulgence without pretentiousness.',
  },
  {
    name: 'Shy Shy',
    address: '169 8th Ave, New York, NY 10011',
    neighborhood: 'Chelsea',
    resyUrl: 'https://resy.com/cities/new-york-ny/venues/shy-shy',
    note: 'Pacific NW-inspired cocktail bar from the Jungle Bird team. $14 happy hour martinis.',
  },
  {
    name: 'Chelsea Living Room',
    address: '243 W 14th St, New York, NY 10011',
    neighborhood: 'Chelsea',
    resyUrl: 'https://resy.com/cities/new-york-ny/venues/chelsea-living-room',
    note: 'Victorian supper club vibes. French American bistro fare. Old New York elegance.',
  },

  // ─── New Additions ───
  {
    name: "Bernie's",
    address: '332 Driggs Ave, Brooklyn, NY 11222',
    neighborhood: 'Greenpoint',
    resyUrl: 'https://resy.com/cities/ny/bernies',
    note: 'Neighborhood gem. Great natural wine list and a proper martini. Cozy backyard.',
  },
  {
    name: 'Monkey Bar',
    address: '60 E 54th St, New York, NY 10022',
    neighborhood: 'Midtown',
    resyUrl: 'https://resy.com/cities/ny/monkey-bar',
    note: 'Classic power-lunch spot reborn. Caricature murals. Old Hollywood energy.',
  },
  {
    name: 'The Commerce Inn',
    address: '50 Commerce St, New York, NY 10014',
    neighborhood: 'West Village',
    resyUrl: 'https://resy.com/cities/ny/the-commerce-inn',
    note: 'New England inn vibes in the Village. Cozy fireplace. Seasonal cocktails.',
  },
  {
    name: 'Clemente Bar',
    address: '11 Madison Ave, New York, NY 10010',
    neighborhood: 'Gramercy',
    resyUrl: null,
    note: 'Neighborhood cocktail bar with Italian leanings. Relaxed, no fuss.',
  },
  {
    name: "Tiny's & The Bar Upstairs",
    address: '135 W Broadway, New York, NY 10013',
    neighborhood: 'Tribeca',
    resyUrl: 'https://resy.com/cities/ny/tinys',
    note: 'Three-story townhouse. Head upstairs for cocktails. Intimate and charming.',
  },

  // ─── Batch 3 ───
  {
    name: "Danny's",
    address: '46 W 22nd St, New York, NY 10010',
    neighborhood: 'Flatiron',
    resyUrl: 'https://resy.com/cities/ny/dannys',
    note: 'Supper club energy. Live music, great cocktails, late-night scene.',
  },
  {
    name: 'Lobby Bar at The Hotel Chelsea',
    address: '226 W 23rd St, New York, NY 10011',
    neighborhood: 'Chelsea',
    resyUrl: null,
    note: 'Iconic hotel lobby bar. Literary history dripping off the walls.',
  },
  {
    name: "Cecchi's",
    address: '105 W 13th St, New York, NY 10011',
    neighborhood: 'West Village',
    resyUrl: 'https://resy.com/cities/ny/cecchis',
    note: 'Italian-American with a gorgeous bar. Martini and pasta is the move.',
  },
  {
    name: 'Hillstone',
    address: '378 Park Ave S, New York, NY 10010',
    neighborhood: 'Gramercy',
    resyUrl: null,
    note: 'Consistently great. No reservations, worth the wait. Spinach dip + martini.',
  },
  {
    name: 'The Corner Store',
    address: '475 W Broadway, New York, NY 10012',
    neighborhood: 'SoHo',
    resyUrl: null,
    note: 'Casual neighborhood spot. Good people watching on Broadway.',
  },
  {
    name: 'Gramercy Tavern',
    address: '42 E 20th St, New York, NY 10003',
    neighborhood: 'Gramercy',
    resyUrl: 'https://resy.com/cities/ny/gramercy-tavern',
    note: 'Danny Meyer classic. Walk-in tavern room is the play. Seasonal perfection.',
  },
  {
    name: 'Pastis',
    address: '52 Gansevoort St, New York, NY 10014',
    neighborhood: 'Meatpacking District',
    resyUrl: 'https://resy.com/cities/ny/pastis',
    note: 'French brasserie reborn. Iconic Meatpacking spot. Steak frites + martini.',
  },
  {
    name: "Jac's on Bond",
    address: '26 Bond St, New York, NY 10012',
    neighborhood: 'NoHo',
    resyUrl: 'https://resy.com/cities/ny/jacs-on-bond',
    note: 'Neighborhood gem on Bond Street. Cozy, unpretentious, solid cocktails.',
  },
  {
    name: 'Cafe Cluny',
    address: '284 W 12th St, New York, NY 10014',
    neighborhood: 'West Village',
    resyUrl: 'https://resy.com/cities/ny/cafe-cluny',
    note: 'Quiet West Village corner. French-American. Great for a relaxed martini.',
  },

  // ─── Batch 4 ───
  {
    name: 'Bar Valentina',
    address: '85 Orchard St, New York, NY 10002',
    neighborhood: 'Lower East Side',
    resyUrl: null,
    note: 'Tiny Italian wine bar on Orchard. Spritzes and martinis. Standing room vibes.',
  },
  {
    name: 'Holywater',
    address: '112 Reade St, New York, NY 10013',
    neighborhood: 'Tribeca',
    resyUrl: 'https://resy.com/cities/ny/holywater',
    note: 'Moody Tribeca cocktail bar. Creative drinks, intimate atmosphere.',
  },
  {
    name: 'Deux Chats',
    address: '27 Broadway, Brooklyn, NY 11249',
    neighborhood: 'Williamsburg',
    resyUrl: null,
    note: 'French-inspired neighborhood bar. Natural wine and classic cocktails.',
  },
  {
    name: 'Bar Belly',
    address: '14B Orchard St, New York, NY 10002',
    neighborhood: 'Lower East Side',
    resyUrl: null,
    note: 'Tiny LES gem. No-frills cocktails in a cozy basement setting.',
  },
  {
    name: 'Pearl Box',
    address: '357 W Broadway, New York, NY 10013',
    neighborhood: 'SoHo',
    resyUrl: null,
    note: 'Chinese-American cocktail bar in SoHo. Creative twists on classics.',
  },

  // ─── Batch 5 ───
  {
    name: 'Saint Tuesday',
    address: '77 Walker St, New York, NY 10013',
    neighborhood: 'Tribeca',
    resyUrl: null,
    note: 'Underground speakeasy below Walker Street. Dimly lit, excellent cocktails.',
  },
  {
    name: 'Bar Bonobo',
    address: '184 8th Ave, New York, NY 10011',
    neighborhood: 'Chelsea',
    resyUrl: null,
    note: 'Cozy Chelsea wine and cocktail bar. Neighborhood favorite.',
  },
  {
    name: 'Le Dive',
    address: '37 Canal St, New York, NY 10002',
    neighborhood: 'Lower East Side',
    resyUrl: null,
    note: 'French dive bar on Canal. Natural wine, fun energy, no pretense.',
  },
  {
    name: 'Waverly Inn',
    address: '16 Bank St, New York, NY 10014',
    neighborhood: 'West Village',
    resyUrl: 'https://resy.com/cities/ny/waverly-inn',
    note: 'Old-world West Village charm. Fireplace, murals, classic American fare.',
  },
  {
    name: 'The Nines',
    address: '9 Great Jones St, New York, NY 10012',
    neighborhood: 'NoHo',
    resyUrl: null,
    note: 'Intimate NoHo cocktail bar. Great bartenders, classic drinks done right.',
  },
  {
    name: 'Beyond The Pale',
    address: '53 Spring St, New York, NY 10012',
    neighborhood: 'NoLita',
    resyUrl: null,
    note: 'Irish-inspired cocktail bar on Spring. Whiskey-forward but the martini holds up.',
  },
  {
    name: "Sloane's",
    address: '58 Thompson St, New York, NY 10012',
    neighborhood: 'SoHo',
    resyUrl: null,
    note: 'Second-floor hideaway on Thompson. Speakeasy feel, well-crafted drinks.',
  },
  {
    name: 'Goodnight Sonny',
    address: '134 1st Ave, New York, NY 10009',
    neighborhood: 'East Village',
    resyUrl: null,
    note: 'Retro East Village cocktail spot. Fun atmosphere, solid classics.',
  },
];

async function main() {
  // Find an admin/owner user to attribute venues to
  let owner = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } });
  if (!owner) {
    console.error('No users found. Run the main seed (npm run db:seed) first.');
    process.exit(1);
  }

  console.log(`Seeding ${bars.length} venues (owned by ${owner.name})...\n`);

  let created = 0;
  let updated = 0;

  for (const bar of bars) {
    // Upsert: find by name, create or update
    const existing = await prisma.venue.findFirst({ where: { name: bar.name } });

    // Geocode if we don't already have coordinates
    let latitude = existing?.latitude ?? null;
    let longitude = existing?.longitude ?? null;

    if (latitude === null && bar.name) {
      const place = await searchPlace(`${bar.name} ${bar.neighborhood} NYC`);
      if (place) {
        latitude = place.latitude;
        longitude = place.longitude;
      }
    }

    const data = {
      name: bar.name,
      address: bar.address,
      neighborhood: bar.neighborhood,
      resyUrl: bar.resyUrl,
      note: bar.note,
      latitude,
      longitude,
    };

    if (existing) {
      await prisma.venue.update({ where: { id: existing.id }, data });
      console.log(`  ↻ ${bar.name} (updated)`);
      updated++;
    } else {
      await prisma.venue.create({ data: { ...data, addedById: owner.id } });
      console.log(`  ✓ ${bar.name} (created)`);
      created++;
    }
  }

  console.log(`\nDone! ${created} created, ${updated} updated.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
