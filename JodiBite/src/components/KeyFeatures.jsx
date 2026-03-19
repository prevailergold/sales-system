import React from "react";
import cooking from "../assets/Cooking.json";
import Lottie from "lottie-react";
import playstore from "../assets/playstore.jpeg";
import appstore from "../assets/appstore.jpeg";

const KeyFeatures = () => {
  return (
    <div className="bg-orange-50 py-20">
      <div className="flex max-w-77xl mx-auto">
        <div className="w-1/2 flex items-center justify-center">
          <Lottie animationData={cooking} loop={true} className="w-[500px]" />
        </div>
        <div className="w-1/2 flex flex-col space-y-7 justify-center">
          <h2 className="text-red-600 font-semibold text-xl">KEY FEATURES</h2>
          <h1 className="text-6xl font-bold">
            Enjoy a seemless <span className="text-red-500">Ordering</span>{" "}
            Experience
          </h1>
          <p>
            From fast delivery to a wide selection of cuisines, our food
            ordering service has everything you need to satisfy your cravings.
          </p>
          <div className="flex gap-3 pt-4">
            <img src={playstore} alt="" className="w-15 h-10" />
            <img src={appstore} alt="" className="w-15 h-10" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default KeyFeatures;
