const pic = (file) => `/showcase/industries/${file}.jpg`

export function industrySlug(label) {
  return String(label || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function leaf(label, image, summary, body, services, faqs) {
  return { kind: 'leaf', slug: industrySlug(label), label, image, summary, body, services, faqs }
}

export const INDUSTRY_GROUPS = [
  {
    slug: 'restaurants-and-food',
    label: 'Restaurants & Food',
    icon: 'UtensilsCrossed',
    image: pic('food-and-beverage-1'),
    summary: 'Menus, hours, and a way to book a table or place an order before the guest walks in.',
    body: 'Restaurants and food businesses lose the night when the menu is a PDF, the hours are wrong, or the only next step is a phone that nobody answers. ZeOrbit builds the website and, when the order path needs it, the mobile app around how guests actually choose a place to eat.',
    children: [
      leaf('Restaurants, Cafes & Food Businesses', pic('food-and-beverage-1'), 'A site that shows the menu, the room, and how to reserve or order.', 'Guests decide from the menu, the photos, and whether they can get a table tonight. A restaurant or cafe website should put hours, location, and the current menu on the first screen, then give one clear way to reserve, order, or call.', [
        { title: 'Menu and hours', copy: 'The dishes, prices, and open hours stay current so guests are not calling to ask what you serve.' },
        { title: 'Reservations and orders', copy: 'A booking or order path on the site, and a mobile app when repeat guests want it on their phone.' },
        { title: 'Local search', copy: 'Pages written so nearby searches for the cuisine and the city land on the restaurant, not a directory.' },
      ], [
        { q: 'Can the site take reservations?', a: 'Yes. We connect the page to the booking tool you already use, or build a simple request path that reaches the host stand.' },
        { q: 'Do you build ordering apps too?', a: 'Yes, for iOS and Android, when the restaurant wants repeat orders without sending guests to a third-party app.' },
      ]),
      leaf('Bars, Nightclubs & Lounges', pic('food-and-beverage-2'), 'Events, bottle service, and a door policy guests can read before they go out.', 'A bar or lounge site has to answer what is on tonight, the age policy, and how to get on the list. ZeOrbit designs that night-of page so the event, the photos, and the reservation sit together instead of living in an Instagram story that disappears.', [
        { title: 'Tonight’s lineup', copy: 'Events, DJs, and specials with a date, a photo, and a way to reserve a table.' },
        { title: 'Guest list and VIP', copy: 'A request form for tables and bottle service that reaches the manager, not a generic inbox.' },
        { title: 'Neighborhood search', copy: 'City pages for the bar name, the neighborhood, and the kind of night people are searching for.' },
      ], [
        { q: 'Can we update events ourselves?', a: 'Yes. The lineup is a section you can change without rebuilding the site before every weekend.' },
        { q: 'Will the page feel like a restaurant template?', a: 'No. The layout is built around the night, the room, and the door, not a lunch menu.' },
      ]),
      leaf('Sports Bars', pic('food-and-beverage-3'), 'Game-day specials, screens, and a way to book a table before kickoff.', 'Sports bar guests search for the game, the screens, and whether they can hold a table. The site should say which games you show, the food and drink specials for that day, and how large parties reserve.', [
        { title: 'Game-day page', copy: 'The matchup, the start time, and the special, updated for the games you actually show.' },
        { title: 'Party holds', copy: 'A form for group size, the game, and a phone number so the host can confirm the table.' },
        { title: 'Find the bar', copy: 'Map, parking, and the neighborhood name in the heading guests type into search.' },
      ], [
        { q: 'Can specials change every week?', a: 'Yes. Game-day offers are editable so last week’s matchup does not stay on the homepage.' },
        { q: 'Do you include online ordering?', a: 'When the kitchen sells pickup during games, we add that path next to the table request.' },
      ]),
      leaf('Breweries, Wineries & Tasting Rooms', pic('hospitality-2'), 'Tastings, releases, and a visit page that sells the room before the pour.', 'People book a tasting because they can see the room, the flight, and whether groups are welcome. A brewery or winery site should explain the visit, the release calendar, and how to reserve a seating.', [
        { title: 'Visit and flights', copy: 'What a tasting includes, how long it takes, and the price, written before the photo gallery.' },
        { title: 'Releases and events', copy: 'Bottle drops, club nights, and private buyouts with a date and a request form.' },
        { title: 'Club and retail', copy: 'A page for the club, the shop, and shipping rules so members are not guessing.' },
      ], [
        { q: 'Can private events request the room?', a: 'Yes. A buyout form asks for the date, the headcount, and the kind of event.' },
        { q: 'Do you photograph the tasting room?', a: 'We design around your photos of the room, the bar, and the pour, not stock scenery.' },
      ]),
      leaf('Convenience & Liquor Stores', pic('local-commercial-1'), 'Hours, what is in stock, and directions that work at night.', 'A convenience or liquor store is chosen for hours, location, and whether the item is there. The website should show open hours, the address, and the categories you want people to drive for.', [
        { title: 'Hours that stay right', copy: 'Holiday hours and late-night hours on the first screen, including the phone.' },
        { title: 'What you carry', copy: 'Sections for the categories that bring the trip: spirits, tobacco, snacks, or last-minute essentials.' },
        { title: 'Get here', copy: 'A map, parking notes, and the cross street people use when they search on the way.' },
      ], [
        { q: 'Can each location have its own page?', a: 'Yes. Multi-store operators get a page per address, with that store’s hours.' },
        { q: 'Is this an online shop?', a: 'Only if you sell for pickup or delivery. Otherwise the page is built to drive the visit.' },
      ]),
      leaf('Independent Grocery Stores', pic('food-and-beverage-3'), 'Weekly specials, departments, and a reason to shop the local store.', 'Independent grocers compete with chains on specialty departments, weekly ads, and trust. The site should show this week’s specials, the departments you are known for, and how to find the store.', [
        { title: 'Weekly ad', copy: 'A specials block you can replace each week without a redesign.' },
        { title: 'Departments', copy: 'Meat, produce, bakery, and prepared foods described the way regulars talk about them.' },
        { title: 'Store info', copy: 'Hours, phone, and parking, plus a jobs or vendor note if you need one.' },
      ], [
        { q: 'Can we post the weekly ad as a page?', a: 'Yes. The ad can be a page or a set of specials, and the old week comes down when the new one goes up.' },
        { q: 'Do you build a loyalty app?', a: 'When the store wants offers on a phone, we build the iOS and Android app around the same specials.' },
      ]),
      leaf('Ethnic Grocery & Specialty Markets', pic('food-and-beverage-2'), 'The foods people drive across town for, named in the language they search.', 'Specialty markets win when the site names the foods, the brands, and the holidays people are shopping for. ZeOrbit writes those pages so a search for the cuisine finds the market, then shows hours and what just arrived.', [
        { title: 'What the market carries', copy: 'Departments and signature products, named plainly, with photos from the store.' },
        { title: 'Holiday and weekly finds', copy: 'A section for seasonal goods and new arrivals that regulars check before they drive.' },
        { title: 'Visit details', copy: 'Address, hours, and the neighborhoods you serve.' },
      ], [
        { q: 'Can the site use more than one language?', a: 'Yes, when your shoppers search in more than one language. We keep the phone and hours visible in both.' },
        { q: 'Will every market page look the same?', a: 'No. The departments and the foods you name are specific to this market.' },
      ]),
    ],
  },
  {
    slug: 'retail-and-shopping',
    label: 'Retail & Shopping',
    icon: 'ShoppingBag',
    image: pic('local-commercial-2'),
    summary: 'Shops that need a catalog, a visit reason, and a page that matches what is on the floor.',
    body: 'Retail sites fail when they list a brand story and hide the products, the hours, and the address. ZeOrbit builds shop pages around what people came to buy, whether that is a boutique appointment, a discount run, or a souvenir stop.',
    children: [
      leaf('Retail Stores & Boutiques', pic('beauty-1'), 'Collections, new arrivals, and a reason to visit the shop or buy online.', 'Boutique shoppers want to see what is new, whether their size or style is in, and how to get it. The site should lead with the collection, the store address, and either shopping or a private-appointment request.', [
        { title: 'Collections', copy: 'New arrivals and categories with photos of the actual goods, not a lifestyle banner only.' },
        { title: 'Shop or visit', copy: 'Online checkout when you sell that way, or a store page with hours and parking when you do not.' },
        { title: 'Appointments', copy: 'A styling or private-shop request for boutiques that sell by appointment.' },
      ], [
        { q: 'Can this be a Shopify store?', a: 'Yes. We build on Shopify or a custom catalog, depending on how you already take payment.' },
        { q: 'Do product photos have to be professional?', a: 'Clear photos of the products you sell. We lay them out so the item is the point of the page.' },
      ]),
      leaf('Discount & Dollar Stores', pic('local-commercial-3'), 'Locations, hours, and the deals that make the trip worth it.', 'Discount shoppers compare distance and whether the store is open. The page should list locations, hours, and the kinds of deals you rotate, with a phone number for each store.', [
        { title: 'Store finder', copy: 'Each address with hours, so a chain does not dump every city onto one paragraph.' },
        { title: 'This week’s deals', copy: 'A simple deals block your team can swap without calling a developer.' },
        { title: 'Departments', copy: 'Household, party, grocery, and seasonal, named so search matches the aisle.' },
      ], [
        { q: 'Can every store have a map?', a: 'Yes. Each location page has its own map, hours, and phone.' },
        { q: 'Do you list every SKU?', a: 'Only if you sell online. Otherwise the page sells the visit and the categories.' },
      ]),
      leaf('Smoke Shops & Tobacco Retailers', pic('cbd-1'), 'What the shop carries, the age policy, and how to find the counter.', 'Smoke and tobacco shops need a clear age policy, store hours, and the product categories customers ask for. ZeOrbit keeps the page factual: what you sell, where you are, and how to call, without a generic wellness template.', [
        { title: 'Product categories', copy: 'The lines you want customers to know you carry, with an age notice beside them.' },
        { title: 'Store facts', copy: 'Hours, address, parking, and the phone, on the first screen.' },
        { title: 'Compliance-minded copy', copy: 'Plain descriptions of the shop. No medical claims, no copied CBD blog tone.' },
      ], [
        { q: 'Will the page make health claims?', a: 'No. We describe the shop and the products you choose to list, and we do not invent wellness claims.' },
        { q: 'Can we add more than one location?', a: 'Yes. Each shop gets its own hours and map.' },
      ]),
      leaf('Souvenir & Tourist Shops', pic('tour-and-travel-1'), 'What visitors can buy near the attraction, and when the shop is open.', 'Tourist shops are found by people who are already nearby and searching on a phone. The page should name the landmark, the kinds of gifts, and today’s hours.', [
        { title: 'Near the attraction', copy: 'The landmark or district in the heading, plus walking directions from it.' },
        { title: 'What you sell', copy: 'Local gifts, apparel, and keepsakes with photos from the shop.' },
        { title: 'Season hours', copy: 'Peak-season and off-season hours so visitors do not arrive to a locked door.' },
      ], [
        { q: 'Can we mention the nearby attraction?', a: 'Yes. That is how visitors search. The page names the place and then shows your shop.' },
        { q: 'Do you build online gift checkout?', a: 'When you ship, yes. When you only sell in the shop, the page is built to get the visit.' },
      ]),
      leaf('Flea Markets & Swap Meets', pic('event-management-1'), 'Market days, vendor info, and a map of the grounds.', 'People need the market day, the open hours, and what kind of vendors are there. Vendors need a way to apply. ZeOrbit splits those two jobs so shoppers and sellers are not reading the same wall of text.', [
        { title: 'This week’s market', copy: 'Day, hours, admission, and what shoppers will find on the grounds.' },
        { title: 'Vendor applications', copy: 'A form for booth size, category, and contact, sent to the office that assigns spaces.' },
        { title: 'Find the grounds', copy: 'Entrance, parking, and a map so first-timers are not circling the lot.' },
      ], [
        { q: 'Can vendor rules live on their own page?', a: 'Yes. Shoppers see the market day. Vendors get the application and the rules.' },
        { q: 'Can the schedule change weekly?', a: 'Yes. Market dates are a section you update, not a paragraph baked into the design.' },
      ]),
    ],
  },
  {
    slug: 'hospitality-and-tourism',
    label: 'Hospitality & Tourism',
    icon: 'Hotel',
    image: pic('hospitality-1'),
    summary: 'Stays, tours, and marinas that need a real booking path, not a photo and a phone number buried in the footer.',
    body: 'Hospitality and tourism bookings go to the place a traveler can understand in a minute: the room or the boat, the price range, and how to reserve. ZeOrbit builds that path for hotels, parks, charters, and rental desks.',
    children: [
      leaf('Hotels & Motels', pic('hospitality-1'), 'Rooms, rates, and a booking path that does not send guests away.', 'Hotel sites lose the stay when the photos are stock and the book button opens a third-party maze. The page should show the room types you actually sell, what is included, and a way to check dates.', [
        { title: 'Rooms', copy: 'Room types, beds, and what is included, with photos of those rooms.' },
        { title: 'Book a stay', copy: 'A booking link or request that keeps the guest on your property, not a generic listing.' },
        { title: 'Area and arrival', copy: 'Parking, check-in time, and the neighborhoods or freeway exits guests use.' },
      ], [
        { q: 'Can you connect our booking engine?', a: 'Yes. We connect the engine you already pay for and put the book button where the room is described.' },
        { q: 'Do motels get a simpler page?', a: 'Yes. Rates, room types, and tonight’s availability matter more than a resort story.' },
      ]),
      leaf('Resorts & Vacation Properties', pic('hospitality-2'), 'The stay, the activities, and how to hold the dates.', 'Resort guests are comparing the property, not just a nightly rate. The site should show the rooms or homes, what there is to do on site, and how to request or book dates.', [
        { title: 'The property', copy: 'Villas, rooms, or homes with who they sleep and what they include.' },
        { title: 'On-site plans', copy: 'Dining, activities, and events that are actually offered, with a way to add them.' },
        { title: 'Hold the dates', copy: 'A booking or inquiry that asks for dates, party size, and a phone number.' },
      ], [
        { q: 'Can each home have its own page?', a: 'Yes. Vacation rentals and resort units can each have a page with photos and a booking path.' },
        { q: 'Will activities be generic?', a: 'No. We list what your property runs, not a stock list of “things to do.”' },
      ]),
      leaf('RV Parks & Campgrounds', pic('tour-and-travel-2'), 'Site types, hookups, and how to reserve a space.', 'Campers need hookups, site length, and whether the night is available. A park website should spell out site types, rules, and the reservation path before the photo of the sunset.', [
        { title: 'Sites and hookups', copy: 'Full hookup, partial, tent, and big-rig notes, with rates if you publish them.' },
        { title: 'Reserve a site', copy: 'A booking link or a request for dates, rig length, and contact.' },
        { title: 'Park facts', copy: 'Dump station, wifi, pets, and quiet hours, so the rules are not a surprise at check-in.' },
      ], [
        { q: 'Can we show a site map?', a: 'Yes. A map of the park helps guests pick a site and helps you explain the layout.' },
        { q: 'Do you handle seasonal rates?', a: 'The page can show seasonal notes and point the reservation tool at the current rate.' },
      ]),
      leaf('Hostels & Budget Accommodations', pic('hospitality-3'), 'Beds, shared rooms, and a price a traveler can trust.', 'Hostel guests compare the bed, the bathroom, and the price. The page should show dorms and private rooms separately, say what is included, and offer a way to book.', [
        { title: 'Beds and rooms', copy: 'Dorm size, private rooms, and what linen or lockers include.' },
        { title: 'Book a bed', copy: 'A booking path that names the room type, not a single “check availability” button with no detail.' },
        { title: 'House notes', copy: 'Check-in hours, kitchen, lockers, and the neighborhood.' },
      ], [
        { q: 'Can dorms and private rooms be separate?', a: 'Yes. Travelers should not have to guess which price is the shared bed.' },
        { q: 'Is the design the same as a hotel?', a: 'No. The page is built around beds, shared spaces, and a lower-cost stay.' },
      ]),
      leaf('Marinas & Yacht Clubs', pic('tour-and-travel-3'), 'Slips, membership, and how to request a berth.', 'Boaters look for slip length, amenities, and who to call about a transient night. A marina site should list the slips, the fuel and services, and a berth request.', [
        { title: 'Slips', copy: 'Lengths you can take, power, and whether transient nights are open.' },
        { title: 'Club and services', copy: 'Fuel, pump-out, yard, and membership, each as its own short section.' },
        { title: 'Request a berth', copy: 'A form for boat length, dates, and a phone number that reaches the dock office.' },
      ], [
        { q: 'Can members have a separate note?', a: 'Yes. Guest slips and member information can live on different sections so visitors are not reading club rules first.' },
        { q: 'Do you show the harbor?', a: 'We use your photos of the docks and the harbor, with the facts beside them.' },
      ]),
      leaf('Fishing Charters & Boat Tours', pic('tour-and-travel-1'), 'The trip, the boat, and a way to hold seats for a date.', 'Charter guests want the length of the trip, what is caught or seen, what to bring, and whether Saturday is open. The page is the trip, then the booking.', [
        { title: 'The trip', copy: 'Duration, departure dock, group size, and what the price includes.' },
        { title: 'Hold seats', copy: 'A request or booking for the date, the headcount, and a phone number.' },
        { title: 'What to expect', copy: 'What to bring, weather calls, and the license or waiver note you already use.' },
      ], [
        { q: 'Can each trip type have a page?', a: 'Yes. A half-day fish, a whale watch, and a sunset cruise should not share one vague paragraph.' },
        { q: 'Do you take the deposit on the site?', a: 'We connect the payment or deposit tool you use, or send a request your office confirms.' },
      ]),
      leaf('Boat Rental Businesses', pic('tour-and-travel-2'), 'The boats, the rates, and how to reserve one.', 'Renters compare the boat, the hourly or daily rate, and whether they need a license. The site should show the fleet, the rules, and a reservation for the date and the boat.', [
        { title: 'The fleet', copy: 'Each boat or class with capacity, rate, and a photo of that boat.' },
        { title: 'Rules up front', copy: 'License, deposit, fuel, and the minimum age, before the renter requests a time.' },
        { title: 'Reserve', copy: 'Date, duration, and party size sent to the desk that assigns the boat.' },
      ], [
        { q: 'Can jet skis and pontoons be separate?', a: 'Yes. Different craft get their own rates and rules so nobody books the wrong one.' },
        { q: 'Will you list every hour as available?', a: 'We connect your calendar if you have one. Otherwise the request asks for the time you confirm.' },
      ]),
    ],
  },
  {
    slug: 'entertainment-and-recreation',
    label: 'Entertainment & Recreation',
    icon: 'Music',
    image: pic('event-management-1'),
    summary: 'Venues and play spaces that sell the next visit: the lane, the show, the party, or the court.',
    body: 'Entertainment businesses are booked from a phone in the parking lot or a parent planning a Saturday. The page has to show what you play, what it costs to start, and how to reserve.',
    children: [
      leaf('Bowling Alleys', pic('gym-and-fitness-1'), 'Open play, leagues, and party packages with a way to reserve lanes.', 'Bowlers need lane availability, shoe rental, and whether a birthday party is a package or a guess. The site should separate open play, leagues, and parties.', [
        { title: 'Open play', copy: 'Rates, shoe rental, and hours for people who just want a lane.' },
        { title: 'Leagues', copy: 'The nights you run and a sign-up that asks for the team and a contact.' },
        { title: 'Parties', copy: 'Party packages with headcount, what is included, and a date request.' },
      ], [
        { q: 'Can parties and open bowl be different pages?', a: 'Yes. Parents and league bowlers are not looking for the same thing.' },
        { q: 'Do you show cosmic or late-night hours?', a: 'Yes, as their own hours, so they are not buried under the daytime rate.' },
      ]),
      leaf('Arcades & Gaming Centers', pic('gym-and-fitness-2'), 'Games, party rooms, and what a visit costs.', 'Arcade guests want to know the games, whether it is all-you-can-play, and if there is a party room. The page leads with that, plus hours and age notes.', [
        { title: 'Play options', copy: 'Cards, unlimited play, or redemption, explained in the words you use at the counter.' },
        { title: 'Parties', copy: 'Room size, what is included, and a request for the birthday date.' },
        { title: 'Visit info', copy: 'Hours, age policy, food, and parking.' },
      ], [
        { q: 'Can we list featured games?', a: 'Yes. A short list of what is on the floor, updated when the lineup changes.' },
        { q: 'Is food included in the page?', a: 'If you serve it, yes. If you do not, we do not invent a cafe.' },
      ]),
      leaf('Pool Halls & Billiard Clubs', pic('artists-1'), 'Tables, rates, and league nights.', 'A pool hall page should say how tables are priced, whether you take reservations, and which nights are leagues. Members and walk-ins should see different notes if the rules differ.', [
        { title: 'Table rates', copy: 'Hourly or per-person rates, and how many tables you have.' },
        { title: 'Leagues and events', copy: 'The night, the format, and how to join.' },
        { title: 'Reserve a table', copy: 'A request for time, group size, and a phone number.' },
      ], [
        { q: 'Can members see a different rate?', a: 'Yes. Member nights and walk-in rates can be labeled separately.' },
        { q: 'Do you include food and drink?', a: 'Only if the hall serves them. The page stays about tables first.' },
      ]),
      leaf('Live Music & Concert Venues', pic('artists-2'), 'The show calendar, tickets, and the room.', 'A venue site is the calendar. Each show needs the artist, the time, the age line, and where to get tickets. The room and the bar support that, they do not replace it.', [
        { title: 'Calendar', copy: 'Upcoming shows with date, time, and a ticket link or a door price.' },
        { title: 'The room', copy: 'Capacity notes, age policy, and what the night feels like, with photos of the room.' },
        { title: 'Private holds', copy: 'A form for buyouts and private events that is separate from the public calendar.' },
      ], [
        { q: 'Can the calendar be updated every week?', a: 'Yes. Shows are entries, not a paragraph you have to rewrite.' },
        { q: 'Do you sell tickets on the site?', a: 'We link the seller you use, or list the door price when that is how the show works.' },
      ]),
      leaf('Go-Kart Tracks & Adventure Centers', pic('gym-and-fitness-3'), 'Heats, height rules, and party bookings.', 'Adventure guests need the height or age rule, the length of a session, and whether a group can book together. The page puts the rules next to the price so nobody arrives and cannot ride.', [
        { title: 'Sessions', copy: 'Heat length, price, and the height or age requirement.' },
        { title: 'Group bookings', copy: 'A party form with headcount, date, and what the package includes.' },
        { title: 'What else is on site', copy: 'Only the attractions you actually run, each with its own rule.' },
      ], [
        { q: 'Can waivers be mentioned?', a: 'Yes. We say a waiver is required and link the form you already use.' },
        { q: 'Will every attraction share one price?', a: 'No. Karts, mini golf, or other attractions get their own session details.' },
      ]),
      leaf('Casinos & Bingo Halls', pic('event-management-2'), 'Games, hours, and how to find the floor.', 'Players look for the games you offer, the hours, and the promotions that are real this week. The page stays specific to your floor and your local rules, with a clear address.', [
        { title: 'The floor', copy: 'The games you run and the hours the floor is open.' },
        { title: 'This week', copy: 'A promotions block your team can change, so last month’s night is not still featured.' },
        { title: 'Visit', copy: 'Address, parking, age policy, and the phone.' },
      ], [
        { q: 'Can promotions be updated in house?', a: 'Yes. The weekly block is meant to change without a new design.' },
        { q: 'Do you give gambling advice on the page?', a: 'No. We describe your venue, hours, and offers. We do not write play strategy.' },
      ]),
      leaf('Comedy Clubs & Performance Venues', pic('artists-3'), 'The lineup, ticket prices, and the food or drink minimum.', 'Comedy and performance guests buy a specific show. The page needs the comic or the production, the showtime, the ticket price, and any drink minimum before they click buy.', [
        { title: 'Lineup', copy: 'Each show with the name, the time, and the ticket link.' },
        { title: 'Room notes', copy: 'Age line, dinner seating, and the minimum, written where the ticket is.' },
        { title: 'Private buyouts', copy: 'A separate request for groups that want the room.' },
      ], [
        { q: 'Can dinner and show be explained together?', a: 'Yes, when you sell them together. The seat and the meal are one offer, not two mysteries.' },
        { q: 'Who updates the comics?', a: 'Your team can change the lineup as shows are booked.' },
      ]),
      leaf("Children's Play Centers", pic('event-management-3'), 'Ages, play sessions, and birthday parties parents can book.', 'Parents need the age range, sock policy, session length, and whether a birthday room is available. The page answers those before the photo gallery.', [
        { title: 'Open play', copy: 'Ages, session length, price, and what to wear or bring.' },
        { title: 'Birthday parties', copy: 'Package size, what is included, and a date request.' },
        { title: 'Visit rules', copy: 'Waiver, socks, food, and parking in short lines parents can scan.' },
      ], [
        { q: 'Can toddlers and older kids be separate?', a: 'Yes, when the center splits ages. Each session says who it is for.' },
        { q: 'Do you build a waiver into the site?', a: 'We link the waiver you use and say it is required before play.' },
      ]),
      leaf('Indoor Sports Centers', pic('gym-and-fitness-1'), 'Courts, leagues, and how to book a field or a court.', 'Indoor sports customers want a court, a league, or a training hour. The site should separate those, with the sport named and a way to reserve.', [
        { title: 'Book a court', copy: 'Sports you host, court count, and a reservation request.' },
        { title: 'Leagues', copy: 'Season, skill level, and a sign-up with a team contact.' },
        { title: 'Training', copy: 'Camps or lessons only if you run them, with age and schedule.' },
      ], [
        { q: 'Can soccer and basketball be separate pages?', a: 'Yes. Each sport gets its own booking details when the rules differ.' },
        { q: 'Do you include memberships?', a: 'When you sell them. Court rental and membership are labeled so they are not one price.' },
      ]),
    ],
  },
  {
    slug: 'automotive-and-transportation',
    label: 'Automotive & Transportation',
    icon: 'Car',
    image: pic('automotive-1'),
    summary: 'Stations, shops, and rental counters that need hours, services, and a way to pull in or book.',
    body: 'Automotive and transportation customers decide from a phone: are you open, do you do this job, and how do they get here. ZeOrbit builds those pages around the service and the bay, not a generic car photo.',
    children: [
      leaf('Gas Stations', pic('automotive-1'), 'Hours, fuel, and the shop or car wash attached to the station.', 'A station page is for someone already driving. It needs hours, the address, and whether you have diesel, a shop, or a car wash.', [
        { title: 'Open now', copy: 'Hours and holiday hours on the first screen, with the phone.' },
        { title: 'Fuel and services', copy: 'The fuels and the extra services you actually offer, named separately.' },
        { title: 'Directions', copy: 'The cross street and the highway exit drivers use.' },
      ], [
        { q: 'Can each station be its own page?', a: 'Yes. Hours and services differ by address, so each station stands alone.' },
        { q: 'Do you list live fuel prices?', a: 'We can show a price block your team updates. We do not invent a live feed you do not have.' },
      ]),
      leaf('Truck Stops & Travel Centers', pic('automotive-2'), 'Parking, showers, food, and the services a driver looks up from the highway.', 'Truck drivers search for parking, showers, diesel, and whether the lot takes big rigs. The page should answer those in that order, plus the highway exit.', [
        { title: 'For drivers', copy: 'Truck parking, showers, laundry, and scales if you have them.' },
        { title: 'Fuel and shop', copy: 'Diesel, DEF, and the store or restaurant on site.' },
        { title: 'How to enter', copy: 'The exit, the lot entrance, and a phone for the desk.' },
      ], [
        { q: 'Can amenities be a simple list?', a: 'Yes. Drivers scan. We keep amenities as a list, not a story.' },
        { q: 'Do you include a restaurant page?', a: 'If the center has one, it gets its own hours so it is not confused with the fuel desk.' },
      ]),
      leaf('Car Washes & Auto Detailing Centers', pic('automotive-3'), 'Wash packages, memberships, and how to book a detail.', 'Wash customers compare the package and whether they can stay in the car. Detail customers want a booking. The site splits those two offers.', [
        { title: 'Wash menu', copy: 'Packages, what each includes, and membership if you sell one.' },
        { title: 'Detail booking', copy: 'A request for vehicle type, the package, and a time.' },
        { title: 'Locations', copy: 'Each tunnel or shop with hours and a map.' },
      ], [
        { q: 'Can memberships have a sign-up?', a: 'Yes. The membership is its own path, separate from a one-time wash.' },
        { q: 'Do you show before-and-after work?', a: 'Yes, when you have photos of your own work. We do not use random car photos.' },
      ]),
      leaf('Auto Repair & Tire Shops', pic('automotive-2'), 'The repairs you do, a way to request a visit, and shop hours.', 'Repair customers search the job: brakes, tires, oil, check engine. The page should name the work you take, the hours, and a request that asks for the vehicle and the problem.', [
        { title: 'Services', copy: 'The jobs you want to be found for, each with a plain description.' },
        { title: 'Request service', copy: 'Vehicle, the concern, and a phone number for the advisor.' },
        { title: 'Shop facts', copy: 'Hours, shuttle or wait policy, and the address.' },
      ], [
        { q: 'Can each service have a page?', a: 'Yes. Brakes, tires, and diagnostics can each be a page when you want them found in search.' },
        { q: 'Do you publish prices?', a: 'Only the prices you want public. Estimates can stay as a request.' },
      ]),
      leaf('RV Dealerships & Rental Centers', pic('automotive-1'), 'The inventory or rental fleet, and how to tour or reserve.', 'RV buyers and renters need the unit, the length, and how to see it or take it out. Sales and rentals should not be one blended paragraph.', [
        { title: 'Inventory or fleet', copy: 'Units with length, sleeps, and a photo, or a rental class with a daily rate.' },
        { title: 'Tour or reserve', copy: 'A visit request for sales, or dates and a pickup for rentals.' },
        { title: 'Service', copy: 'The service desk, if you have one, with its own hours.' },
      ], [
        { q: 'Can sales and rentals be separate?', a: 'Yes. A buyer and a weekend renter should land on different pages.' },
        { q: 'Do you integrate a DMS?', a: 'We link or embed the inventory you already maintain instead of retyping every unit.' },
      ]),
      leaf('Parking Garages & Facilities', pic('local-commercial-2'), 'Rates, height limits, and how to enter the garage.', 'Parkers need the rate, the clearance, and whether the garage is open tonight. The page puts those three facts first, then monthly parking if you sell it.', [
        { title: 'Rates', copy: 'Hourly, daily, and event rates, labeled so they are not one number.' },
        { title: 'Clearance and entrance', copy: 'Height limit and which street the entrance is on.' },
        { title: 'Monthly', copy: 'A request for monthly parking when you offer it, separate from visitor rates.' },
      ], [
        { q: 'Can event rates be called out?', a: 'Yes. Event nights get their own note so weekday rates are not misleading.' },
        { q: 'Do you show live space counts?', a: 'Only if you have a count we can connect. Otherwise we show hours and rates.' },
      ]),
    ],
  },
  {
    slug: 'personal-and-lifestyle-services',
    label: 'Personal & Lifestyle Services',
    icon: 'Scissors',
    image: pic('beauty-1'),
    summary: 'Studios and shops booked by appointment, with the service menu and a way to get on the book.',
    body: 'Personal services are chosen from the menu, the photos of the work, and whether there is an opening. ZeOrbit builds the page around the appointment.',
    children: [
      leaf('Laundromats & Laundry Centers', pic('local-commercial-1'), 'Hours, machine types, and wash-and-fold if you offer it.', 'Laundry customers need to know if you are open, if there are large machines, and whether you wash-and-fold. The page answers that, plus the address.', [
        { title: 'Self-serve', copy: 'Hours, machine sizes, and payment, including card or coin.' },
        { title: 'Wash-and-fold', copy: 'A drop-off request with the service, the pickup day, and a phone number.' },
        { title: 'Find the shop', copy: 'Address, parking, and the attendant hours if they differ from machine hours.' },
      ], [
        { q: 'Can drop-off and self-serve be separate?', a: 'Yes. They are different jobs and different hours for a lot of shops.' },
        { q: 'Do you list commercial accounts?', a: 'When you take them. Hotels and gyms get a short account request, not the same form as a household drop-off.' },
      ]),
      leaf('Tattoo & Piercing Studios', pic('beauty-2'), 'Artists, booking, and a portfolio of the studio’s own work.', 'Clients pick a studio from the work and the artist. The site should show the artists, how booking works, the deposit, and an age policy.', [
        { title: 'Artists', copy: 'Each artist with the work they do and how to request them.' },
        { title: 'Book', copy: 'A request that asks for the idea, the placement, and a deposit note you already use.' },
        { title: 'Studio rules', copy: 'Age policy, ID, and what to do before the appointment.' },
      ], [
        { q: 'Can each artist have a page?', a: 'Yes. Clients searching a name should land on that artist, then the booking.' },
        { q: 'Whose photos do you use?', a: 'Yours. We do not fill a tattoo page with unrelated stock.' },
      ]),
      leaf('Barbershops & Hair Salons', pic('beauty-1'), 'Services, artists, and a booking button that matches the chair.', 'Salon and barbershop clients want the service, the price range if you show it, and an opening. The page lists the menu and sends the booking to the tool you already use.', [
        { title: 'Service menu', copy: 'Cuts, color, and the other services you sell, with timing if you publish it.' },
        { title: 'The team', copy: 'Artists or barbers with the work they are known for.' },
        { title: 'Book', copy: 'A booking link per person or per service, not a phone number as the only option.' },
      ], [
        { q: 'Can you connect our booking app?', a: 'Yes. We use the scheduler you already run and put it on the service.' },
        { q: 'Do walk-in shops need booking?', a: 'If you take walk-ins, the page says so and still shows today’s hours.' },
      ]),
      leaf('Nail Salons & Beauty Spas', pic('beauty-3'), 'The menu, the spa services, and how to book a time.', 'Nail and spa clients compare the service list and whether they can book a tech or a room. The site keeps the menu scannable and the booking next to the service.', [
        { title: 'Menu', copy: 'Manicures, enhancements, and spa services as separate groups.' },
        { title: 'Book a time', copy: 'A scheduler link or a request for the service, the day, and a phone number.' },
        { title: 'First visit', copy: 'What to expect, including how early to arrive and the cancellation note you use.' },
      ], [
        { q: 'Can spa and nails be different pages?', a: 'Yes, when they are different appointments and different rooms.' },
        { q: 'Will prices be listed?', a: 'Only the prices you want on the menu. The rest stay as “see menu in salon” or a request.' },
      ]),
      leaf('Pet Boarding & Grooming Facilities', pic('beauty-2'), 'Boarding, daycare, and grooming with requirements owners can read first.', 'Pet owners need vaccines, what a stay includes, and how to reserve a kennel or a groom. The page separates boarding from grooming so the requirements are not mixed.', [
        { title: 'Boarding and daycare', copy: 'What a stay includes, the vaccine list, and a reservation for the dates.' },
        { title: 'Grooming', copy: 'The breeds and services you take, plus a booking request.' },
        { title: 'Tour', copy: 'A visit request for owners who want to see the facility before they reserve.' },
      ], [
        { q: 'Can vaccine rules be on the page?', a: 'Yes. Owners should read them before they request dates.' },
        { q: 'Do you build a pet portal?', a: 'When you want photo updates on a phone, we can add that as an app. The website still has to take the booking.' },
      ]),
    ],
  },
  {
    slug: 'markets-events-and-venues',
    label: 'Markets, Events & Venues',
    icon: 'CalendarDays',
    image: pic('event-management-2'),
    summary: 'Markets and rooms that are booked by the date: the vendor, the couple, or the organizer.',
    body: 'Markets, events, and venues sell a date. The website has to show the space or the market, what is included, and how to ask for that date before it is gone.',
    children: [
      leaf('Farmers Markets & Public Markets', pic('food-and-beverage-2'), 'Market days, vendors, and how to become one.', 'Shoppers need the day, the hours, and what kind of vendors are there. Vendors need an application. ZeOrbit gives each of those its own path.', [
        { title: 'Shop the market', copy: 'Day, hours, location, and the kinds of vendors on the grounds.' },
        { title: 'Vendors', copy: 'An application for category, space, and contact.' },
        { title: 'Find it', copy: 'The lot or hall, parking, and rain-day notes if you publish them.' },
      ], [
        { q: 'Can the vendor list change weekly?', a: 'Yes. Featured vendors are a section, not a permanent paragraph.' },
        { q: 'Is this the same as a grocery page?', a: 'No. A market page is about the day and the vendors, not a store aisle.' },
      ]),
      leaf('Wedding & Banquet Venues', pic('event-management-2'), 'Capacity, packages, and a way to check a date.', 'Couples compare capacity, what is included, and whether the date is open. The page should show the rooms, the guest count, and a date request.', [
        { title: 'Rooms', copy: 'Each room with seated and standing counts and a photo of that room.' },
        { title: 'What is included', copy: 'Tables, catering rules, and the hours, written as facts.' },
        { title: 'Check a date', copy: 'A form for the date, the guest count, and a phone number.' },
      ], [
        { q: 'Can packages be listed without prices?', a: 'Yes. We list what is included and leave price for the tour if that is how you sell.' },
        { q: 'Do you build a guest website for each wedding?', a: 'That is separate from the venue site. The venue page is for booking the room.' },
      ]),
      leaf('Convention & Event Centers', pic('event-management-3'), 'Halls, floor plans, and a planner request.', 'Planners need square footage, the halls, loading, and who to send an RFP to. The site is a set of facts and a request, not a slogan.', [
        { title: 'Halls', copy: 'Each hall with size, capacity, and a floor plan if you have one.' },
        { title: 'Planner kit', copy: 'Loading, power, and the documents you already hand to organizers.' },
        { title: 'Request the dates', copy: 'Event type, dates, attendance, and a contact for the sales desk.' },
      ], [
        { q: 'Can floor plans be downloaded?', a: 'Yes. We link the files you already give planners.' },
        { q: 'Will public events and rentals be mixed?', a: 'No. A public show calendar and a rental request are separate sections.' },
      ]),
    ],
  },
  {
    slug: 'storage-and-outdoor-recreation',
    label: 'Storage & Outdoor Recreation',
    icon: 'Warehouse',
    image: pic('construction-1'),
    summary: 'Facilities people choose by unit size or by a bay they can book.',
    body: 'Storage customers want a unit size and a gate. Golfers want a bay and a time. ZeOrbit builds those two kinds of pages separately so neither one reads like a generic local business.',
    children: [
      leaf('Self-Storage Facilities', pic('construction-1'), 'Unit sizes, access hours, and how to reserve a unit.', 'Storage shoppers compare size, climate control, and gate access. The page lists the sizes you offer and a way to reserve or tour, plus the address.', [
        { title: 'Unit sizes', copy: 'The sizes and climate options you have, with a starting rate if you publish one.' },
        { title: 'Access', copy: 'Gate hours, truck access, and what is allowed on site.' },
        { title: 'Reserve', copy: 'A request for size, move-in date, and a phone number.' },
      ], [
        { q: 'Can each location be separate?', a: 'Yes. Sizes and gate hours belong to that facility’s address.' },
        { q: 'Do you promise a unit is free?', a: 'No. The request asks for the size. Your office confirms what is open.' },
      ]),
      leaf('Golf Driving Ranges', pic('gym-and-fitness-3'), 'Bays, buckets, and lessons with a way to book a time.', 'Range guests want to know if there are covered bays, what a bucket costs, and whether they can book a lesson. The page separates open hitting from lessons.', [
        { title: 'Hit balls', copy: 'Bay types, bucket prices, and hours, including lights if you have them.' },
        { title: 'Lessons', copy: 'Coaches and a request for the lesson type and a time.' },
        { title: 'Leagues and events', copy: 'Only the nights you run, with how to join.' },
      ], [
        { q: 'Can members get a separate rate?', a: 'Yes. Membership and walk-up buckets are labeled apart.' },
        { q: 'Do you include a pro shop?', a: 'If you have one. It does not replace the bay information.' },
      ]),
    ],
  },
]

export const LEGACY_INDUSTRY_SLUGS = {
  'food-and-beverage': 'restaurants-and-food',
  manufacturing: '',
  law: '',
  automotive: 'automotive-and-transportation',
  'local-commercial': 'retail-and-shopping',
  'real-estate': '',
  'gym-and-fitness': 'entertainment-and-recreation',
  cbd: 'retail-and-shopping',
  'saas-and-tech': '',
  beauty: 'personal-and-lifestyle-services',
  consultants: '',
  'event-management': 'markets-events-and-venues',
  artists: 'entertainment-and-recreation',
  it: '',
  'tour-and-travel': 'hospitality-and-tourism',
  insurance: '',
  medical: '',
  construction: '',
  education: '',
  dental: '',
  'non-profit': '',
  hospitality: 'hospitality-and-tourism',
}

const pages = []
for (const group of INDUSTRY_GROUPS) {
  pages.push({
    kind: 'group',
    slug: group.slug,
    label: group.label,
    icon: group.icon,
    image: group.image,
    summary: group.summary,
    body: group.body,
    children: group.children,
  })
  for (const child of group.children) {
    pages.push({ ...child, parentSlug: group.slug, parentLabel: group.label })
  }
}

export const INDUSTRY_BY_SLUG = Object.fromEntries(pages.map((page) => [page.slug, page]))

export const HOME_INDUSTRY_ITEMS = INDUSTRY_GROUPS.map((group) => ({
  icon: group.icon,
  slug: group.slug,
  label: group.label,
  blurb: group.summary,
  image: group.image,
  count: group.children.length,
}))

export function industryPath(labelOrSlug) {
  if (INDUSTRY_BY_SLUG[labelOrSlug]) return `/industries/${labelOrSlug}`
  if (Object.prototype.hasOwnProperty.call(LEGACY_INDUSTRY_SLUGS, labelOrSlug)) {
    const legacy = LEGACY_INDUSTRY_SLUGS[labelOrSlug]
    return legacy ? `/industries/${legacy}` : '/industries'
  }
  return `/industries/${industrySlug(labelOrSlug)}`
}

export function industryPhotos(label) {
  const slug = INDUSTRY_BY_SLUG[label] ? label : industrySlug(label)
  const page = INDUSTRY_BY_SLUG[slug]
  if (!page) return [pic('hospitality-1'), pic('hospitality-2'), pic('hospitality-3')]
  if (page.kind === 'group') return [page.image, ...page.children.map((child) => child.image)].slice(0, 3)
  return [page.image, pic('hospitality-2'), pic('hospitality-3')]
}

export function industryPaths() {
  return ['/industries', ...pages.map((page) => `/industries/${page.slug}`)]
}
