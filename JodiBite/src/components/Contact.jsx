import React, { useState } from "react";
import Lottie from "lottie-react";
import Delivery from "../assets/Delivery.json";

const Contact = () => {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    message: "",
  });

  const [status, setStatus] = useState("");

  // Handle input change
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("Sending...");

    const dataToSend = {
      name: form.firstName + " " + form.lastName,
      email: form.email,
      phone: form.phone,
      message: form.message,
    };

    try {
      const response = await fetch("http://localhost:5000/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dataToSend),
      });

      const result = await response.json();

      if (response.ok) {
        setStatus("Message sent successfully!");
      } else {
        setStatus(result.error || "Failed to send message.");
      }
    } catch (error) {
      setStatus("Server error. Check your backend.");
      console.log(error);
    }
  };

  return (
    <div className="">
      <div className="pb-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-4xl font-bold tracking-tight text-red-500 text-center">
            Contact Us
          </h2>
          <p className="mt-2 text-xl leading-8 text-gray-600">
            For more information and Delivery, Please Contact Us!
          </p>
        </div>

        <div className="grid grid-cols-2">
          <Lottie animationData={Delivery} />

          <form
            onSubmit={handleSubmit}
            className="lg:mx-auto mt-16 max-w-xl sm:mt-20 bg-orange-50 p-8 rounded-lg mx-4"
          >
            <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
              {/* First Name */}
              <div>
                <label className="block text-sm font-semibold">
                  First name <span className="text-red-500">*</span>
                </label>
                <input
                  name="firstName"
                  type="text"
                  required
                  onChange={handleChange}
                  className="block w-full rounded-md px-3.5 py-2 shadow-sm ring-1 ring-gray-300"
                />
              </div>

              {/* Last Name */}
              <div>
                <label className="block text-sm font-semibold">
                  Last name <span className="text-red-500">*</span>
                </label>
                <input
                  name="lastName"
                  type="text"
                  required
                  onChange={handleChange}
                  className="block w-full rounded-md px-3.5 py-2 shadow-sm ring-1 ring-gray-300"
                />
              </div>

              {/* Email */}
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  name="email"
                  type="email"
                  required
                  onChange={handleChange}
                  className="block w-full rounded-md px-3.5 py-2 shadow-sm ring-1 ring-gray-300"
                />
              </div>

              {/* Phone */}
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold">
                  Phone number
                </label>
                <input
                  name="phone"
                  type="tel"
                  onChange={handleChange}
                  className="block w-full rounded-md px-3.5 py-2 shadow-sm ring-1 ring-gray-300"
                />
              </div>

              {/* Message */}
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="message"
                  rows={4}
                  required
                  onChange={handleChange}
                  className="block w-full rounded-md px-3.5 py-2 shadow-sm ring-1 ring-gray-300"
                ></textarea>
              </div>
            </div>

            {/* Submit Button */}
            <div className="mt-10">
              <button
                type="submit"
                className="block w-full rounded-md bg-red-500 text-white px-3.5 py-2.5 font-semibold hover:bg-red-600"
              >
                Let's talk
              </button>
            </div>

            {/* Status message */}
            {status && (
              <p className="text-center mt-4 text-red-600 font-semibold">
                {status}
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default Contact;
