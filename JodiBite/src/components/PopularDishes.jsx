import React from "react";
import Card from "./Card";

const PopularDishes = () => {
  const menu = [
    {
      id: 1,
      name: "Water Fufu & Eru",
      price: 1000,
      rating: 4,
    },
    {
      id: 2,
      name: "Water Fufu & Eru",
      price: 1000,
      rating: 4,
    },
    {
      id: 3,
      name: "Water Fufu & Eru",
      price: 1000,
      rating: 4,
    },
    {
      id: 4,
      name: "Water Fufu & Eru",
      price: 1000,
      rating: 4,
    },
  ];
  return (
    <div className="py-20 bg-gray-800">
      <div className="text-center max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-red-500">Popular Dishes</h1>
        <p className="text-xl text-white pt-2">
          Check out our most popular and highly rated dishes
        </p>
        <div className="grid grid-cols-3 pt-11 gap-7">
          {menu.map((item) => {
            return <Card key={item.id} menu={item} />;
          })}
        </div>
      </div>
    </div>
  );
};

export default PopularDishes;
