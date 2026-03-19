import axios from "axios";

const API_URL = "http://localhost:5000/api/products";

export const uploadProductImage = async (
  productId: string,
  imageFile: File,
  token: string
) => {
  const formData = new FormData();
  formData.append("image", imageFile);

  const response = await axios.post(
    `${API_URL}/${productId}/image`,
    formData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};
