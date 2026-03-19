export interface Product {
  imageUrl: any;
  sku: string;
  category: string;
  id?: string;
  name: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
}

const BASE_URL = "http://localhost:5000/api/products";

export const fetchProducts = async (token: string): Promise<Product[]> => {
  const response = await fetch("http://localhost:5000/api/products", {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch products");
  }

  const data = await response.json();
  console.log("API Response data:", data);
  
  // Handle different response formats
  let productsArray = [];
  if (Array.isArray(data)) {
    productsArray = data;
  } else if (data.products && Array.isArray(data.products)) {
    productsArray = data.products;
  } else if (data.data && Array.isArray(data.data)) {
    productsArray = data.data;
  } else {
    return [];
  }

  // Transform the products to include imageUrl
  return productsArray.map((item: any) => ({
    id: item._id || item.id,
    name: item.name,
    category: item.category,
    price: item.price,
    costPrice: item.costPrice || item.cost || 0,
    sellingPrice: item.sellingPrice || item.price,
    stock: item.stock || item.quantity || 0,
    quantity: item.stock || item.quantity || 0,
    sku: item.sku,
    barcode: item.barcode,
    // Try multiple possible image fields
    imageUrl: item.imageUrl || item.image || "",
  }));
};
export const addProduct = async (product: Product, token: string): Promise<Product> => {
  const res = await fetch(BASE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(product),
  });

  if (!res.ok) {
    throw new Error(`Failed to add product: ${res.status} ${res.statusText}`);
  }

  return res.json();
};
export const updateProduct = async (
  id: string,
  product: Product,
  token: string
): Promise<Product> => {
  const res = await fetch(`${BASE_URL}/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(product),
  });

  if (!res.ok) {
    throw new Error(`Failed to update product: ${res.status} ${res.statusText}`);
  }

  return res.json();
};
export const deleteProduct = async (id: string, token: string): Promise<{ message: string }> => {
  const res = await fetch(`${BASE_URL}/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to delete product: ${res.status} ${res.statusText}`);
  }

  return res.json();
};
