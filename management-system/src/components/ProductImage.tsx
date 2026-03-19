import React from "react";

type Props = {
  product: {
    name?: string;
    imageUrl?: string;
  };
  className?: string;
  placeholderClassName?: string;
};

const ProductImage: React.FC<Props> = ({
  product,
  className = "product-image",
  placeholderClassName = "product-image-placeholder",
}) => {
  if (!product?.imageUrl) {
    return <div className={placeholderClassName}>🖼️</div>;
  }

  const src = product.imageUrl.startsWith("http")
    ? product.imageUrl
    : `http://localhost:5000${product.imageUrl}`;

  return (
    <img
      src={src}
      alt={product.name || "product"}
      className={className}
      onError={(e) => {
        e.currentTarget.src = "/placeholder.jpg"; // or a known working fallback image
        console.error("Image failed to load:", product.imageUrl); // log the bad URL
      }}
    />
  );
};

export default ProductImage;
