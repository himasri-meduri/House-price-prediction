
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Landing() {
  // Store the address entered by the user.
  // A default address is displayed when the page first loads.
  const [address, setAddress] = useState('Benz Circle, Vijayawada');

  // Used to navigate to another page.
  const navigate = useNavigate();

  // Handle the estimate search form submission.
  const handleSearch = (e) => {
    e.preventDefault();

    // Redirect the user to the registration page.
    navigate('/register');
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">

      {/* TOP BAR: Website logo and navigation links */}
      <header className="absolute top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/50 to-transparent">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between text-white">

          {/* Website logo and name */}
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded bg-white text-brand-green grid place-items-center font-bold text-sm">
              N
            </span>
            <span className="font-bold text-lg">NivasValue</span>
          </div>

          {/* Main navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <a href="#how" className="hover:underline">Estimate</a>
            <a href="#steps" className="hover:underline">Compare</a>
            <a href="#how" className="hover:underline">How it works</a>
          </nav>

          {/* Login and registration buttons */}
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link to="/login" className="hover:underline">Log in</Link>
            <Link
              to="/register"
              className="bg-white text-brand-green px-4 py-1.5 rounded-md font-semibold hover:bg-gray-100"
            >
              Sign up
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION: Main banner with background house image */}
      <section className="relative h-[560px] md:h-[620px] w-full">

        {/* Display the main house image */}
        <img
          src="/login-house.jpg"
          alt="House"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Add a dark overlay to make the text easier to read */}
        <div className="absolute inset-0 bg-black/30" />

        <div className="relative max-w-7xl mx-auto px-6 h-full flex flex-col justify-center text-white">

          {/* Main heading */}
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">
            Ready, set, priced.
          </h1>

          {/* Instructions for entering the property location */}
          <p className="mt-5 text-sm font-medium text-white/90">
            Enter your home details
          </p>

          {/* Form to enter the property address */}
          <form
            onSubmit={handleSearch}
            className="mt-2 bg-white rounded-lg p-2 flex flex-col sm:flex-row gap-2 max-w-xl shadow-lg"
          >
            <input
              // Display the current address value.
              value={address}

              // Update the address whenever the user types.
              onChange={(e) => setAddress(e.target.value)}

              placeholder="Locality, city or PIN code"
              className="flex-1 px-4 py-3 text-gray-900 rounded-md outline-none text-sm"
            />

            {/* Submit the form and open the registration page */}
            <button
              type="submit"
              className="bg-brand-green hover:bg-brand-lightgreen text-white px-6 py-3 rounded-md font-semibold text-sm transition"
            >
              Get my free estimate
            </button>
          </form>

          {/* Short description below the search form */}
          <p className="mt-3 text-sm font-medium text-white/95">
            Get an estimate in minutes, negotiate with confidence.
          </p>
        </div>
      </section>

      {/* TRUST / PRESS BAR: Display publication names and review information */}
      <section className="bg-white border-b border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 md:grid-cols-5 gap-6 text-center">

          {/* Display each publication name and its quote or rating */}
          {[
            { logo: 'The New York Times', quote: '“Moving as simple as the click of a button”' },
            { logo: 'Forbes', quote: '“Changing the way buyers and sellers move”' },
            { logo: 'REVIEWS.io', quote: '★★★★★ 4.4/5' },
            { logo: 'FORTUNE', quote: '“Fair offer price within minutes”' },
            { logo: 'WSJ', quote: '“Take the hassle out of selling”' },
          ].map((t) => (
            <div key={t.logo}>
              <p className="font-serif font-bold text-lg text-gray-900">{t.logo}</p>
              <p className="text-[11px] text-gray-500 mt-1">{t.quote}</p>
            </div>
          ))}
        </div>
      </section>

      {/* VALUE PROPOSITION: Explain the main benefit of the website */}
      <section id="how" className="py-16 text-center max-w-3xl mx-auto px-6">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
          Value your home.
        </h2>
        <p className="text-brand-green font-semibold mt-1">
          Skip the guesswork.
        </p>
        <p className="text-sm text-gray-600 mt-4 leading-relaxed">
          Here’s how we cut out the unnecessary steps to make pricing your home
          easy, fast, and stress-free.
        </p>
      </section>

      {/* THREE STEPS: Explain how users can use NivasValue */}
      <section id="steps" className="max-w-6xl mx-auto px-6 pb-20 grid md:grid-cols-3 gap-8">

        {/* Store the content for each step */}
        {[
          {
            step: 'STEP 1',
            title: 'Get an estimate in minutes',
            desc: 'See your preliminary price in just a few easy steps.',
            img: '/house1.webp',
          },
          {
            step: 'STEP 2',
            title: 'See why the price makes sense',
            desc: 'We show you the exact feature breakdown behind every number.',
            img: '/house2.webp',
          },
          {
            step: 'STEP 3',
            title: 'Compare and negotiate',
            desc: 'Compare homes side by side and save your estimate history.',
            img: '/house3.webp',
          },
        ].map((s) => (
          // Display each step with its image, title, and description.
          <div key={s.step}>
            <div className="rounded-xl overflow-hidden shadow-md mb-4">
              <img
                src={s.img}
                alt={s.title}
                className="w-full h-56 object-cover"
              />
            </div>
            <p className="text-[11px] font-bold tracking-wider text-brand-green">
              {s.step}
            </p>
            <h3 className="font-bold text-lg text-gray-900 mt-1">{s.title}</h3>
            <p className="text-sm text-gray-600 mt-1">{s.desc}</p>
          </div>
        ))}
      </section>

      {/* BIG STAT SECTION: Highlight the displayed property record count */}
      <section className="bg-sky-100 py-20 text-center px-6">
        <p className="text-6xl md:text-8xl font-extrabold text-blue-600 tracking-tight">
          12,460+
        </p>
        <p className="text-[11px] font-bold tracking-widest text-blue-700 mt-2">
          PROPERTY RECORDS ANALYZED
        </p>
        <p className="text-sm text-gray-700 mt-2">
          Every 60 seconds, a homeowner gets an estimate from NivasValue.
        </p>

        {/* Button to start the registration process */}
        <Link
          to="/register"
          className="inline-block mt-7 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-full font-semibold text-sm transition"
        >
          Get my free estimate
        </Link>
      </section>

      {/* FOOTER: Website branding, copyright, and account links */}
      <footer className="bg-gray-900 text-gray-400 py-8 text-sm">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4">

          {/* Footer logo */}
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-brand-green text-white grid place-items-center text-xs font-bold">
              N
            </span>
            <span className="text-white font-semibold">NivasValue</span>
          </div>

          {/* Display the current year automatically */}
          <p>© {new Date().getFullYear()} NivasValue. All rights reserved.</p>

          {/* Links to login and registration pages */}
          <div className="flex gap-4">
            <Link to="/login" className="hover:text-white">Login</Link>
            <Link to="/register" className="hover:text-white">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
