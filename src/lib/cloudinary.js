export const CLOUDINARY_CLOUD_NAME = "lk47ibsw";
export const CLOUDINARY_UPLOAD_PRESET = "rota_upload";

export function optimizeCloudinaryUrl(url, width = 1200) {
  if (!url || !url.includes("res.cloudinary.com")) return url;
  if (url.includes("/upload/f_auto")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width},c_limit/`);
}

export async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("folder", "rota-alem-das-aguas");

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: "POST", body: formData }
  );

  if (!res.ok) throw new Error("Falha ao enviar imagem para o Cloudinary");
  const data = await res.json();
  return optimizeCloudinaryUrl(data.secure_url);
}
