import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { ABOUT_TEXT, SUPPORT, DEVELOPER } from '../config';
import { FaWhatsapp, FaPhoneAlt } from "react-icons/fa";

function DeveloperPhoto() {
  const [bad, setBad] = useState(false);
  return (
    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-tea-500 bg-brown-700 text-sm font-bold text-cream-100 shadow transition group-hover:border-cream-100 group-hover:shadow-lg motion-safe:group-hover:scale-110 motion-safe:group-focus-visible:scale-110">
      {DEVELOPER.photoUrl && !bad
        ? <img src={DEVELOPER.photoUrl} alt="" className="h-full w-full object-cover" onError={() => setBad(true)} />
        : <span aria-hidden="true">{DEVELOPER.name.charAt(0).toUpperCase()}</span>}
    </span>
  );
}

export default function Footer() {
  const { publicView } = useShop();
  const shop = publicView.shop.name || 'Apna Chai Dukan';
  const hasSupport = SUPPORT.email || SUPPORT.phone || SUPPORT.address || SUPPORT.note;
  const link = 'rounded hover:text-tea-500 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-tea-500';

  return (
    <footer className="bg-brown-900 text-cream-100">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-3">
        <section aria-labelledby="f-about">
          <h2 id="f-about" className="mb-2 font-display text-lg font-bold text-tea-500">About Us</h2>
          <p className="text-sm text-cream-200">{ABOUT_TEXT}</p>
          <Link to="/about" className={`mt-2 inline-block text-sm font-semibold ${link}`}>Know more about {shop} →</Link>
        </section>

        <section aria-labelledby="f-support">
          <h2 id="f-support" className="mb-2 font-display text-lg font-bold text-tea-500">Support</h2>
          {hasSupport ? (
            <ul className="space-y-2 text-sm">
              {SUPPORT.note && <li className="text-cream-200">{SUPPORT.note}</li>}
              {SUPPORT.email && <li className="flex items-center gap-2"><Mail size={16} aria-hidden="true" /><a className={link} href={`mailto:${SUPPORT.email}`}>{SUPPORT.email}</a></li>}
              {SUPPORT.phone && <li className="flex items-center gap-2"><Phone size={16} aria-hidden="true" /><a className={link} href={`tel:${SUPPORT.phone.replace(/[^\d+]/g, '')}`}>{SUPPORT.phone}</a></li>}
              {SUPPORT.address && <li className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{SUPPORT.address}</span></li>}
            </ul>
          ) : (
          



<p className="text-sm text-cream-200 flex items-center gap-4">
  <a
    href="tel:+917858833782"
    title="Call Us"
    className="hover:text-cream-100 transition-colors"
  >
    <FaPhoneAlt size={18} />
  </a>

  <a
    href="https://wa.me/917858833782?text=Hello%2C%20I%20want%20to%20know%20more."
    target="_blank"
    rel="noopener noreferrer"
    title="Chat with us on WhatsApp"
    className="text-green-400 hover:text-green-300 transition-colors"
  >
    <FaWhatsapp size={22} />
  </a>
</p>

          )}
        </section>

        <section aria-labelledby="f-dev">
          <h2 id="f-dev" className="mb-2 font-display text-lg font-bold text-tea-500">Developed By</h2>
          <a
            href={DEVELOPER.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={`Visit ${DEVELOPER.name}'s Portfolio`}
            aria-label={`Developed with love by ${DEVELOPER.name}. Visit ${DEVELOPER.name}'s Portfolio (opens in a new tab)`}
            className="group inline-flex flex-wrap items-center gap-2 rounded-full text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-tea-500"
          >
            <span>Mr. <strong className="group-hover:text-tea-500 group-hover:underline">{DEVELOPER.name}</strong></span>
            <DeveloperPhoto />
          </a>
        </section>
      </div>
      <div className="border-t border-brown-700 px-4 py-3 text-center text-xs text-cream-200">© {new Date().getFullYear()} {shop}. All rights reserved.</div>
    </footer>
  );
}