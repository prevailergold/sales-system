import React from "react";
import background from "../assets/background.webp";
import playstore from "../assets/playstore.jpeg";
import appstore from "../assets/appstore.jpeg";
import time from "../assets/time.jpeg";
import star from "../assets/star.png";
import starOutline from "../assets/starOutline.jpeg";
import tomatoCut from "../assets/tomatoCut.jpeg";

const Hero = () => {
  return (
    <div className="bg-orange-50 h-[600px]">
      <div className="flex lg:flex-row flex-col items-center justify-center p-5 lg:max-w-7xl mx-auto relative">
        {/* LEFT SIDE */}
        <div className="lg:w-1/2 lg:space-y-6 lg:px-10 relative z-10">
          {/* Store Buttons */}
          <div className="flex gap-2">
            <img
              src={playstore}
              alt="Google Playstore"
              className="h-8 w-auto rounded-lg"
            />
            <img
              src={appstore}
              alt="Appstore"
              className="h-8 w-auto rounded-lg"
            />
          </div>

          <h1 className="text-4xl font-bold lg:text-6xl mt-4 lg:mt-0">
            <span className="text-red-600">JoDi Bites</span> Meals Delivered to
            Your Doorstep
          </h1>

          <p className="text-sm text-gray-600 my-3">
            Discover a world of culinary delights with our food delivery
            service. Enjoy fast, reliable delivery and a wide selection of
            mouthwatering dishes.
          </p>

          <div className="flex gap-3">
            <button className="bg-red-500 px-3 py-2 rounded-lg text-white hover:bg-red-600 hover:scale-110 transition-all">
              Order Now
            </button>
            <button className="bg-white px-3 py-2 rounded-lg border border-red-500 text-red-500 hover:scale-110 transition-all">
              Contact Now
            </button>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="lg:w-1/2 w-[275px] relative">
          {/* Background Image */}
          <img
            src={background}
            alt=""
            className="rounded-full mx-auto spin w-64 lg:w-80"
          />

          {/* Fast Delivery Badge */}
          <div className="bg-red-50 flex gap-2 items-center absolute bottom-16 lg:right-20 px-4 py-2 rounded-full border border-red-200 shadow-sm">
            <img
              src={time}
              alt="time"
              className="w-8 h-8 lg:w-10 lg:h-10 object-cover rounded-full"
            />
            <p className="leading-4 text-sm font-semibold">
              Super fast <br />
              Delivery
            </p>
          </div>

          {/* Good Rating Badge */}
          <div className="bg-red-50 flex flex-col gap-1 border border-red-200 px-4 py-2 absolute top-10 right-10 lg:right-36 rounded-full items-center shadow-sm">
            <p className="leading-4 text-sm font-semibold">Good Rating</p>
            <div className="flex gap-1">
              <img src={star} alt="star" className="w-4 h-4" />
              <img src={starOutline} alt="star" className="w-4 h-4" />
            </div>
          </div>

          {/* Tomato Image */}
          <img
            src={tomatoCut}
            alt="tomato"
            className="hidden lg:block absolute w-28 bottom-22 left-10 rounded-full"
          />
        </div>
      </div>
    </div>
  );
};

export default Hero;
