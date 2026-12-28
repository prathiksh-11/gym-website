import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ArrowUpRight, PauseCircle, ScrollText } from 'lucide-react';

type Section = {
  id: string;
  title: string;
  highlight?: string;
  paragraphs?: string[];
  bullets?: string[];
  closing?: string;
};

const sections: Section[] = [
  {
    id: 'overview',
    title: 'Overview & Acceptance',
    paragraphs: [
      'These Membership Terms & Conditions govern all gym memberships, training plans, and facility access provided by Game On Fitness across our Bengaluru branches and mobile application.',
      'By enrolling in a membership, renewing a plan, or accessing any Game On Fitness club or app feature, you agree to be bound by these terms and our club policies.',
    ],
  },
  {
    id: 'membership-pause',
    title: '1-Month Membership Pause Policy',
    highlight: 'Up to 1 Month (30 Days) Pause Available',
    paragraphs: [
      'We understand that travel, recovery, work commitments, or personal schedules can occasionally interrupt your routine. Eligible members may temporarily pause (freeze) their active membership for up to 1 month (30 days).',
    ],
    bullets: [
      'Maximum Pause Duration: Members may pause their active membership for up to 1 month (30 consecutive days) within an eligible membership term.',
      'Advance Request Required: Pause requests must be submitted before the desired pause start date via the Game On Fitness app, at your home branch front desk, or through official support. Backdated pause requests cannot be applied.',
      'Validity Extension: Your remaining membership days are preserved while paused, and your membership end date is extended by the approved number of paused days.',
      'Access During Pause: While your membership is paused, gym check-ins, floor access, group classes, and plan-linked sessions remain suspended until the pause ends or you choose to resume early.',
      'Plan Eligibility: The 1-month pause benefit applies to eligible active multi-month plans (such as 3-month, 6-month, and 12-month memberships). Short-term 1-month or special promotional plans may not be eligible unless explicitly stated at purchase.',
      'Non-Transferable & Non-Cashable: Unused pause days cannot be exchanged for cash, discounts, or transferred to another person.',
      'Automatic Reactivation: Your membership automatically resumes on the scheduled end date of the 1-month pause, or earlier if you request early reactivation through your branch or support team.',
    ],
    closing:
      'For medical emergencies requiring extended consideration beyond 1 month, please contact your branch manager with supporting documentation for review.',
  },
  {
    id: 'plans-and-validity',
    title: 'Membership Plans & Validity',
    paragraphs: [
      'Game On Fitness offers membership durations including 1 Month, 3 Months, 6 Months, and 12 Months across Normal, Premium, and Luxury club tiers.',
    ],
    bullets: [
      'Membership validity begins on the activation date recorded at enrollment and runs continuously unless placed on an approved pause.',
      'Plan features, inclusions (such as group classes, steam/shower access, or assessments), and pricing vary by branch and club tier.',
      'Personal training packages are separate from general gym memberships and carry their own session validity.',
    ],
  },
  {
    id: 'payments-renewals',
    title: 'Payments, Renewals & Pricing',
    paragraphs: [
      'All membership fees must be paid in full at enrollment or according to an approved payment arrangement.',
    ],
    bullets: [
      'Applicable taxes (including GST) are charged as per plan terms.',
      'Renewals are billed at the prevailing plan rate at the time of renewal unless a specific renewal offer applies.',
      'Promotional or pre-launch offers are governed by their stated offer period and cannot be combined with other discounts.',
    ],
  },
  {
    id: 'cancellations-transfers',
    title: 'Cancellations, Refunds & Transfers',
    paragraphs: [
      'Memberships are personal to the enrolled member and are non-transferable and non-refundable once activated, except where required by applicable law.',
    ],
    bullets: [
      'Fees paid for activated memberships, personal training sessions, or promotional plans are not eligible for partial refunds.',
      'Deleting your Game On Fitness mobile app account does not automatically cancel an active branch membership or waive pending payments.',
    ],
    closing:
      'If you need assistance with a branch membership or account request, please contact our support team or your home branch front desk.',
  },
  {
    id: 'health-safety',
    title: 'Health, Safety & Medical Readiness',
    paragraphs: [
      'Physical training involves inherent physical exertion. By using Game On Fitness facilities, you confirm that you are medically fit to exercise.',
    ],
    bullets: [
      'You are encouraged to consult a qualified physician before beginning any new fitness or strength program, especially if you have pre-existing medical conditions or injuries.',
      'Inform our trainers or branch staff of any health conditions, surgeries, or physical limitations prior to training.',
      'Follow all trainer instructions and equipment safety guidelines at all times.',
    ],
  },
  {
    id: 'code-of-conduct',
    title: 'Gym Etiquette & Code of Conduct',
    paragraphs: [
      'To keep every Game On Fitness club safe, clean, and welcoming for everyone, members agree to follow our club etiquette:',
    ],
    bullets: [
      'Wear appropriate athletic attire and clean indoor gym footwear on the workout floor.',
      'Carry a personal workout towel, wipe down equipment after use, and re-rack weights and accessories.',
      'Use day lockers only during your workout session; Game On Fitness is not responsible for lost, stolen, or unattended personal belongings.',
      'Treat staff, trainers, and fellow members with respect. Unsafe, disruptive, or abusive conduct may result in membership suspension or termination without refund.',
    ],
  },
  {
    id: 'branch-access',
    title: 'Branch Access & Operating Hours',
    paragraphs: [
      'Standard operating hours across our Bengaluru branches are Monday–Saturday 5:00 AM – 11:00 PM and Sunday 6:00 AM – 10:00 PM.',
    ],
    bullets: [
      'Operating hours may be adjusted on public holidays or during scheduled maintenance with prior branch notice.',
      'Membership access applies to your enrolled home branch unless multi-branch access is explicitly included in your plan.',
    ],
  },
  {
    id: 'changes',
    title: 'Updates to These Terms',
    paragraphs: [
      'Game On Fitness may revise these Membership Terms & Conditions from time to time to reflect operational, safety, or policy updates.',
      'The latest version will always be published on this page. Continued use of our facilities or app after an update constitutes acceptance of the revised terms.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact & Pause Requests',
    paragraphs: [
      'To request a 1-month membership pause or ask any questions about these terms, reach out to Game On Fitness:',
    ],
    bullets: [
      'Email: gameonfitness88@gmail.com',
      'Phone / WhatsApp: +91 91489 74009',
      'Business Hours: Monday–Saturday 5:00 AM – 11:00 PM; Sunday 6:00 AM – 10:00 PM',
    ],
  },
];

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5 pt-1">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-[#6f7685] text-[15px] md:text-base leading-relaxed">
          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#ff5000] shrink-0" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function MembershipTerms() {
  const [visible, setVisible] = useState(false);
  const [activeId, setActiveId] = useState(sections[0].id);

  useEffect(() => {
    window.scrollTo(0, 0);
    const t = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(t);
  }, []);

  useEffect(() => {
    const nodes = sections
      .map((s) => document.getElementById(s.id))
      .filter((n): n is HTMLElement => Boolean(n));

    if (!nodes.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visibleEntries[0]?.target?.id) {
          setActiveId(visibleEntries[0].target.id);
        }
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveId(id);
  };

  return (
    <div className="min-h-screen relative overflow-hidden gym-surface">
      <div
        className="pointer-events-none absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full opacity-70"
        style={{
          background: 'radial-gradient(circle, rgba(255, 80, 0,0.16) 0%, transparent 68%)',
        }}
      />
      <div
        className="pointer-events-none absolute top-40 -right-28 w-[480px] h-[480px] rounded-full opacity-80"
        style={{
          background: 'radial-gradient(circle, rgba(228,236,246,0.95) 0%, transparent 70%)',
        }}
      />

      <header className="relative border-b border-[rgba(22,24,31,0.06)] bg-white/55 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <img
              src="/logo-256.webp"
              alt="Game On Fitness"
              className="w-9 h-9 rounded-xl transition-transform duration-300 group-hover:scale-105"
            />
            <span className="font-display text-lg font-semibold tracking-tight text-[#16181f]">
              Game On <span className="italic text-[#ff5000]">Fitness</span>
            </span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-[#6f7685] hover:text-[#16181f] transition-colors duration-300"
          >
            <ArrowLeft size={15} />
            Home
          </Link>
        </div>
      </header>

      <div
        className={`relative max-w-6xl mx-auto px-6 pt-12 md:pt-16 pb-8 transition-all duration-700 ${
          visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#fff0e8]/80 border border-[rgba(255, 80, 0,0.2)] mb-6">
          <ScrollText size={14} className="text-[#ff5000]" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e04800]">
            Membership Terms
          </span>
        </div>

        <h1 className="font-display text-4xl md:text-6xl font-bold tracking-tight text-[#16181f] leading-[1.05] max-w-3xl">
          Membership <span className="italic text-[#ff5000]">Terms &amp; Conditions</span>
        </h1>
        <p className="mt-5 text-[#6f7685] text-base md:text-lg leading-relaxed max-w-2xl">
          Clear guidelines for your Game On Fitness membership, including our 1-month membership
          pause policy, validity, payments, and club etiquette.
        </p>
        <p className="mt-3 text-sm text-[#9aa0ab]">Last updated: December 28, 2026</p>
      </div>

      <div className="relative max-w-6xl mx-auto px-6 pb-20 md:pb-28">
        <div className="grid lg:grid-cols-[240px_minmax(0,1fr)] gap-10 lg:gap-14">
          <aside className="hidden lg:block">
            <nav className="sticky top-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#9aa0ab] mb-4">
                On this page
              </p>
              <ul className="space-y-1 max-h-[70vh] overflow-y-auto pr-2">
                {sections.map((section, index) => {
                  const active = activeId === section.id;
                  return (
                    <li key={section.id}>
                      <button
                        type="button"
                        onClick={() => scrollToSection(section.id)}
                        className={`w-full text-left flex items-start gap-3 rounded-xl px-3 py-2 transition-all duration-300 ${
                          active
                            ? 'bg-white text-[#16181f] shadow-[0_10px_30px_rgba(22,24,31,0.06)]'
                            : 'text-[#6f7685] hover:text-[#16181f] hover:bg-white/60'
                        }`}
                      >
                        <span
                          className={`mt-0.5 text-[11px] font-semibold tabular-nums ${
                            active ? 'text-[#ff5000]' : 'text-[#c5c9d1]'
                          }`}
                        >
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[13px] leading-snug">{section.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          <article
            className={`transition-all duration-700 delay-150 ${
              visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
            }`}
          >
            <div className="lg:hidden mb-8 -mx-6 px-6 overflow-x-auto">
              <div className="flex gap-2 pb-2 min-w-max">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-medium border transition-all duration-300 ${
                      activeId === section.id
                        ? 'bg-[#16181f] text-white border-[#16181f]'
                        : 'bg-white/70 text-[#6f7685] border-[rgba(22,24,31,0.08)]'
                    }`}
                  >
                    {section.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-10">
              {sections.map((section, index) => (
                <section
                  key={section.id}
                  id={section.id}
                  className={`scroll-mt-10 rounded-[1.75rem] border p-7 md:p-9 shadow-[0_18px_50px_rgba(22,24,31,0.04)] backdrop-blur-sm ${
                    section.highlight
                      ? 'border-[rgba(255, 80, 0,0.22)] bg-white/95'
                      : 'border-[rgba(22,24,31,0.06)] bg-white/80'
                  }`}
                >
                  <div className="flex items-start gap-4 mb-5">
                    <span className="font-display text-2xl md:text-3xl font-bold text-[#ff5000]/35 leading-none tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="flex-1 pt-0.5">
                      {section.highlight && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fff0e8] border border-[rgba(255, 80, 0,0.2)] mb-3">
                          <PauseCircle size={13} className="text-[#ff5000]" />
                          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e04800]">
                            {section.highlight}
                          </span>
                        </div>
                      )}
                      <h2 className="font-display text-2xl md:text-[1.75rem] font-bold text-[#16181f] tracking-tight leading-tight">
                        {section.title}
                      </h2>
                    </div>
                  </div>

                  <div className="space-y-4 pl-0 md:pl-12">
                    {section.paragraphs?.map((p) => (
                      <p key={p} className="text-[#6f7685] text-[15px] md:text-base leading-relaxed">
                        {p}
                      </p>
                    ))}

                    {section.bullets && <BulletList items={section.bullets} />}

                    {section.closing && (
                      <p className="text-[#6f7685] text-[15px] md:text-base leading-relaxed pt-1">
                        {section.closing}
                      </p>
                    )}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-10 rounded-[1.75rem] bg-[#16181f] text-white p-7 md:p-9 relative overflow-hidden">
              <div
                className="absolute -top-16 right-0 w-64 h-64 pointer-events-none"
                style={{
                  background: 'radial-gradient(circle, rgba(255, 80, 0,0.35) 0%, transparent 70%)',
                }}
              />
              <p className="relative font-display italic text-[#ffb089] text-lg mb-3">
                Need to pause your membership?
              </p>
              <p className="relative text-white/70 text-[15px] md:text-base leading-relaxed max-w-2xl">
                Submit your 1-month pause request before your pause start date via your home
                branch, the Game On Fitness app, or WhatsApp support.
              </p>
              <div className="relative mt-6 flex flex-wrap gap-3">
                <a
                  href="https://wa.me/919148974009?text=Hi%2C%20I%20would%20like%20to%20request%20a%20membership%20pause%20at%20Game%20On%20Fitness."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#ff5000] to-[#e04800] text-sm font-semibold text-white hover:-translate-y-0.5 transition-all duration-300"
                >
                  WhatsApp support
                  <ArrowUpRight size={15} />
                </a>
                <a
                  href="mailto:gameonfitness88@gmail.com?subject=Membership%20Pause%20Request"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/25 text-sm font-semibold text-white hover:bg-white/10 transition-all duration-300"
                >
                  Email support
                </a>
              </div>
            </div>

            <p className="mt-8 text-sm text-[#9aa0ab]">
              Related:{' '}
              <Link to="/privacy" className="text-[#ff5000] font-medium hover:underline">
                Privacy Policy
              </Link>
              {' · '}
              <Link to="/account-deletion" className="text-[#ff5000] font-medium hover:underline">
                Account Deletion Policy
              </Link>
            </p>
          </article>
        </div>
      </div>

      <footer className="relative border-t border-[rgba(22,24,31,0.08)] bg-white/70">
        <div className="max-w-6xl mx-auto px-6 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p className="text-xs text-[#9aa0ab]">
            © {new Date().getFullYear()} Game On Fitness. All rights reserved.
          </p>
          <p className="text-xs text-[#c5c9d1] font-display italic">
            Stronger than yesterday.
          </p>
        </div>
      </footer>
    </div>
  );
}

