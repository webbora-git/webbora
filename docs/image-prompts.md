# Image prompts

Prompts behind every picture in `src/assets` (listed in `src/lib/site-images.ts`). The goal: real-looking, premium photos of places in and around Nairobi, the kind where a local looks at it and thinks "I almost know this place". Clean, well-lit, well-kept, never cheap or messy, and never fake-looking stock.

The `alt` text in `site-images.ts` is a short description for screen readers, not the prompt.

## Style block (add to every photo prompt)

> Premium realistic photograph, shot on a full-frame camera with a 35mm (or 50mm) lens, natural light, shallow depth of field, true-to-life colours, crisp detail, editorial magazine quality. Real Nairobi setting, well kept and tidy. People are busy and not posing for the camera. No readable text or logos.

## Avoid

> cartoon, 3D render, plastic skin, posed grins at the camera, handshakes, thumbs up, clutter, dirt, peeling paint, harsh fluorescent green casts, garbled text, extra fingers, floating UI, heavy filters

## Tips

- Screens: ask for "clean layout blocks, no readable text", then paste the real screenshot over the screen if needed.
- Sizes: 1920 x 1088 for page headers, 1600 x 1200 for product cards, 1536 x 1024 for case and portfolio photos, 1024 x 1024 for people.

---

## Page header paintings (painterly, not photos)

- **valley**: Oil painting, a young man in a hoodie on a mossy rock with a laptop, looking over a green valley, river, tin-roof village and a snow-capped mountain like Mount Kenya. Morning light, open sky for text.
- **peaks**: Oil painting, snow-capped peaks glowing at dawn, mist, a mirror lake, a wooden gazebo among pines.
- **pines**: Oil painting, forested hills sinking into pink and violet mist at sunset, framed by tall pines.
- **clouds**: Oil painting, soft white and lilac clouds rising from both lower corners, calm lavender-blue sky in the middle.
- **studio**: Oil painting, warm software studio at golden hour, wooden desks, monitors with abstract code, plants, tall windows over a city skyline.

## Founder

- **founder**: Editorial portrait of a Kenyan man in his late twenties, black fine-knit sweater, warm slight smile, beside a window in a Westlands apartment at sunset, 85mm f/2, square.

## Product cards

- **websites**: Laptop and phone on a light oak desk showing an elegant skincare online shop, coffee, kraft parcels with twine, eucalyptus, soft morning window light.
- **webapps**: Over-the-shoulder at a warm co-working space in Nairobi, monitor with a polished booking dashboard, laptop beside it, plants and big windows.
- **systems**: Laptop and tablet with a stock management system on a charcoal desk, glass wall onto a tidy warehouse in Industrial Area with labelled cartons and a forklift.
- **ai**: Home office at night, laptop with a dark sales dashboard and assistant chat, brass lamp, tea, the Nairobi skyline glittering through the window.

## Case photos

- **retail**: Bright modern neighbourhood supermarket in Kilimani, shopkeeper at a tablet till, customer paying with M-Pesa on her phone.
- **schools**: Bursar in a blazer at a polished desk with a laptop, window onto a green school compound with red-brick blocks and students in maroon uniforms.
- **clinics**: Modern private clinic reception, white and oak desk, receptionist in a teal tunic booking in a patient, calm waiting area with plants.

## Featured work

- **midnight**: Real screenshot of themidnightnews.com (1536 x 1024).
- **eliteWood**: Interior of a high-end solid wood furniture showroom on Thika Road, Ruiru. Mahogany dining table with upholstered chairs, sage velvet sofa, carved mvule coffee table, walnut bookshelf, bedroom set, polished concrete floor, warm pendants, glass shopfront. No people.
- **hodii**: Real estate listing photo of a modern two-storey home in Runda or Karen, cream walls, stone cladding, big windows, cabro driveway, lawn, bougainvillea and jacaranda, golden hour. Replace with real Hodii screenshots when ready.

## More work

- **trucking**: Logistics yard off Mombasa Road at sunrise, row of clean white trucks, dispatcher in a hi-vis vest with a tablet.
- **laundry**: Bright boutique dry cleaner in Kilimani, white walls, oak counter, rails of pressed shirts and suits in clear covers, folded linen with paper bands, fresh flowers, attendant hanging a suit.
- **moving**: Two movers in navy t-shirts carrying a blanket-wrapped sofa to a clean box truck outside a Kileleshwa apartment block.
- **juice**: Bright artisan juice kitchen, woman in a white apron filling glass bottles, marble counter with mangoes, passion fruit and oranges.
- **charity**: Volunteers handing out flour and exercise books from a white pickup outside a freshly painted rural primary school, pupils in blue uniforms watching.
- **burger**: Stylish Westlands burger kitchen, chef smashing patties, two cheeseburgers and fries on the steel pass, warm moody light.
- **vegetables**: Clean packing shed in Limuru on a misty morning, worker packing a kraft box with sukuma wiki, cabbage, tomatoes and carrots, green hills behind.

## IBMS case study image (src/assets/ibms-showcase.jpg)
Not generated: it is made from real IBMS screenshots (client record on a laptop, overview in dark mode, billing on a phone) on a soft lilac background, 1536 x 1024. Keep everything inside the middle 600 px, because the card crops the sides (the card layout is unchanged from the original). Redo it whenever the dashboard changes a lot.

## Hodii case study image (src/assets/hodii-showcase.jpg)
Made from screenshots of the Hodii code running locally with test listings. The house photos come from a public GitHub research dataset (emanhamed/Houses-dataset: US houses, some with MLS watermarks), so they are stand-ins. Replace this image with screenshots of the live hodii.co.ke before launch. Keep everything inside the middle 600 px, because the card crops the sides.
