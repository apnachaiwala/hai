import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { ABOUT_TEXT } from '../config';
import TeamProfiles from '../components/TeamProfiles';
import ImageCarousel from '../components/ImageCarousel';

export default function About() {
  const { publicView } = useShop();
  const name = publicView.shop.name || 'Apna Chai Dukan';
  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-brown-800 p-6 text-center text-cream-100 sm:p-10">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">About {name}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-cream-200">{ABOUT_TEXT}</p>
        <Link to="/products" className="btn-primary mt-4">See our products</Link>
      </section>
      <section id="gallery" aria-labelledby="gallery-h">
        <h2 id="gallery-h" className="mb-4 text-center font-display text-2xl font-bold">Our Gallery</h2>
        {publicView.gallery.length ? <ImageCarousel images={publicView.gallery} /> : (
          <div className="card text-center text-brown-700"><p className="font-semibold">Photos coming soon.</p></div>
        )}
      </section>
      <section id="team" aria-labelledby="team-h">
        <h2 id="team-h" className="mb-4 text-center font-display text-2xl font-bold">Meet Our Team</h2>
        <TeamProfiles team={publicView.team} />
      </section>
    </div>
  );
}