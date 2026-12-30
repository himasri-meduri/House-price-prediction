export default function SimilarHomes({ homes }) {
  return (
    <div className="card">
      <h3 className="font-semibold mb-3">Similar homes</h3>
      <div className="grid grid-cols-3 gap-4">
        {homes.map((h) => (
          <div key={h.title} className="border rounded-lg p-3">
            <div className="h-20 rounded bg-gradient-to-b from-orange-300 to-brand-green mb-2" />
            <p className="text-sm font-medium">{h.title}</p>
            <p className="text-xs text-gray-500">{h.area} sq ft</p>
            <p className="text-brand-green font-semibold">₹{h.price} L</p>
          </div>
        ))}
      </div>
    </div>
  );
}