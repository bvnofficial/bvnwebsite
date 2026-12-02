// Skinlux website drafts: shared content. Facts from the clinic's own menu, Timely and
// the 22 Nov 2026 website research. Injectables: no prices, no brand names, nurse consult
// only (AHPRA and TGA). Every draft reads this file, so a fix here fixes all five.
window.SL = {
  name: "Skinlux Face & Body",
  links: {
    book: "https://bookings.gettimely.com/booragoonhairfree/bb/book",
    vouchers: "https://bookings.gettimely.com/booragoonhairfree/bb/purchase",
    shop: "https://skinluxfaceandbody.myshopify.com",
    skincheck: "/clients/skinlux/skin-check/index.html?src=website",
    quiz: "/clients/skinlux/quiz/index.html?src=website",
    drafts: "/clients/skinlux/site-drafts/index.html"
  },
  clinics: [
    { id: "booragoon", name: "Booragoon", address: "Suite 15/135 Riseley St, Booragoon WA 6154",
      note: "Level 2, next to Garden City. Free parking.", phone: "0478 817 414", tel: "+61478817414",
      hours: [["Mon to Wed", "9am to 9pm"], ["Thu", "9am to 8pm"], ["Fri", "9am to 9pm"], ["Sat", "9am to 5pm"], ["Sun", "Closed"]],
      map: "https://maps.google.com/?q=135+Riseley+St+Booragoon+WA+6154" },
    { id: "leederville", name: "Leederville", address: "316 Vincent St, Leederville WA 6007",
      note: "On Vincent Street, a short walk from Oxford Street.", phone: "0423 549 335", tel: "+61423549335",
      hours: [["Mon to Wed", "10am to 5pm"], ["Thu", "10am to 7pm"], ["Fri", "10am to 5pm"], ["Sat", "9am to 5pm"], ["Sun", "Closed"]],
      map: "https://maps.google.com/?q=316+Vincent+St+Leederville+WA+6007" }
  ],
  closure: "Both clinics close 20 Dec to 5 Jan and open again Wednesday 6 January.",
  team: [
    { name: "Jellie", role: "Founder and Director", img: "media/jellie.jpg", line: "Passionate about skin health since her teens. Her favourites are Rejuran and regular skin needling for smooth, strong skin." },
    { name: "Leo", role: "Registered Nurse and Cosmetic Injector", img: "media/leo.jpg", line: "Loves helping busy people look refreshed and rested, with collagen boosting treatments and wrinkle relaxers." },
    { name: "Narelle", role: "Dermal Therapist", img: "media/narelle.jpg", line: "Over 20 years in the industry and 8 at Skinlux. Her favourites are peels, Nano Fractional RF, needling, HIFU and Diamond Polar." },
    { name: "Kirsty", role: "Dermal Therapist", img: "media/kirsty.jpg", line: "Fractional RF is her go to: safe for all skin types, with clear results on texture." }
  ],
  reviews: [
    { n: "Claudia B.", t: "Very friendly, caring and flexible. I appreciate their honesty and level of knowledge. Their store can get busy, yet they always look relaxed and willing to help." },
    { n: "Claire B.", t: "I was given great consultation and guidance as I prepared for my wedding, and had a beautiful, glowing complexion on the day. The Diamond Polar RF effects last months!" },
    { n: "Ally", t: "I have been coming here for years for various IPL treatments. Everyone is always so welcoming, knowledgeable and respectful, and makes the process a breeze." },
    { n: "Danniell S.", t: "I had the best facial of my life at Skinlux. I walked in with tired, dry skin and came out fresh as a daisy and relaxed as well." },
    { n: "Rachel", t: "I love how the ladies have personal experience with the treatments offered. It gives me confidence in my treatment choices." },
    { n: "Sorelle M.", t: "A regular since 2019. What I appreciate most is the consistency of excellent service, attention to detail and the care in every treatment." }
  ],
  offers: [
    { id: "hifu", name: "Double chin HIFU", from: "$174", line: "Lift and tighten under the chin in one session. No needles, no downtime." },
    { id: "carbon", name: "Carbon Laser face, LED and consult", from: "$247", line: "Clears congestion and shrinks the look of pores. Back to your day straight after." }
  ],
  groups: ["Light & Energy", "Medical grade", "Signature", "Body", "Cosmetic injectables"],
  treatments: [
    { id: "hifu", name: "HIFU", group: "Light & Energy", line: "Focused ultrasound that lifts and tightens the jaw, chin and brow.", time: "45 to 60 min", downtime: "None", zones: ["jaw", "neck", "brow"], concerns: ["Sagging", "Double chin", "Jawline", "Skin laxity"] },
    { id: "carbon", name: "Carbon Laser Peel", group: "Light & Energy", line: "A carbon mask and laser that clear pores and calm oily, congested skin.", time: "About 1 hour", downtime: "None", zones: ["nose", "cheeks", "forehead"], concerns: ["Congestion", "Pores", "Blackheads", "Dull skin"] },
    { id: "ipl", name: "IPL Skin Correction", group: "Light & Energy", line: "Light that lifts sun spots and settles redness and broken capillaries.", time: "30 to 60 min", downtime: "24 to 48 hours of redness", zones: ["cheeks", "nose", "forehead"], concerns: ["Pigmentation", "Redness", "Rosacea", "Sun damage"] },
    { id: "needling", name: "Skin Needling", group: "Medical grade", line: "Builds new collagen to soften acne scars, lines and large pores.", time: "60 to 90 min", downtime: "About 24 hours", zones: ["cheeks", "forehead", "mouth"], concerns: ["Acne scars", "Fine lines", "Pores", "Texture"] },
    { id: "nanorf", name: "Nano Fractional RF", group: "Light & Energy", line: "Radio frequency that resurfaces scarring and tightens as it heals.", time: "60 min", downtime: "1 to 5 days", zones: ["cheeks", "forehead"], concerns: ["Acne scars", "Wrinkles", "Texture"] },
    { id: "diamond", name: "Diamond Polar RF", group: "Light & Energy", line: "Gentle warmth that firms skin across a course, with no downtime.", time: "60 to 90 min", downtime: "None", zones: ["jaw", "cheeks", "neck"], concerns: ["Firmness", "Early lines", "Collagen"] },
    { id: "plasma", name: "Plasma Fibroblast", group: "Medical grade", line: "Tightens hooded lids and lip lines without surgery.", time: "1 to 1.25 hours", downtime: "About 7 days", zones: ["eyes", "mouth"], concerns: ["Hooded eyelids", "Lip lines", "Crow's feet"] },
    { id: "peels", name: "Clinical and Advanced Peels", group: "Medical grade", line: "Peels matched to your skin for texture, pigment and breakouts.", time: "45 to 75 min", downtime: "None to a few days", zones: ["forehead", "cheeks", "nose"], concerns: ["Texture", "Pigmentation", "Melasma", "Acne"] },
    { id: "bright", name: "Bright & Tight", group: "Signature", line: "Our signature facial for glow and firmness before an event.", time: "1 to 1.5 hours", downtime: "None", zones: ["cheeks", "jaw", "forehead"], concerns: ["Dull skin", "Glow", "Tightening"] },
    { id: "led", name: "LED Therapy", group: "Signature", line: "Calms inflammation and speeds healing. Pairs with most treatments.", time: "30 min", downtime: "None", zones: ["cheeks", "forehead", "nose"], concerns: ["Healing", "Redness", "Acne"] },
    { id: "electro", name: "Electrocautery", group: "Medical grade", line: "Removes skin tags, cherry spots and small bumps cleanly.", time: "45 min", downtime: "Small scabs for a week", zones: ["neck", "eyes"], concerns: ["Skin tags", "Cherry angioma"] },
    { id: "cosmelan", name: "Cosmelan", group: "Medical grade", line: "A depigmentation program for stubborn melasma and dark patches.", time: "Program", downtime: "Some peeling", zones: ["cheeks", "forehead", "mouth"], concerns: ["Melasma", "Pigmentation"] },
    { id: "body", name: "Body Sculpting", group: "Body", line: "EMS LUX and Venus Legacy for tone, cellulite and stubborn areas.", time: "30 min per area", downtime: "None", zones: [], concerns: ["Stubborn fat", "Cellulite", "Muscle tone"] },
    { id: "shr", name: "IPL Hair Removal", group: "Body", line: "Fast, comfortable SHR hair reduction for face and body.", time: "15 to 60 min", downtime: "None", zones: ["mouth"], concerns: ["Hair removal", "Ingrown hairs"] },
    { id: "exogrow", name: "Exo Grow", group: "Medical grade", line: "A scalp course for thinning hair.", time: "1 hour", downtime: "None", zones: [], concerns: ["Hair loss"] },
    { id: "injectables", name: "Cosmetic injectables", group: "Cosmetic injectables", line: "Lines, volume and skin quality, assessed and treated by our registered nurses. Starts with a consult.", time: "Consult first", downtime: "Discussed at consult", zones: ["forehead", "eyes", "mouth"], concerns: ["Lines", "Volume", "Skin quality"], consult: true }
  ],
  zones: {
    forehead: "Forehead", brow: "Brow", eyes: "Eyes", nose: "Nose", cheeks: "Cheeks", mouth: "Mouth and lips", jaw: "Jaw and chin", neck: "Neck"
  }
};

// Small helpers every draft uses.
window.SLh = {
  esc: function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); },
  calm: function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; },
  openNow: function (clinic) {
    try {
      var now = new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Perth" }));
      var d = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
      var row = d === 0 ? clinic.hours[4] : d === 6 ? clinic.hours[3] : d === 5 ? clinic.hours[2] : d === 4 ? clinic.hours[1] : clinic.hours[0];
      var m = /(\d+)am to (\d+)pm/.exec(row[1]);
      if (!m) return false;
      return h >= +m[1] && h < +m[2] + 12;
    } catch (e) { return false; }
  },
  reveal: function (sel) {
    var els = document.querySelectorAll(sel || "[data-reveal]");
    if (!("IntersectionObserver" in window) || SLh.calm()) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (e) { io.observe(e); });
  },
  badge: function (n, name) {
    var b = document.createElement("a");
    b.href = SL.links.drafts; b.className = "sl-draft-badge";
    b.textContent = "Draft " + n + " of 5: " + name + "  ← all drafts";
    b.setAttribute("style", "position:fixed;left:14px;bottom:14px;z-index:9999;font:600 12px/1 system-ui,sans-serif;padding:9px 13px;border-radius:999px;background:rgba(20,16,14,.86);color:#f7f2ec;text-decoration:none;backdrop-filter:blur(6px);box-shadow:0 6px 24px rgba(0,0,0,.25)");
    document.body.appendChild(b);
  }
};
