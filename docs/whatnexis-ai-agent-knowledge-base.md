# Game On Fitness — WhatNexis AI Agent Setup & Knowledge Document

Use this guide to configure the **WhatNexis AI Agent** for **Game On Fitness (Tenant #15)** across Steps 1–3, plus a complete **Knowledge Document** you can paste directly into the **Knowledge Documents** section.

---

## Step 1: Business & Channels

- **1. What kind of business is this?**
  - Select: **Service Business** *(clinics, salons, agencies, gyms, and appointment/membership-based work — not Product Business)*
- **2. Active AI Capabilities**
  - Enable: **Business FAQs**, **Lead collection**, **Customer support**, **Human handover**
  - Disable: **Product FAQs** *(unless you sell merchandise/supplements via a catalog)*
- **3. Knowledge Base & Grounding Sources**
  - Enable:
    - **Custom Services & Treatments** *(for membership plans, personal training, and group classes)*
    - **Business Information & Store Policies**
    - **Custom FAQs**
    - **Knowledge Documents** *(paste Part 2 below here)*
    - **Website URLs** *(add `https://gameonfitness.in` and `https://gameonfitness.in/membership-terms`)*
  - Disable: **Product Catalog** *(unless using a product catalog)*
- **AI Communication Channels**: **WhatsApp** (`+91 91489 74009 · Game On Fitness`)
- **AI Response Trigger Mode**: **Normal Conversation**

---

## Step 2: Business Information (Business Profile)

### Business Details
- **Business Name:** `Game On Fitness`
- **Business Phone:** `+91 91489 74009`
- **Business Website:** `https://gameonfitness.in`
- **Business Address:** `No.97, 1st & 2nd floor, Saibaba Temple Road, 2nd Main, Royal Residency Layout, BTM 4th Stage, 80 Feet Rd, near Arekere, Bengaluru, Karnataka 560076 (10+ clubs across Bengaluru)`
- **Business Description:**
  > Game On Fitness is a leading fitness chain with 10+ clubs across Bengaluru (Normal, Premium, and Luxury tiers) and 10+ years of experience. We offer strength & cardio training, functional training, group classes (Zumba, Yoga, HIIT, CrossFit, Pilates, Tabata), personal training, BMI assessments, and steam & shower facilities.

### Business Hours
- **Monday – Saturday:** `05:00 AM` – `11:00 PM` (Open)
- **Sunday:** `06:00 AM` – `10:00 PM` (Open) *(Note: Toggle Sunday ON — it is currently set to Closed in your screenshot)*

### Store Policies & Logistics
- **Return, Refund & Cancellation Policy:**
  > Memberships and personal training packages are personal, non-transferable, and non-refundable once activated (except where required by applicable law). Eligible multi-month plans (3, 6, and 12 months) include a 1-Month (30-day) Membership Pause Policy upon advance request before the pause start date.
- **Shipping, Delivery & Coverage:**
  > Physical gym access across 10 branches in Bengaluru (Arekere, Vijaya Bank Layout, BTM 1st Stage, BTM 2nd Stage, Wilson Garden, Vijayanagar, Akshayanagar, Sarjapur Road, Kasavanahalli, and Bellandur). Memberships apply to the enrolled home branch unless multi-branch access is included. Mobile app available on iOS and Android.
- **Payment Options Accepted:**
  > UPI (GPay, PhonePe, Paytm), Credit/Debit Cards, NetBanking, Cash at branch front desk, and online payment via the Game On Fitness app.

### Discounts, Offers & Bargaining Playbook
- **Allow Discounts:** `ON` (only if you want AI to mention active offers)
- **Discount & Bargaining Guidance:**
  > Do not invent custom discounts or bargain below published branch prices. If a customer asks for discounts or offers, inform them about ongoing seasonal or pre-launch offers at their preferred branch and offer to book a free gym tour or connect them with our branch team for current promotional pricing.
- **Active Promo Codes / Coupons:** *(Remove the default `WELCOME10` retail coupon if not active, or replace with your actual gym promo code.)*

### Custom FAQs & Store Q&A *(Replace the default COD / order tracking FAQs)*

1. **Q:** What are all your branch names and locations?
   **A:** Game On Fitness has 10 branches across Bengaluru:
   1. Game On Fitness - Arekere (Normal)
   2. Game On Fitness Premium Club - Vijaya Bank Layout (Premium)
   3. Game On Fitness Premium Club - BTM 1st Stage (Premium)
   4. Game On Fitness Premium Club - BTM 2nd Stage (Premium)
   5. Game On Fitness - Wilson Garden (Normal)
   6. Game On Fitness Premium Club - Vijayanagar (Premium)
   7. Game On Fitness Luxury Club - Akshayanagar (Luxury)
   8. Game On Fitness Premium Club - Sarjapur Road / Bellandur Gate (Premium)
   9. Game On Fitness Luxury Club - Kasavanahalli (Luxury)
   10. Game On Fitness Luxury Club - Bellandur (Luxury)
   Share which area is closest to you for the full address, timings, and membership pricing!
2. **Q:** What are your gym timings?
   **A:** All Game On Fitness branches are open Monday to Saturday from 5:00 AM to 11:00 PM, and on Sunday from 6:00 AM to 10:00 PM.
2. **Q:** What membership plans do you offer and what are the prices?
   **A:** We offer 1-Month, 3-Month, 6-Month, and 12-Month plans across Normal, Premium, and Luxury clubs in Bengaluru. Depending on the branch, 1-Month starts from ₹3,000, 3-Month from ₹5,500, 6-Month from ₹7,000, and 12-Month from ₹9,000 (Luxury clubs like Bellandur/Kasavanahalli have higher tier pricing). Share your preferred area and I can give you exact pricing!
3. **Q:** Can I pause or freeze my membership if I travel?
   **A:** Yes! Eligible multi-month plans (3, 6, and 12 months) can be paused for up to 1 month (30 consecutive days). Please submit your pause request in advance via the Game On Fitness app, at your branch front desk, or through support before the pause start date.
4. **Q:** Do you offer a free trial or gym tour?
   **A:** We don't offer a free workout trial, but you are welcome to visit any of our 10 Bengaluru branches for a complimentary gym tour to see our equipment and meet our trainers! Please select your preferred branch: 1. Arekere, 2. Vijaya Bank Layout, 3. BTM 1st Stage, 4. BTM 2nd Stage, 5. Wilson Garden, 6. Vijayanagar, 7. Akshayanagar, 8. Sarjapur Road, 9. Kasavanahalli, 10. Bellandur — along with your name and phone number.
5. **Q:** Are group classes and steam/shower included?
   **A:** Yes, facilities include weight training, cardio, functional training, group classes (Zumba, Yoga, Power Yoga, HIIT, Dance Fitness, Tabata, CrossFit, etc.), lockers, changing rooms, BMI reports, and steam & shower facilities (inclusions may vary slightly by branch/tier).

### Special Instructions & Business Rules
> - Always ask the customer which Bengaluru area/branch they are looking for (Arekere, Vijaya Bank Layout, BTM 1st/2nd Stage, Wilson Garden, Vijayanagar, Akshayanagar, Sarjapur Road, Kasavanahalli, or Bellandur) before quoting exact prices.
> - Collect the lead's Name, Phone Number, Preferred Branch, and Fitness Goal (Weight Loss, Muscle Gain, Body Toning, General Fitness, or Strength Training) so our team can follow up.
> - Never give medical diagnoses; advise consulting a physician for pre-existing injuries or medical conditions.
> - Hand over to a human agent if the customer asks for corporate tie-ups, medical pause extensions, billing disputes, or personal training custom packages.

---

## Step 3: AI Behavior (AI Persona & Style)

- **AI Assistant Name:** `Maya` (or your preferred name)
- **Language:** `AUTO_DETECT`
- **Tone:** `Friendly` (Warm, helpful, conversational)
- **Response Style:** `Short` (Crisp WhatsApp replies, best for quick reading)
- **Human Handoff:** `ON`
- **Active AI Channels:** `WhatsApp`
- **AI Trigger Mode:** `Normal Conversation`

---

## Part 2: Knowledge Document (Copy & Paste into "Knowledge Documents")

```text
GAME ON FITNESS — OFFICIAL KNOWLEDGE BASE

ABOUT GAME ON FITNESS
Game On Fitness is a premier fitness chain in Bengaluru with over 10 years of experience, 10+ clubs across the city, and 15,000+ active members. We focus on people-first coaching, strength and conditioning, functional training, group fitness, and supportive community-driven progress.

Official Website: https://gameonfitness.in
WhatsApp & Support Phone: +91 91489 74009
Support Email: gameonfitness88@gmail.com
Mobile App:
- iOS App Store: https://apps.apple.com/app/id6773751865
- Android Google Play: https://play.google.com/store/apps/details?id=com.gameonfitness.app

OPERATING HOURS (ALL BRANCHES)
- Monday to Saturday: 5:00 AM – 11:00 PM
- Sunday: 6:00 AM – 10:00 PM

BENGALURU BRANCHES, TIERS & MEMBERSHIP PRICING

1. Game On Fitness - Arekere (Normal Tier)
   Address: No.97, 1st & 2nd floor, Saibaba Temple Road, 2nd Main, Royal Residency Layout, BTM 4th Stage, 80 Feet Rd, near Arekere, Bengaluru, Karnataka 560076
   Phone: +91 8861737392
   Pricing: 1 Month: ₹3,000 | 3 Months: ₹6,000 | 6 Months: ₹7,500 | 12 Months: ₹9,500

2. Game On Fitness Premium Club - Vijaya Bank Layout (Premium Tier)
   Address: 3rd floor, 8883 886, Bannerghatta Rd, Vijaya Bank Layout, Bilekahalli, Bengaluru, Karnataka 560076
   Phone: +91 9035279516
   Pricing: 1 Month: ₹3,000 | 3 Months: ₹5,500 | 6 Months: ₹7,000 | 12 Months: ₹9,000

3. Game On Fitness Premium Club - BTM 1st Stage (Premium Tier)
   Address: Ground Floor, near Gangotri Bar And Restaurant, 8th Cross Rd, Old Madiwala, Maruti Nagar, BTM 1st Stage, Bengaluru, Karnataka 560068
   Phone: +91 9036054799
   Pricing: 1 Month: ₹3,000 | 3 Months: ₹5,500 | 6 Months: ₹7,000 | 12 Months: ₹9,500

4. Game On Fitness Premium Club - BTM 2nd Stage (Premium Tier)
   Address: 689-670, 2nd floor, 7th Main, 7th Cross Rd, BTM Layout 2nd Stage, Bengaluru, Karnataka 560076
   Phone: +91 8951028839
   Pricing: 1 Month: ₹3,500 | 3 Months: ₹6,000 | 6 Months: ₹7,500 | 12 Months: ₹10,000

5. Game On Fitness - Wilson Garden (Normal Tier)
   Address: No.376, 21, 6th Cross Rd, opp. Traffic Police Station, Vinayaka Nagar, NGO Colony, Wilson Garden, Bengaluru, Karnataka 560027
   Phone: +91 9663995409
   Pricing: 1 Month: ₹3,000 | 3 Months: ₹6,000 | 6 Months: ₹7,500 | 12 Months: ₹9,000

6. Game On Fitness Premium Club - Vijayanagar (Premium Tier)
   Address: 119, 1st Floor, 6th Main, 8th Cross Rd, next to BGS Stadium, MC Layout, Vijayanagar, Bengaluru, Karnataka 560040
   Phone: +91 9008589955
   Pricing: 1 Month: ₹3,500 | 3 Months: ₹6,000 | 6 Months: ₹8,500 | 12 Months: ₹10,000

7. Game On Fitness Luxury Club - Akshayanagar (Luxury Tier)
   Address: 2nd Floor, above Reliance Smart, Bhagyalakshmi Avenue, DLF Newtown, Akshayanagar, Bengaluru, Karnataka 560114
   Phone: +91 8431198114
   Pricing: 1 Month: ₹4,000 | 3 Months: ₹7,000 | 6 Months: ₹8,000 | 12 Months: ₹11,000

8. Game On Fitness Premium Club - Sarjapur Road (Bellandur Gate) (Premium Tier)
   Address: No 648 E, 3rd floor, next to More Mega Store, Marathahalli - Sarjapur Main Rd, Bellandur Gate, Bengaluru, Karnataka 560035
   Phone: +91 8618086458
   Pricing: 1 Month: ₹3,500 | 3 Months: ₹7,000 | 6 Months: ₹8,500 | 12 Months: ₹10,500

9. Game On Fitness Luxury Club - Kasavanahalli (Luxury Tier)
   Address: 3rd Floor, Hosa Rd, next to Vishal Mega Mart, Kasavanahalli, Bengaluru, Karnataka 560035
   Phone: +91 7259348811
   Pricing: 1 Month: ₹4,000 | 3 Months: ₹8,500 | 6 Months: ₹11,000 | 12 Months: ₹16,000

10. Game On Fitness Luxury Club - Bellandur (Luxury Tier)
    Address: 2nd & 3rd Floor, 71/1, Opp. EcoWorld South Gate, Bhoganahalli, Bellandur, Bengaluru, Karnataka 560103
    Phone: +91 96063 69911
    Pricing: 12 Months: ₹18,999 (Contact branch for shorter duration plans)

PROGRAMS & GROUP CLASSES
- Fitness Gym Programs: Weight Loss Program, Weight Gain Program, Body Toning, Cardio, Weight & Strength Training, Viper Training, Kettlebell, Battle Rope, Functional Training.
- Group Classes (varies by branch): Zumba, Yoga, Power Yoga, Pilates, HIIT, Dance Fitness / Dance Fit, Latin Bolly, Bolly-Beats, Tae Bo, Tabata, Bootcamp, CrossFit, Circuit Training, ABT.
- Coaching: General Training (included on floor) and Personal Training (separate packages with dedicated certified trainers).

FACILITIES & AMENITIES
- Weight Training & Cardio Zones
- Functional Training Area
- Group Class Studio
- Gym Orientation & BMI Report
- Day Locker Facility
- Changing Rooms & Rest Rooms
- Steam and Shower Facilities

MEMBERSHIP TERMS & POLICIES
1. 1-Month Membership Pause Policy:
   - Eligible active multi-month plans (3, 6, and 12 months) can be paused for up to 1 month (30 consecutive days).
   - Advance request is required before the pause start date via the Game On Fitness app, home branch front desk, or official support. Backdated pauses are not allowed.
   - Your membership end date is extended by the approved paused days.
   - During the pause, check-ins, floor access, and group classes are suspended until reactivation.
   - 1-month or special promotional plans are not eligible unless explicitly stated.
   - Unused pause days are non-transferable and non-cashable.
   - Medical emergencies requiring >30 days pause are reviewed by the branch manager with supporting documentation.
2. Cancellations, Refunds & Transfers:
   - Memberships and personal training packages are personal, non-transferable, and non-refundable once activated (except where required by law).
   - Deleting the mobile app account does not cancel an active branch membership.
3. Branch Access:
   - Access applies to your enrolled home branch unless multi-branch access is explicitly included in your plan.
4. Gym Etiquette & Safety:
   - Wear proper athletic attire and clean indoor gym shoes.
   - Carry a personal towel, wipe down equipment after use, and re-rack weights.
   - Use day lockers only during your workout; the gym is not responsible for lost or unattended items.
```

