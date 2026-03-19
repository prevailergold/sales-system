import React from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import PopularDishes from "./components/PopularDishes";
import KeyFeatures from "./components/KeyFeatures";
import Testimonial from "./components/Testimonial";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
export default function App() {
  return (
    <>
      <Navbar />
      <Hero />
      <PopularDishes />
      <KeyFeatures />
      <Testimonial />
      <Contact />
      <Footer />
    </>
  );
}
