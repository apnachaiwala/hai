import Catalogue from '../components/Catalogue';

export default function Products() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Our Products</h1>
      <Catalogue filters />
    </div>
  );
}
