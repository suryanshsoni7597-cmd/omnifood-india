import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Phone, MapPin, Clock, Send, MailCheck } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { CONTACT } from '../constants/contact';

const schema = z.object({
  name: z.string().min(2, 'Please enter your name'),
  email: z.string().email('Please enter a valid email'),
  subject: z.string().optional(),
  message: z.string().min(10, 'Message should be at least 10 characters'),
});

const INFO = [
  { icon: Mail, label: 'Email', val: CONTACT.email, href: `mailto:${CONTACT.email}` },
  { icon: Phone, label: 'Phone', val: CONTACT.phone, href: CONTACT.phoneHref },
  { icon: MapPin, label: 'Address', val: CONTACT.address },
  { icon: Clock, label: 'Business hours', val: CONTACT.hours },
];

const ease = [0.22, 1, 0.36, 1];

export default function Contact() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    try {
      await api.post('/contact', data);
      toast.success("Message sent. We'll get back to you soon.");
      reset(); setSent(true);
    } catch { toast.error('Failed to send. Please try again.'); }
  };

  return (
    <div className="pt-32 pb-20 px-6 md:px-12 min-h-screen">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr] gap-12 items-start">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
            <p className="section-tag">Contact</p>
            <h1 className="section-title mb-4">Let's talk</h1>
            <p className="text-slate-500 mb-8 leading-relaxed">Have questions about our meal plans, subscriptions, or anything else? We'd love to hear from you.</p>
            <div className="space-y-3">
              {INFO.map(({ icon: Icon, label, val, href }) => {
                const body = (
                  <>
                    <div className="w-11 h-11 bg-brand-500/12 text-brand-400 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors duration-300 group-hover:bg-brand-500 group-hover:text-white">
                      <Icon size={18} />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">{label}</p>
                      <p className="text-ink font-medium">{val}</p>
                    </div>
                  </>
                );
                const cls = 'group flex items-center gap-4 p-3 -mx-3 rounded-2xl transition-colors duration-300';
                return href
                  ? <a key={label} href={href} className={`${cls} hover:bg-ink/[0.04]`}>{body}</a>
                  : <div key={label} className={cls}>{body}</div>;
              })}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.1, ease }}
            className="card-glass rounded-3xl p-8">
            <AnimatePresence mode="wait" initial={false}>
              {sent ? (
                <motion.div key="sent" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.35, ease }} className="text-center py-10">
                  <div className="w-16 h-16 rounded-full bg-brand-500/12 text-brand-400 flex items-center justify-center mx-auto mb-4">
                    <MailCheck size={28} />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-ink mb-2">Message sent</h3>
                  <p className="text-slate-500 mb-6">We'll get back to you within 24 hours.</p>
                  <button onClick={() => setSent(false)} className="btn-brand px-6 py-2.5 text-sm">Send another</button>
                </motion.div>
              ) : (
                <motion.form key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {[
                      { name: 'name', label: 'Name', placeholder: 'Your name', type: 'text' },
                      { name: 'email', label: 'Email', placeholder: 'you@example.com', type: 'email' },
                    ].map(({ name, label, placeholder, type }) => (
                      <div key={name}>
                        <label className="block text-xs font-semibold text-slate-400 mb-2">{label}</label>
                        <input {...register(name)} type={type} placeholder={placeholder} className="input-dark" />
                        {errors[name] && <p className="text-red-400 text-xs mt-1">{errors[name].message}</p>}
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">Subject (optional)</label>
                    <input {...register('subject')} placeholder="How can we help?" className="input-dark" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">Message</label>
                    <textarea {...register('message')} rows={5} placeholder="Tell us more" className="input-dark resize-none" />
                    {errors.message && <p className="text-red-400 text-xs mt-1">{errors.message.message}</p>}
                  </div>
                  <button type="submit" disabled={isSubmitting} className="btn-brand w-full py-3.5 font-semibold disabled:opacity-60">
                    {isSubmitting ? 'Sending' : <>Send message <Send size={15} /></>}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
