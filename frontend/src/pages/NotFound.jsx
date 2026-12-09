import { Link } from 'react-router-dom';
import { UtensilsCrossed, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <div className="w-24 h-24 rounded-full bg-brand-500/12 text-brand-400 flex items-center justify-center mb-6">
        <UtensilsCrossed size={42} strokeWidth={1.5} />
      </div>
      <h1 className="font-display text-6xl font-bold tracking-tight text-ink mb-3">404</h1>
      <p className="text-xl text-slate-400 mb-2">Page not found</p>
      <p className="text-slate-500 mb-10 max-w-sm">Looks like this page got eaten. Let's find you something better.</p>
      <Link to="/" className="btn-brand px-8 py-3.5"><ArrowLeft size={16} /> Back to home</Link>
    </div>
  );
}
