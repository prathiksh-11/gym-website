import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { MapPin, Phone, Clock, ChevronLeft, Map, IndianRupee, MessageCircle, Dumbbell } from 'lucide-react';
import { IMAGES } from './image_constant';
import { branchData, type BranchSlug } from '../data/branches';

const WHATSAPP_NUMBER = '919148974009';

function getWhatsAppLink(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

interface BranchDetailProps {
  branchId: BranchSlug;
}

export default function BranchDetail({ branchId }: BranchDetailProps) {
  const branch = branchData[branchId];
  const [isVisible, setIsVisible] = useState(true);
  const [currentGallery, setCurrentGallery] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setIsVisible(true);
    setCurrentGallery(0);
  }, [branchId]);

  useEffect(() => {
    if (!branch?.gallery?.length) return;
    const interval = setInterval(() => {
      setCurrentGallery((prev) => (prev + 1) % branch.gallery.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [branchId, branch?.gallery?.length]);

  if (!branch) {
    return (
      <div className="min-h-screen gym-surface flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#16181f] mb-4">Branch Not Found</h2>
          <Link to="/gyms" className="inline-block bg-[#16181f] text-white font-bold px-6 py-3 rounded-full">
            See all gyms
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gym-surface text-[#3a3f4b] font-sans selection:bg-[#ff5000]/25 selection:text-[#16181f]">

      {/* Hero Header Section */}
      <div className={`relative h-[75vh] min-h-[520px] w-full overflow-hidden transition-all duration-1000 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
        <div className={`absolute inset-0 transition-transform duration-[25s] ease-linear ${isVisible ? 'scale-100' : 'scale-110'}`}>
          <img
            src={branch.gallery[0] || IMAGES.Arekere.img1}
            alt={branch.name}
            className="w-full h-full object-cover filter brightness-[0.9]"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#f7f8fb] via-[#16181f]/35 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#16181f]/30 via-transparent to-transparent" />

        {/* Floating Navigation Back Button */}
        <Link
          to="/gyms"
          aria-label="Back to all Game On Fitness gyms"
          className={`absolute top-8 left-8 md:left-12 p-4 rounded-full bg-white/90 border border-white/40 text-[#16181f] hover:bg-white hover:border-[#ff5000] transition-all group z-20 shadow-xl hover:shadow-2xl hover:scale-110 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-8'}`}
        >
          <ChevronLeft size={22} className="group-hover:-translate-x-1 transition-transform" />
        </Link>

        {/* Hero Content Overlay */}
        <div className="absolute bottom-0 left-0 right-0 px-6 md:px-12 lg:px-16 pb-16">
          <div className="max-w-7xl mx-auto">
            <span className={`inline-block px-4 py-1.5 bg-[#ff5000] text-white text-[10px] font-bold uppercase tracking-widest rounded-full mb-5 shadow-lg shadow-[#ff5000]/25 transition-all duration-700 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              {branch.comfort} Club
            </span>
            <h1 className={`text-4xl md:text-6xl lg:text-7xl font-black text-white tracking-tight leading-tight uppercase max-w-4xl drop-shadow-lg transition-all duration-700 delay-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              {branch.name}
            </h1>

            <div className={`flex flex-wrap items-center gap-8 mt-8 pt-8 border-t border-white/25 transition-all duration-700 delay-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              <div className="flex items-center gap-3 text-white/80 hover:text-white transition-colors group">
                <div className="p-2 bg-white/90 rounded-lg border border-white/40">
                  <MapPin size={18} className="text-[#ff5000] shrink-0 group-hover:scale-110 transition-transform" />
                </div>
                <span className="text-sm font-semibold max-w-md drop-shadow">{branch.address}</span>
              </div>
              <div className="flex items-center gap-3 text-white/80 hover:text-white transition-colors group">
                <div className="p-2 bg-white/90 rounded-lg border border-white/40">
                  <Phone size={18} className="text-[#ff5000] shrink-0 group-hover:rotate-12 transition-transform" />
                </div>
                <a href={`tel:${branch.phone}`} className="text-sm font-semibold text-white/90 hover:text-white transition-colors">
                  {branch.phone}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Call to Action Bar */}
      <div className={`max-w-7xl mx-auto px-4 md:px-12 lg:px-16 -mt-10 relative z-20 mb-12 transition-all duration-700 delay-900 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="bg-white  border border-[rgba(18,20,26,0.08)] rounded-3xl p-6 md:p-8 shadow-2xl grid md:grid-cols-3 gap-4">
          <button className="w-full bg-[#16181f] hover:bg-[#1c1f28] text-white font-bold py-5 px-8 rounded-2xl text-xs uppercase tracking-wider transition-all shadow-xl shadow-[#ff5000]/20 hover:shadow-[#ff5000]/40 transform hover:-translate-y-1 active:translate-y-0">
            Start Your Fitness Journey
          </button>
          <a
            href={`tel:${branch.phone}`}
            className="w-full bg-white hover:bg-white border-2 border-[rgba(18,20,26,0.08)] hover:border-[#ff5000]/50 text-[#16181f] font-bold py-5 px-8 rounded-2xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-3 transform hover:-translate-y-1 active:translate-y-0"
          >
            <Phone size={16} className="text-[#ff5000]" />
            Call Front Desk
          </a>
          <a
            href={getWhatsAppLink(
              `Hi, I'd like to reach out about ${branch.name}. Please share more details.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold py-5 px-8 rounded-2xl text-xs uppercase tracking-wider transition-all shadow-xl shadow-[#25D366]/20 hover:shadow-[#25D366]/40 flex items-center justify-center gap-3 transform hover:-translate-y-1 active:translate-y-0"
          >
            <MessageCircle size={16} />
            Reach Out on WhatsApp
          </a>
        </div>
      </div>

      {/* Main Content Wrapper */}
      <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16 pb-24">

        {/* Gallery - shown early so banner is visible */}
        {branch.gallery.length > 0 && (
          <div className="mb-16 group">
            <div className="flex items-center justify-center gap-4 mb-10">
              <div className="w-1.5 h-8 bg-gradient-to-b from-[#ff5000] to-[#e04800] rounded-full group-hover:h-12 transition-all duration-500 shadow-lg shadow-[#ff5000]/20" />
              <h2 className="text-2xl md:text-3xl font-black tracking-wider text-[#16181f] uppercase group-hover:text-[#ff5000] transition-colors duration-300">Gallery</h2>
            </div>
            <div className="relative w-full aspect-[21/9] max-h-[450px] rounded-3xl overflow-hidden border border-[rgba(18,20,26,0.08)] bg-white group/gallery hover:border-[#ff5000]/30 transition-all duration-500 hover:shadow-2xl hover:shadow-[#ff5000]/20">
              {branch.gallery.map((imgUrl, index) => (
                <div
                  key={index}
                  className={`absolute inset-0 transition-all duration-1000 ${index === currentGallery ? 'opacity-100 scale-100' : 'opacity-0 scale-110'
                    }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${branch.name} gym interior`}
                    className="w-full h-full object-cover group-hover/gallery:scale-105 transition-transform duration-[2s] ease-out"
                  />
                </div>
              ))}
              <div className="absolute inset-0 bg-gradient-to-t from-[#16181f]/65 via-[#16181f]/20 to-transparent" />

              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-3">
                {branch.gallery.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentGallery(index)}
                    className={`h-2 rounded-full transition-all duration-500 ${index === currentGallery ? 'bg-[#ff5000] w-12 shadow-lg shadow-[#ff5000]/50' : 'bg-[#d4d7de] hover:bg-[#ff5000] hover:w-6'
                      }`}
                  />
                ))}
              </div>

              <div className="absolute top-6 right-6 bg-[#16181f]/70 px-5 py-2.5 rounded-full text-sm font-bold text-white border border-[rgba(18,20,26,0.08)] group-hover/gallery:border-[#ff5000]/30 transition-all duration-300">
                {currentGallery + 1} / {branch.gallery.length}
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Typography Tagline */}
        <div className="text-center max-w-3xl mx-auto mb-16 group">
          <span className="text-5xl block text-[#ff5000]/30 font-serif mb-3 group-hover:text-[#ff5000]/50 transition-colors duration-500">"</span>
          <p className="text-xl md:text-3xl font-semibold text-[#3a3f4b] tracking-wide italic leading-relaxed group-hover:text-[#16181f] transition-colors duration-500">
            {branch.tagline}
          </p>
          <div className="w-16 h-[3px] bg-gradient-to-r from-transparent via-[#ff5000] to-transparent mx-auto mt-8 group-hover:w-32 transition-all duration-700 rounded-full" />
        </div>

        {/* Modern Grid Layout */}
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">

          {/* Left Column (7 Columns) */}
          <div className="lg:col-span-7 space-y-10">

            {/* Training Programs Section */}
            <div className="transform transition-all duration-500 hover:scale-[1.01]">
              <div className="flex items-center gap-4 mb-8 group">
                <div className="w-1.5 h-8 bg-gradient-to-b from-[#ff5000] to-[#e04800] rounded-full group-hover:h-10 transition-all duration-300 shadow-lg shadow-[#ff5000]/20" />
                <h2 className="text-xl md:text-2xl font-black tracking-wider text-[#16181f] uppercase group-hover:text-[#ff5000] transition-colors duration-300">Our Training</h2>
              </div>

              <div className="space-y-5">
                {branch.programs.map((program, idx) => (
                  <div key={idx} className="bg-white border border-[rgba(18,20,26,0.08)] rounded-2xl p-6 hover:border-[#ff5000]/30 transition-all duration-300 hover:shadow-xl hover:shadow-[#ff5000]/10 hover:-translate-y-1">
                    <h3 className="text-xs font-bold tracking-widest text-[#ff5000] uppercase mb-4 flex items-center gap-2">
                      <Dumbbell size={14} />
                      {program.category}
                    </h3>
                    <div className="flex flex-wrap gap-2.5">
                      {program.items.map((item, i) => (
                        <span key={i} className="px-4 py-2 bg-[#f7f8fb] border border-[rgba(18,20,26,0.08)] rounded-xl text-xs text-[#6f7685] font-semibold hover:bg-[#ff5000]/10 hover:border-[#ff5000]/30 hover:text-[#ff5000] hover:scale-110 hover:-translate-y-0.5 transition-all duration-200 cursor-default">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Club Facilities Section - Moved here for layout balance */}
            <div className="transform transition-all duration-500 hover:scale-[1.01]">
              <div className="flex items-center gap-4 mb-8 group">
                <div className="w-1.5 h-8 bg-gradient-to-b from-[#ff5000] to-[#e04800] rounded-full group-hover:h-10 transition-all duration-300 shadow-lg shadow-[#ff5000]/20" />
                <h2 className="text-xl md:text-2xl font-black tracking-wider text-[#16181f] uppercase group-hover:text-[#ff5000] transition-colors duration-300">Club Facilities</h2>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {branch.facilities.map((facility, i) => {
                  const IconComponent = facility.icon;
                  return (
                    <div key={i} className="flex flex-col items-start gap-3 p-5 rounded-2xl bg-white border border-[rgba(18,20,26,0.08)] hover:bg-[#ff5000]/10 hover:border-[#ff5000]/30 transition-all duration-300 group">
                      <div className="p-3 rounded-xl bg-[#ff5000]/10 text-[#ff5000] group-hover:bg-[#ff5000]/15 group-hover:scale-110 transition-all">
                        <IconComponent size={20} />
                      </div>
                      <span className="text-xs font-bold text-[#6f7685] tracking-wider uppercase group-hover:text-[#16181f] transition-colors">{facility.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Right Sticky Panel (5 Columns) */}
          <div className="lg:col-span-5 space-y-8 lg:sticky lg:top-8">

            {/* Operating Hours Widget */}
            <div className="bg-white  border border-[rgba(18,20,26,0.08)] p-8 rounded-3xl hover:border-[#ff5000]/30 transition-all duration-300 hover:shadow-xl hover:shadow-[#ff5000]/10">
              <div className="flex items-center gap-3 text-[#16181f] mb-6 pb-4 border-b border-[rgba(18,20,26,0.08)]">
                <div className="p-2 bg-[#16181f]/10 rounded-lg">
                  <Clock size={18} className="text-[#ff5000]" />
                </div>
                <h3 className="text-sm font-bold tracking-wider uppercase">Operating Hours</h3>
              </div>
              <div className="space-y-4">
                {branch.hours.map((h, i) => {
                  const isSunday = h.day === "Sunday";
                  return (
                    <div key={i} className="flex justify-between items-center text-sm group">
                      <span className={`font-semibold ${isSunday ? 'text-[#9aa0ab]' : 'text-[#6f7685] group-hover:text-[#16181f]'} transition-colors`}>{h.day}</span>
                      <span className={`font-mono tracking-tight ${isSunday ? 'text-[#ff5000] font-semibold' : 'text-[#6f7685] group-hover:text-[#ff5000]'} transition-colors`}>{h.time}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Subscription Plans Widget */}
            {branch.pricing && (
              <div className="bg-white  border border-[rgba(18,20,26,0.08)] p-5 rounded-3xl hover:border-[#ff5000]/30 transition-all duration-300 hover:shadow-xl hover:shadow-[#ff5000]/10">
                <div className="flex items-center gap-3 mb-4 text-[#16181f]">
                  <div className="p-2 bg-[#16181f]/10 rounded-lg">
                    <IndianRupee size={18} className="text-[#ff5000]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold tracking-widest uppercase">Membership Plans</h3>
                    <p className="text-xs text-[#6f7685]">Choose the best duration for you.</p>
                  </div>
                </div>
                <div className="space-y-3">
                  {branch.pricing.map((plan, i) => {
                    const isBest = plan.duration === '12 Months';
                    const showBestBadge = isBest && (branch.pricing?.length ?? 0) > 1;
                    return (
                      <div
                        key={i}
                        className={`rounded-[28px] border p-4 transition-all duration-300 ${isBest
                          ? 'bg-[#ff5000]/10 border-[#ff5000]/30 shadow-lg shadow-[#ff5000]/10'
                          : 'bg-[#f7f8fb] border-[rgba(18,20,26,0.08)] hover:bg-white hover:border-[#ff5000]/20'
                          }`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <p className={`text-sm font-semibold uppercase tracking-[0.3em] ${isBest ? 'text-[#ff5000]' : 'text-[#6f7685]'}`}>
                              {plan.duration}
                            </p>
                            <p className="mt-1 text-[11px] text-[#6f7685]">Perfect for steady progress</p>
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-black text-[#16181f]">{plan.price}</p>
                            {showBestBadge && (
                              <span className="inline-flex items-center justify-center mt-2 rounded-full bg-[#ff5000]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#ff5000] border border-[#ff5000]/30">
                                Best Value
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>

        </div>

        {/* Our Team - Trainer Cards */}
        {branch.team.length > 0 && (
          <div className="mt-20">
            {/* Section Title */}
            <div className="flex items-center justify-center gap-3 mb-12">
              <div className="w-1.5 h-10 bg-[#ff5000] rounded-full" />
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-wider text-[#16181f]">
                Meet Our Trainers
              </h2>
            </div>

            {/* Trainer Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
              {branch.team.map((member, index) => (
                <div
                  key={index}
                  className="bg-white border border-[rgba(18,20,26,0.08)] rounded-3xl overflow-hidden hover:border-[#ff5000]/40 transition-all duration-300 hover:-translate-y-2"
                >
                  {/* Trainer Image */}
                  <div className="relative aspect-[3/4] overflow-hidden bg-[#f7f8fb]">
                    <img
                      src={member.image}
                      alt={member.name}
                      className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-105"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black via-[#16181f]/20 to-transparent pointer-events-none" />
                  </div>

                  {/* Trainer Details */}
                  <div className="p-6 text-center">
                    <h3 className="text-xl font-bold text-white">
                      {member.name}
                    </h3>

                    <p className="mt-2 text-[#ff5000] uppercase tracking-widest text-sm">
                      {member.role}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}


        {/* Location Map Section - Full Screen Big */}
        <div className="mt-20 pt-16 border-t border-white/5 group">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <div className="flex items-center justify-center gap-4 mb-6">
                <div className="w-1.5 h-8 bg-gradient-to-b from-[#ff5000] to-[#e04800] rounded-full group-hover:h-12 transition-all duration-500 shadow-lg shadow-[#ff5000]/20" />
                <h2 className="text-2xl md:text-3xl font-black tracking-wider text-[#16181f] uppercase group-hover:text-[#ff5000] transition-colors duration-300">Visit Us</h2>
              </div>
              <p className="text-base text-[#6f7685] max-w-2xl mx-auto group-hover:text-[#6f7685] transition-colors duration-300">
                {branch.address}
              </p>
            </div>

            <div className="relative w-full aspect-video max-h-[600px] rounded-3xl overflow-hidden border border-[rgba(18,20,26,0.08)] bg-white hover:border-[#ff5000]/40 transition-all duration-700 hover:shadow-2xl hover:shadow-[#ff5000]/20 group/map">
              <iframe
                src={branch.mapUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full filter grayscale group-hover/map:grayscale-0 transition-all duration-[2s] ease-out"
                title="Branch Location Map"
              ></iframe>
              <div className="absolute inset-0 pointer-events-none border-2 border-transparent group-hover/map:border-[#ff5000]/30 rounded-3xl transition-all duration-700" />
            </div>

            <div className="mt-10 max-w-2xl mx-auto">
              <a
                href={branch.mapsLink}
                target="_blank"
                rel="noreferrer"
                className="group/btn w-full bg-[#16181f] hover:bg-[#1c1f28] text-white font-bold py-6 px-10 rounded-2xl text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-3 shadow-2xl shadow-[#ff5000]/30 hover:shadow-[#ff5000]/60 transform hover:-translate-y-2 active:translate-y-0"
              >
                <Map size={20} className="group-hover/btn:rotate-12 transition-transform duration-300" />
                <span className="group-hover/btn:tracking-widest transition-all duration-300">Get Directions on Google Maps</span>
              </a>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}