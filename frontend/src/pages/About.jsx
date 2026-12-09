import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Leaf, HeartHandshake, Microscope, Recycle, HeartPulse, Zap, Sprout, Bike, Star, CalendarCheck, MapPin, ArrowRight, Flag } from 'lucide-react';

const ease = [0.22, 1, 0.36, 1];
const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } };
const stagger = { visible: { transition: { staggerChildren: 0.12 } } };

const VALUES = [
  { icon: Leaf, title: 'Fresh & Organic', desc: 'We partner with local Indian farms for certified fresh ingredients. Every meal is traceable from farm to your door.' },
  { icon: HeartHandshake, title: 'Community First', desc: 'Supporting Indian farmers with fair wages and local sourcing. Every subscription helps rural agriculture thrive.' },
  { icon: Microscope, title: 'Science-Backed Nutrition', desc: 'Every meal plan is reviewed by registered Indian dietitians and optimised for Indian dietary requirements.' },
  { icon: Recycle, title: 'Eco-Friendly Packaging', desc: 'Our packaging is recyclable. We are committed to reducing our carbon footprint across all 7 cities we serve.' },
  { icon: HeartPulse, title: 'Community Impact', desc: 'For every subscription, we donate a meal to a food-insecure family through our NGO partner network in India.' },
  { icon: Zap, title: 'Technology-Driven', desc: 'Smart meal personalisation and fast delivery logistics. We use technology to make healthy Indian eating effortless.' },
];

const TEAM = [
  { name: 'Gaurav Saini', role: 'Founder & Frontend Developer', initials: 'GS', bio: 'Passionate about clean UI and great user experience. Built Omnifood India to solve the healthy eating problem for busy Indians.' },
  { name: 'Suryansh Soni', role: 'Database & Documentation', initials: 'SS', bio: 'MongoDB and data architecture expert. Ensures every meal, order, and subscription is stored reliably and securely.' },
  { name: 'Dhruv Kumawat', role: 'Backend & API Development', initials: 'DK', bio: 'Node.js and Express specialist. Powers the Razorpay integrations and all API services that keep Omnifood India running.' },
];

const MILESTONES = [
  { year: '2024', event: 'Omnifood India founded in Jaipur, Rajasthan with a mission to make healthy Indian food accessible' },
  { year: '2024', event: 'Launched with 8 authentic Indian meals, from Paneer Tikka to Millet Khichdi' },
  { year: '2024', event: 'Integrated Razorpay to support UPI, Google Pay, PhonePe, and all major Indian payment methods' },
  { year: '2025', event: 'Expanded delivery to 7 cities: Jaipur, Delhi, Mumbai, Bengaluru, Pune, Chandigarh, Gurugram' },
  { year: '2025', event: 'Reached 50,000 happy eaters across India' },
  { year: '2025', event: 'Launched personalised Indian meal subscription plans starting at ₹2,499/month' },
];

export default function About() {
  return (
    <div className="min-h-screen" style={{ color: 'var(--text-primary)' }}>
      {/* Hero */}
      <section className="pt-32 pb-20 px-6 md:px-12 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute w-[500px] h-[500px] rounded-full top-0 left-1/2 -translate-x-1/2 bg-[radial-gradient(circle,rgb(34_197_94/0.14),transparent_65%)]" />
        </div>
        <div className="relative z-10 max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-flex items-center gap-2 bg-brand-500/10 border border-brand-500/25 text-brand-400 rounded-full px-4 py-1.5 text-xs font-bold mb-7 tracking-wide uppercase">
              <Flag size={13} /> Our story, proudly made in India
            </span>
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="font-display text-5xl md:text-7xl font-bold tracking-tight leading-tight mb-6">
            We believe healthy Indian eating<br />
            <span className="gradient-text">should be effortless</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
            className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed mb-10">
            Omnifood India started with a simple question: why is it so hard to eat nutritious Indian food every day?
            We set out to fix that. Founded in Jaipur, built for India.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-2xl mx-auto">
            {[['50k+','Happy eaters'],['8+','Indian meals'],['7','Cities served'],['365','Days per year']].map(([v,l]) => (
              <div key={l}>
                <div className="font-display text-3xl font-bold tracking-tight text-brand-400">{v}</div>
                <div className="text-xs text-slate-500 mt-1">{l}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20 px-6 md:px-12" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}>
            <p className="section-tag">Our Mission</p>
            <h2 className="font-display text-4xl font-bold tracking-tight mb-6" style={{ color: 'var(--text-primary)' }}>
              Making 365 days of healthy Indian eating possible for everyone
            </h2>
            <p className="text-slate-400 leading-relaxed mb-4">
              We started Omnifood India because we were tired of the impossible choice between eating healthy and eating conveniently.
              Meal prep took hours. Healthy restaurants were expensive. Cooking every day was exhausting.
            </p>
            <p className="text-slate-400 leading-relaxed mb-6">
              So we built Omnifood India: fresh authentic meals, Razorpay-powered seamless payments, and pan-India delivery
              to make nutritious Indian food arrive at your door every single day.
            </p>
            <Link to="/meals" className="btn-brand">Explore our meals <ArrowRight size={16} /></Link>
          </motion.div>
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="grid grid-cols-2 gap-4">
            {[
              { icon: Sprout, stat: '100%', label: 'Fresh ingredients' },
              { icon: Bike, stat: '₹49', label: 'Flat delivery fee' },
              { icon: Star, stat: '4.9', label: 'Average rating' },
              { icon: CalendarCheck, stat: '365', label: 'Days per year' },
            ].map(({ icon: Icon, stat, label }) => (
              <div key={label} className="card-glass rounded-2xl p-6 text-center hover:-translate-y-1 transition-transform duration-300">
                <div className="w-11 h-11 rounded-xl bg-brand-500/12 text-brand-400 flex items-center justify-center mx-auto mb-3"><Icon size={20} /></div>
                <div className="font-display text-2xl font-bold text-brand-400 mb-1">{stat}</div>
                <div className="text-xs text-slate-500">{label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-20 px-6 md:px-12">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14">
            <p className="section-tag">Our Journey</p>
            <h2 className="section-title">From a Jaipur kitchen<br />to 50,000 happy Indian eaters</h2>
          </div>
          <div className="relative">
            <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-brand-500 to-transparent" />
            <div className="space-y-8">
              {MILESTONES.map(({ year, event }, i) => (
                <motion.div key={i} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }} className="flex gap-6 items-start">
                  <div className="w-12 h-12 bg-brand-500 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 relative z-10">
                    {year.slice(2)}
                  </div>
                  <div className="card-glass rounded-2xl p-5 flex-1">
                    <span className="text-brand-400 text-xs font-bold">{year}</span>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-primary)' }}>{event}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 px-6 md:px-12" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p className="section-tag">What We Stand For</p>
            <h2 className="section-title">Our values aren't just words<br />on a wall</h2>
          </div>
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {VALUES.map((v) => (
              <motion.div key={v.title} variants={fadeUp}
                className="card-glass rounded-2xl p-7 hover:-translate-y-1 hover:border-brand-500/25 transition-all duration-300">
                <div className="w-11 h-11 bg-brand-500/12 rounded-xl flex items-center justify-center text-brand-400 mb-4"><v.icon size={20} /></div>
                <h3 className="font-display font-semibold text-lg mb-2" style={{ color: 'var(--text-primary)' }}>{v.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{v.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Team */}
      <section className="py-20 px-6 md:px-12">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="section-tag">The Team</p>
            <h2 className="section-title">Built by Indians,<br />for India</h2>
          </div>
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TEAM.map((member) => (
              <motion.div key={member.name} variants={fadeUp}
                className="card-glass rounded-2xl p-7 hover:-translate-y-1 transition-all duration-300">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-bold text-lg tracking-wide mb-4 shadow-[0_10px_24px_-12px_rgba(34,197,94,0.8)]">{member.initials}</div>
                <h3 className="font-display font-semibold text-lg mb-0.5" style={{ color: 'var(--text-primary)' }}>{member.name}</h3>
                <p className="text-xs text-brand-400 font-semibold mb-3">{member.role}</p>
                <p className="text-sm text-slate-500 leading-relaxed">{member.bio}</p>
              </motion.div>
            ))}
          </motion.div>
          <p className="text-center text-xs text-slate-500 mt-8 flex items-center justify-center gap-1.5"><MapPin size={13} className="text-brand-400" /> Headquartered in Jaipur, Rajasthan, India</p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 md:px-12" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-3xl mx-auto rounded-[2.25rem] bg-gradient-to-br from-[#16a34a] via-[#22c55e] to-[#4ade80] px-8 py-16 md:p-16 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(255,255,255,.18),transparent_55%)]" />
          <h2 className="text-4xl font-bold tracking-tight text-white mb-3 relative">Join our mission</h2>
          <p className="text-white/85 text-lg mb-8 relative">50,000 Indians already eating better. You're next.</p>
          <div className="flex gap-3 justify-center flex-wrap relative">
            <Link to="/signup" className="inline-flex items-center rounded-full bg-[#0f172a] text-white font-semibold px-7 py-3.5 hover:-translate-y-0.5 transition-all">
              Get started <ArrowRight size={16} className="ml-2" />
            </Link>
            <Link to="/contact" className="inline-flex items-center rounded-full bg-white/20 text-white font-semibold px-7 py-3.5 hover:bg-white/30 transition-all">
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
