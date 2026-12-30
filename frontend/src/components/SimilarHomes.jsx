 // Component to display properties similar to the predicted house
export default function SimilarHomes({ homes }) {
  return (
    // Main card containing the similar property details
    <div className="card">
      <h3 className="font-semibold mb-3">Similar homes</h3>

      {/* Display the properties in a three-column grid */}
      <div className="grid grid-cols-3 gap-4">
        {/* Loop through the list of similar homes */}
        {homes.map((h) => (
          // Display each property's details using its title as the key
          <div key={h.title} className="border rounded-lg p-3">

            {/* Decorative background representing a property image */}
            <div className="h-20 rounded bg-gradient-to-b from-orange-300 to-brand-green mb-2" />

            {/* Display the property title */}
            <p className="text-sm font-medium">{h.title}</p>

            {/* Display the property area in square feet */}
            <p className="text-xs text-gray-500">{h.area} sq ft</p>

            {/* Display the property price in lakhs */}
            <p className="text-brand-green font-semibold">₹{h.price} L</p>
          </div>
        ))}
      </div>
    </div>
  );
}