export const CLOUDINARY_CLOUD_NAME = "lk47ibsw";
export const CLOUDINARY_UPLOAD_PRESET = "rota_upload";

export function optimizeCloudinaryUrl(url, width = 800) {
  if (!url || typeof url !== "string") return url;
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url;
  }

  const safeWidth = Number(width) || 800;

  // Se já tem transformação f_auto..., atualiza apenas a largura (w_...)
  if (/\/upload\/[^/]*f_auto[^/]*\//.test(url)) {
    return url.replace(
      /(\/upload\/[^/]*?)(?:,w_\d+|w_\d+,?)([^/]*\/)/,
      (_, prefix, suffix) => {
        const cleanedPrefix = prefix.replace(/,$/, "");
        const cleanedSuffix = suffix.replace(/^,/, "");
        const middle = cleanedSuffix
          ? `w_${safeWidth},${cleanedSuffix}`
          : `w_${safeWidth}`;
        return `${cleanedPrefix},${middle}`;
      }
    );
  }

  return url.replace(
    "/upload/",
    `/upload/f_auto,q_auto,w_${safeWidth},c_limit/`
  );
}

export async function uploadToCloudinary(file, defaultWidth = 1200) {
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
  return optimizeCloudinaryUrl(data.secure_url, defaultWidth);
}
