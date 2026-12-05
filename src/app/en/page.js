import HomeClient from "@/components/HomeClient";

export const metadata = {
  title: "Rota Além das Águas | Authentic Experiences in Goiás, Brazil",
  description:
    "Discover authentic gastronomy, culture, wellness, and nature experiences in Caldas Novas, Rio Quente, and Piracanjuba, Goiás, Brazil.",
  alternates: {
    canonical: "https://rotaalemdasaguas.com.br/en"
  }
};

export default function EnglishHomePage() {
  return <HomeClient lang="en" />;
}
