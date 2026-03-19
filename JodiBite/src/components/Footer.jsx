import { MapPin } from "lucide-react";
import React from "react";
import { Phone } from "lucide-react";
import { Mail } from "lucide-react";
import tiktok from "../assets/tiktok.png";
import facebook from "../assets/facebook.png";

const Footer = () => {
  return (
    <footer className="bg-orange-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-4 gap-8">
          <div>
            <h3 className="text-lg font-semibold mb-4 text-red-500">
              Quick Links
            </h3>
            <ul className="space-y-2">
              <li>Home</li>
              <li>Menu</li>
              <li>About</li>
              <li>Contact</li>
            </ul>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-4 text-red-500">
              Contact Us
            </h3>
            <div className="flex gap-2">
              <MapPin className="text-red-500" />
              <div>
                <p>Immeuble D.C, Grand Chefere Simbock</p>
                <p>Yaounde, Cameroon</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Phone className="text-red-500 items-centeer" />
              <div>
                <p>Phone: +237678413426</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Mail className="text-red-500" />
              <div>
                <p>prevailergold2003@gmail.com</p>
              </div>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-4 text-red-500">
              Opening Hours
            </h3>
            <p>Monday-Saturday: 8:00am - 10pm</p>
            <p>Sunday: 11:30am - 10pm</p>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-4 text-red-500">
              Follow Us
            </h3>
            <div className="flex space-x-2">
              <img src={tiktok} alt="tiktok" className="h-6 w-6" />
              <img src={facebook} alt="facebook" className="h-6 w-6" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-8 border-t border pt-8 text-center">
        <p>
          &copy; {new Date().getFullYear()} Your{" "}
          <span className="text-red-500 font-semibold">JoDi</span>Bites. All
          right reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
