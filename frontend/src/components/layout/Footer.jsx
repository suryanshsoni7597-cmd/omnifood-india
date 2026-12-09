import { Link } from 'react-router-dom';
import { Twitter, Facebook, Instagram, Linkedin, Youtube, Mail, Phone, Clock } from 'lucide-react';
import { Logo } from './Navbar';
import { CONTACT } from '../../constants/contact';

const COLUMNS = [
  { title: 'Product', links: [['Meals', '/meals'], ['Pricing', '/pricing'], ['How it works', '/#how'], ['Reviews', '/#testimonials']] },
  { title: 'Company', links: [['About', '/about'], ['Contact', '/contact'], ['Careers', '#'], ['Blog', '#']] },
  { title: 'Legal', links: [['Privacy', '#'], ['Terms', '#'], ['Cookies', '#'], ['Security', '#']] },
];

const SOCIALS = [
  { icon: Twitter, label: 'Twitter' },
  { icon: Facebook, label: 'Facebook' },
  { icon: Instagram, label: 'Instagram' },
  { icon: Linkedin, label: 'LinkedIn' },
  { icon: Youtube, label: 'YouTube' },
];

export default function Footer() {
  return (
    <footer className="px-4 md:px-8 pb-4">
      <div className="max-w-6xl mx-auto rounded-[2rem] border px-6 md:px-12 pt-12 pb-6" style={{ background: 'var(--bg-secondary)' }}>
        <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr_1fr] gap-10 mb-10">
          <div>
            <Logo />
            <p className="text-sm text-slate-400 leading-relaxed max-w-[260px] mt-4 mb-5">
              Healthy, home-style Indian meals delivered across India, 365 days a year.
            </p>
            <div className="flex gap-2">
              {SOCIALS.map(({ icon: Icon, label }) => (
                <a key={label} href="#" aria-label={label}
                  className="w-9 h-9 rounded-full border flex items-center justify-center text-slate-400 hover:text-white hover:bg-brand-500 hover:border-brand-500 hover:-translate-y-0.5 transition-all duration-300">
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>
          {COLUMNS.map(({ title, links }) => (
            <div key={title}>
              <h4 className="text-sm font-semibold text-ink mb-4">{title}</h4>
              {links.map(([label, href]) => (
                <Link key={label} to={href} className="block text-sm text-slate-400 hover:text-brand-400 mb-2.5 transition-colors duration-200">
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="border-t pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} Omnifood India. Made in Jaipur.</p>
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-1.5 hover:text-brand-400 transition-colors">
              <Mail size={13} /> {CONTACT.email}
            </a>
            <a href={CONTACT.phoneHref} className="inline-flex items-center gap-1.5 hover:text-brand-400 transition-colors">
              <Phone size={13} /> {CONTACT.phone}
            </a>
            <span className="inline-flex items-center gap-1.5"><Clock size={13} /> {CONTACT.hours}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
