import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import BellandurComingSoon from './components/BellandurComingSoon';
import AmenityMarquee from './components/AmenityMarquee';
import HomeAboutUs from './components/HomeAboutUs';
import JourneyWords from './components/JourneyWords';
import Pathways from './components/Pathways';
import HomeTestimonials from './components/HomeTestimonials';
import TrustSafety from './components/TrustSafety';
import GoogleReviews from './components/GoogleReviews';
import Branches from './components/Branches';
import NewBeginning from './components/NewBeginning';
import Momentum from './components/Momentum';
import JoinCTA from './components/JoinCTA';
import Footer from './components/Footer';
import BackToTop from './components/BackToTop';
import Maintenance from './components/Maintenance';
import PromotionalOffers from './components/PromotionalOffers';

import WhatsAppIcon from './components/WhatsAppIcon';

const WHATSAPP_FREE_TRIAL_URL =
  'https://wa.me/919148974009?text=' +
  encodeURIComponent("Hi, I'd like to book a free trial at Game On Fitness.");

function App() {
  const isMaintenanceMode = false;
  const navigate = useNavigate();

  // Old links used `/#branch/<id>`; the hash never reaches the server, so
  // redirect on the client to the real branch URL.
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#branch/')) {
        navigate(`/gyms/${hash.replace('#branch/', '')}`, { replace: true });
      } else if (hash === '#admin') {
        navigate('/dashboard', { replace: true });
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [navigate]);

  if (isMaintenanceMode) {
    return <Maintenance />;
  }

  return (
    <div className="min-h-screen bg-[#f7f8fb]">
      <Navbar />
      <Hero />
      <BellandurComingSoon />
      <AmenityMarquee />
      <HomeAboutUs />
      <JourneyWords />
      <Pathways />
      <HomeTestimonials />
      <TrustSafety />
      <GoogleReviews />
      <PromotionalOffers />
      <Branches />
      <NewBeginning />
      <Momentum />
      <JoinCTA />
      <Footer />
      <BackToTop />

      <a
        href={WHATSAPP_FREE_TRIAL_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-fab group/wa fixed bottom-6 right-6 z-[9999] w-14 h-14 rounded-full bg-[#25D366] flex items-center justify-center text-white"
        aria-label="Book free trial on WhatsApp"
      >
        <span className="whatsapp-ping absolute inset-0 rounded-full bg-[#25D366]" />
        <WhatsAppIcon size={28} className="relative z-10" />
        <span className="absolute right-full mr-3 px-3 py-1.5 rounded-full bg-[#16181f] text-white text-xs font-semibold whitespace-nowrap opacity-0 translate-x-2 group-hover/wa:opacity-100 group-hover/wa:translate-x-0 transition-all duration-300 pointer-events-none">
          Book Free Trial
        </span>
      </a>
    </div>
  );
}

export default App;
