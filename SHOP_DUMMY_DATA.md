# Daily Grind: shop data

> The data agent copies this into `config/shop.ts` and `lib/data/mock/` exactly as written. These are the values the site uses: no placeholders.

## Shop

| Field | Value |
|---|---|
| Name | Daily Grind |
| Tagline | Fresh cuts, every day. |
| Address | Molave St, Tugbok, Davao City, Davao del Sur |
| Map link | `https://www.google.com/maps/search/?api=1&query=Molave+St+Tugbok+Davao+City` |
| Phone | 0917 000 0000 |
| Messenger / Facebook | facebook.com/dailygrind |
| Instagram | @dailygrind |
| Currency / locale / timezone | PHP (₱) / en-PH / Asia/Manila |
| Default theme | system (falls back to dark) |

## Hours

| Day | Open | Close |
|---|---|---|
| Monday to Saturday | 9:00 AM | 8:00 PM |
| Sunday | 10:00 AM | 6:00 PM |

Lunch break for each barber: 12:00–1:00 PM, staggered so the shop never closes.

## Policies

- **No deposit.** You pay at the shop, in cash or by GCash.
- **Free cancellation up to 2 hours before.**
- **Late arrival:** we hold your slot for 10 minutes.

The deposit feature is built but switched off.

## Services

| Category | Service | Price | Duration | Note |
|---|---|---|---|---|
| Haircuts | Regular Haircut | **₱100** | 30 min | Most popular |
| Haircuts | Fade (low / mid / high) | ₱100 | 40 min | |
| Haircuts | Kids Cut (12 and under) | ₱100 | 25 min | |
| Beard | Beard Trim & Line-up | ₱100 | 20 min | |
| Extras | Hair Design / Line Art | ₱100 | 20 min | |
| Combos | Haircut + Beard | ₱100 | 50 min | |

## Barbers

| Name | Slug | Specialty | Days off | Rating |
|---|---|---|---|---|
| Jun | jun | Fades and tapers | Sunday | 4.9 (120) |
| Mark | mark | Classic cuts and kids | Monday | 4.8 (95) |
| Rico | rico | Hair designs and line art | Tuesday | 4.9 (88) |
| Paolo | paolo | Beard trims and line-ups | Wednesday | 4.7 (64) |

Every barber does every service, except that only Rico does Hair Design. Photos are black-and-white placeholders.

## Reviews (generate 30 like these)

Ratings from 4 to 5 stars, short and local. Use first name and last initial only.
- "Sulit kaayo, ₱100 lang pero limpyo ang fade." (Carlo D.)
- "Booked online in a minute, no waiting." (Anne M.)
- "Rico's line art is the best in Tugbok." (Jomar P.)

## Mock bookings and clients

- 2 weeks of bookings, about 60–70% of slots full, with one fully booked day (next Saturday) to test the "no slots" path.
- 20 dummy clients. One is **blocked** (to test the block toggle), and one has a note ("Prefers scissors on top").
- 3 walk-ins in the queue.
