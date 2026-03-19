import React, { useState, useEffect } from "react";
import jodibites from "../assets/jodibites.png";
import { Menu, X } from "lucide-react";

const Navbar = () => {
  const [header, setHeader] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setHeader(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`sticky mx-auto z-50 top-0 border-2 border-orange-200 transition-all ${
        header ? "py-4 bg-white shadow-lg" : "py-6 bg-orange-100"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
        {/* LEFT: Logo */}
        <div className="flex items-center gap-2">
          <img src={jodibites} alt="logo" className="w-10" />
          <h1 className="text-red-500 font-bold text-xl">
            JoDi <span className="text-gray-800 font-semibold">Bites</span>
          </h1>
        </div>

        {/* DESKTOP MENU */}
        <ul className="hidden md:flex items-center cursor-pointer gap-8 text-black font-semibold">
          <li className="hover:text-red-500 transition-all">Home</li>
          <li className="hover:text-red-500 transition-all">Menu</li>
          <li className="hover:text-red-500 transition-all">About</li>
          <li className="hover:text-red-500 transition-all">Contact</li>
          <button className="bg-red-500 px-4 py-2 text-white rounded-lg">
            Order Now
          </button>
        </ul>

        {/* MOBILE MENU BUTTON */}
        <button
          className="md:hidden"
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
        >
          {mobileNavOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* MOBILE DROPDOWN */}
      {mobileNavOpen && (
        <ul className="md:hidden mt-4 bg-orange-100 p-4 rounded-lg font-semibold text-lg flex flex-col gap-4 text-center">
          <li className="cursor-pointer hover:text-red-500">Home</li>
          <li className="cursor-pointer hover:text-red-500">Menu</li>
          <li className="cursor-pointer hover:text-red-500">About</li>
          <li className="cursor-pointer hover:text-red-500">Contact</li>
          <button className="bg-red-500 px-4 py-2 text-white rounded-lg w-full">
            Order Now
          </button>
        </ul>
      )}
    </header>
  );
};

export default Navbar;
