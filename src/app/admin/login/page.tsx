import type { Metadata } from "next";
import Image from "next/image";
import logo from "../../../../public/brand/logo-compatto.png";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Accesso" };

export default function LoginPage() {
  return (
    <main id="contenuto" className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="card-pop w-full max-w-sm bg-azzurro p-6 text-white">
        <Image src={logo} alt="Mistery Box San Marino" className="mx-auto h-auto w-28" priority />
        <h1 className="title-outline mt-4 text-center text-5xl">Admin</h1>
        <p className="mt-2 text-center font-bold">Solo per lo staff dei negozi.</p>
        <LoginForm />
      </div>
    </main>
  );
}
