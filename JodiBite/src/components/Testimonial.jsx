import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";
import { Pagination } from "swiper/modules";
import { Quote } from "lucide-react";

const Testimonial = () => {
  const testimonials = [
    {
      id: 1,
      name: "Mr Tantoh",
      ratings: 5,
      text: "Great food and excellent service. The staff was very attentive and knowledgeable about the menu.",
    },
    {
      id: 2,
      name: "Mr. Milton",
      ratings: 5,
      text: "This place is a hidden gem! The attention to detail in both the food presentation and taste is remarkable.",
    },
    {
      id: 3,
      name: "Mrs. Sidonnie",
      ratings: 4,
      text: "I've been to many restaurants, but this one stands out. The ambiance, the service, and the food are all top-notch.",
    },
    {
      id: 4,
      name: "Mr. Elvis",
      ratings: 5,
      text: "A wonderful dining experience! The fusion of flavours in their signature dishes is truly unique and delightful.",
    },
  ];

  return (
    <div className="py-16 bg-gray-50">
      <h1 className="text-center text-4xl font-bold">What our Customers Say</h1>
      <div className="max-w-6xl mx-auto py-10 px-3">
        <Swiper
          slidesPerView={1}
          spaceBetween={20}
          breakpoints={{
            640: { slidesPerView: 1 },
            768: { slidesPerView: 2 },
            1024: { slidesPerView: 3 },
          }}
          pagination={{ clickable: true }}
          modules={[Pagination]}
          className="mySwiper"
        >
          {testimonials.map((item) => (
            <SwiperSlide key={item.id}>
              <div className=" border-gray-400 shadow-md shadow-pink-500 rounded-lg flex flex-col p-4">
                <div className="bg-white shadow-md rounded-xl p-6 h-full flex flex-col justify-between">
                  <p className="text-gray-600 italic mb-4">"{item.text}"</p>

                  {/* Ratings */}
                  <div className="flex items-center mb-3">
                    {Array(item.ratings)
                      .fill(0)
                      .map((_, index) => (
                        <span key={index} className="text-yellow-500 text-lg">
                          ★
                        </span>
                      ))}
                  </div>

                  <h3 className="text-lg font-semibold text-gray-800">
                    — {item.name}
                  </h3>
                </div>
              </div>
            </SwiperSlide>
          ))}
          <div className="swiper-pagination my-10 gap-1 relative"></div>
        </Swiper>
      </div>
    </div>
  );
};

export default Testimonial;
