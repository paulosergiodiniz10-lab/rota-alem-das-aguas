export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin"]
      }
    ],
    sitemap: "https://rotaalemdasaguas.com.br/sitemap.xml"
  };
}
