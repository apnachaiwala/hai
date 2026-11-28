import { Link } from 'react-router-dom';
import Catalogue from '../components/Catalogue';
import { useShop } from '../context/ShopContext';

export default function Home() {
  const { publicView } = useShop();
  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-brown-800 p-6 text-center text-cream-100 sm:p-10">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">Welcome to {publicView.shop.name || 'Apna Chai Dukan'}</h1>
        <p className="mt-2 text-cream-200">Our menu and today’s prices</p>
        <Link to="/products" className="btn-primary mt-4">Browse all products</Link>
      </section>
      <Catalogue />
    </div>
  );
}
