# VINCORA website

Plain HTML, CSS and JavaScript. No build step, no libraries, no cookies.
Upload the whole folder to any static host (Netlify, Cloudflare Pages, Vercel, or your own hosting).

## Folder structure

    index.html        Home
    work.html         Portfolio and case studies
    services.html     What's included
    process.html      The 4 steps in detail
    pricing.html      How pricing works, package slots, quote form, links to the 3 stage pages
    pricing-starting-out.html     "Starting out": Starter, up to 5 pages, £200 launch price until 31 March 2027 (then from £350)
    pricing-growing.html          "Growing": Standard, 6 or more pages, from £550
    pricing-established.html      "Established": Complete, 15 or more pages, from £1,000
    about.html        Joe and Sam, why we work this way
    contact.html      Booking slot, enquiry form, email and phone
    privacy.html      Privacy notice (worth a legal check at some point)
    404.html          Page not found
    favicon.ico
    css/styles.css    All styles (palette, type and spacing as CSS variables at the top)
    js/main.js        Menu, sticky header, process line, FAQ, form validation, business quiz, constellation background
    assets/fonts/     Sora and Manrope, self-hosted
    assets/img/       favicon.svg, favicon-32.png, apple-touch-icon.png, og-image.png

## Constellation background ("Quiet Constellations")

The network of purple nodes behind the homepage hero, each page header and the final call to action is drawn
by a small script in `js/main.js` (no libraries). Each `<canvas class="constellation">` has:

- `data-constellation`: where the nodes gather. `hero` (right of the headline), `page` (right of page titles) or `edges` (either side of centred text).
- `data-seed`: a number. The same seed always draws the same picture; change it to get a different one.
- `data-grow` (homepage only): the network grows once from its largest node, for about a second, then stops.

It never loops. With reduced motion turned on, or in a background tab, it draws the finished picture straight away.
The idea behind it is written up in `constellation-philosophy.md` in the project files.

## Business quiz ("Not sure where to start?")

Three quick questions that point a visitor to the best page. If they say they want to know the cost,
it sends them to the pricing page for their stage of business (over £50k a month goes to the Established page). The
"Help me choose" button in the header (in the menu on phones) opens it as a popup on every page. (It used to sit in the homepage hero too;
to put it back, add an element with `data-quiz` there.)

## Homepage hero showcase

The homepage hero shows a 3D phone with a recent client site on it, using the `-phone.webp` screenshots in assets/img/work/.
It moves to the next client every 4.5 seconds until someone taps a name, and it stays on the first one with reduced motion turned on.
Tapping the phone opens that client's case study. To add or change a client, add an `<img data-showcase-shot>` and a matching
`<button data-showcase-tab>` (same order) in index.html: `data-glow` is the glow colour as R, G, B.
Nothing opens by itself. To change the questions, answers, wording or which page each answer goes to,
edit the `QUIZ` object in `js/main.js`. The last answer picks the page; the first changes the opening line, and the page-count answer picks which pricing page.

## Before launch: replace every placeholder

Every placeholder is shown on the page in a dashed purple box, so you can spot them.
Search the HTML files for `class="ph"` to find them all.

1. **Logo.** The symbol in the header, footer and favicon is a redraw from the logo overview image,
   because the SVG files weren't shared. Replace it with the official `Vincora-horizontal.svg` (on graphite)
   and the official favicon files from the "1 On graphite" folder.
2. Done: the 48-hour promise covers up to 5 pages (process, FAQ). `[NUMBER] pages` on the three stage pages is each package's page count.
3. Done: one round of revisions is included (home, process, pricing).
4. Trust strip lists the three clients by name. Swap in a Google rating once you have reviews.
5. Done: Our work (work.html) and the homepage cards show Westerman & Co, Adwick Park Foresters FC and
   Doncaster Doors & Joinery. Screenshots are in assets/img/work/ (720 and 1440 wide WebP, 16:10).
6. Results: none are shown yet. Add a real result (e.g. more enquiries) to a case study once a client has one.
7. Testimonials section removed from the homepage until there are real reviews (restore it from git history).
8. Done: one package per stage, all one-off website builds priced by size (updates and the care plan are on pricing.html).
   Starter (Starting out, £200 launch price until 31 March 2027, then from £350, up to 5 pages), Standard (Growing, from £550, 6+ pages, online booking),
   Complete (Established, from £1,000, 15+ pages, blog). Every package includes a gallery, customer reviews and the first
   year of domain and hosting (then £20 a year, or free with the £20 a month care plan). No deposit: one invoice, due in
   14 days. Starting out also shows a £25 referral offer. Budget options on each form follow these prices.
9. Done: photos of Joe and Sam (assets/img/team/, 640x800 WebP, cropped from one group photo).
10. Done: About page founder story and one line each on Joe and Sam.
11. Done: FAQ answers for changes after launch (free for 7 days) and domain/hosting (we manage it and renewals).
12. Done: email (samuel@ and joe@vincora.co.uk) and phone (07715 136815) are in the footer and contact page.
13. Not a limited company yet, so no company name or number is shown. Add it to the footer and privacy page once registered.
14. Booking calendar on hold. "Book a free call" buttons go to contact.html#enquiry; the #book box on the
    contact page explains how to book. When Cal.com or Calendly is ready, embed it in #book and point the
    buttons back at contact.html#book.
15. Privacy page: retention is 6 months. Update the Cookies section if you add analytics, chat or a booking embed (e.g. Cal.com or Calendly).
16. Done: canonical, Open Graph and schema tags use https://vincora.co.uk.
17. Forms use Netlify Forms (`data-netlify="true"`, one form name per page). Email alerts to
    samuel@ and joe@vincora.co.uk are set in Netlify: Site configuration > Forms > Form notifications.

## Assumptions made (check these)

- Market is UK-wide (en-GB, "United Kingdom" in schema). No local-business schema, as there's no local market.
- The 48 hours runs from receiving the client's content, not from booking, and covers small sites only.
- "We reply within one working day" is used on the forms and contact page. Change it if you can't promise that.
- The discovery call is 30 minutes.
- Services listed: custom design, build, mobile-first, SEO basics, hosting and domains, launch and support.
  Remove anything you don't offer; nothing about e-commerce or copywriting is promised.
- Budget ranges on the forms (Under £1,000 up to £5,000+) are guesses. Adjust to match your pricing.
- "You own the website and its content" is stated in the FAQ.
- No analytics, live chat or cookie banner, because the site sets no cookies. Add a banner if you add tracking.
- Headings use Sora, body uses Manrope. Both self-hosted, so no Google Fonts requests.
- Accessibility: white text on Vincora Purple fails contrast (3.66:1), so buttons use dark text on purple.
