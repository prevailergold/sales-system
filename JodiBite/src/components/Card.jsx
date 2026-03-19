import React from "react";
import water from "../assets/water.jpeg";

const Card = ({ menu }) => {
  return (
    <div className="rounded-lg border-red-500 flex flex-col items-center space-y-4 py-4 px-6 bg-orange-50 shadow-orange-500 shadow-md">
      <img src={water} alt="" className="w-48 rounded-full" />
      <h2 className="text-2xl fontt-semibold">{menu.name}</h2>
      <p>{menu.price}CFA</p>
      <button className="px-3 py-2 bg-red-500 text-white rounded-lg w-full">
        Order Now
      </button>
    </div>
  );
};

export default Card;
