import Image from "next/image";
import { ChevronDown, MapPin } from "lucide-react";
import { HeroSection } from "@/components/landing/HeroSection";
import { AboutSection } from "@/components/landing/AboutSection";
import { ProgramsSection } from "@/components/landing/ProgramsSection";
import { MethodSection } from "@/components/landing/MethodSection";
import { faqs } from "@/data";
import logo from "../../public/logo.png";
import child from "../../public/child.webp";

const links = ["Tentang", "Program", "Metode", "FAQ"];

export default function PublicSite() {
  return (
    <>
      <header id="beranda" className="absolute inset-x-0 top-0 z-20 text-white">
        <nav className="container-custom flex h-16 items-center justify-between gap-3 md:h-20">
          <a className="flex items-center gap-2 font-bold" href="#beranda">
            <Image src={logo} alt="" width={40} height={40} />
            AHE Karang Joang
          </a>
          <div className="hidden gap-7 text-sm font-medium md:flex">
            {links.map(label => <a key={label} href={"#" + label.toLowerCase()}>{label}</a>)}
          </div>
          <a href="#kontak" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-purple-800">Lokasi</a>
        </nav>
      </header>
      <main>
        <HeroSection publicImage={child} />
        <AboutSection />
        <ProgramsSection informational />
        <MethodSection />
        <section id="faq" className="bg-purple-50 px-4 py-16">
          <div className="mx-auto max-w-3xl">
            <h2 className="mb-8 text-center text-3xl font-bold text-purple-950">Pertanyaan orang tua</h2>
            {faqs.filter(item => ["1", "2", "5"].includes(item.id)).map(item => (
              <details key={item.id} className="group mb-3 rounded-2xl bg-white px-5 shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold">
                  {item.question}<ChevronDown className="shrink-0 group-open:rotate-180" size={18} />
                </summary>
                <p className="pb-5 text-sm leading-7 text-slate-600">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer id="kontak" className="gradient-hero px-5 py-14 text-center text-white">
        <h2 className="text-2xl font-bold">AHE Karang Joang</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6">Untuk berkonsultasi atau mendaftarkan anak, silakan kunjungi unit kami di Karang Joang, Balikpapan Utara.</p>
        <a href="https://www.google.com/maps/search/?api=1&query=AHE+Karang+Joang+Balikpapan" className="my-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-purple-900">
          <MapPin size={18} /> Cari di Google Maps
        </a>
        <a href="#beranda" className="block text-sm underline">Kembali ke atas</a>
      </footer>
    </>
  );
}
