"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, ArrowRight, ArrowLeft, Lock, Mail, AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if already authenticated on mount
  useEffect(() => {
    async function checkCurrentSession() {
      try {
        const token = localStorage.getItem("ahe_token");
        if (!token) {
          setCheckingAuth(false);
          return;
        }

        const res = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });
        if (res.ok) {
          const json = await res.json();
          const user = json.user || json.data;
          if (user && user.role) {
            const role = user.role;
            if (role === "admin") router.replace("/admin");
            else if (role === "tutor") router.replace("/tutor");
            else if (role === "orangtua") router.replace("/dashboard");
            return;
          }
        }
      } catch {
        // Not logged in
      } finally {
        setCheckingAuth(false);
      }
    }
    checkCurrentSession();
  }, [router]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError("Silakan isi email dan kata sandi.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok || (!data.token && !data.success)) {
        setError(data.error || data.message || "Gagal masuk. Periksa kembali email dan kata sandi.");
        setLoading(false);
        return;
      }

      const token = data.token;
      const user = data.user || data.data;
      const role = user?.role;

      if (token) {
        localStorage.setItem("ahe_token", token);
        localStorage.setItem("ahe_user", JSON.stringify(user));
        // Set cookies for Next.js middleware (7 days)
        document.cookie = `ahe_token=${token}; path=/; max-age=${7 * 86400}; SameSite=Lax`;
        document.cookie = `ahe_role=${role}; path=/; max-age=${7 * 86400}; SameSite=Lax`;
      }

      if (/^\/(admin|tutor|dashboard)(\/|$)/.test(from)) {
        router.push(from);
      } else if (role === "admin") {
        router.push("/admin");
      } else if (role === "tutor") {
        router.push("/tutor");
      } else {
        router.push("/dashboard");
      }
    } catch {
      setError("Terjadi gangguan jaringan. Coba lagi beberapa saat lagi.");
      setLoading(false);
    }
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-violet-50 via-purple-50 to-orange-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
          <p className="text-sm font-medium text-slate-600">Memeriksa status sesi...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col justify-center px-4 py-6 sm:py-12 sm:px-6 lg:px-8 bg-linear-to-br from-violet-50 via-purple-50 to-orange-50">
      <div className="mx-auto w-full max-w-md">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 mb-3 group">
            <div className="w-12 h-12 rounded-2xl bg-linear-to-tr from-purple-600 via-fuchsia-600 to-orange-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/25 group-hover:scale-105 transition-transform">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="text-left">
              <span className="block text-xl sm:text-2xl font-extrabold tracking-tight bg-linear-to-r from-purple-700 via-fuchsia-600 to-orange-600 bg-clip-text text-transparent">
                AHE Karang Joang
              </span>
              <span className="block text-xs font-semibold text-purple-700 tracking-wider uppercase -mt-1">
                Anak Hebat Membaca
              </span>
            </div>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Masuk ke Portal Terpadu
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Masukkan email dan kata sandi Anda.
          </p>
        </div>

        {/* Login Form Card */}
        <div className="mt-6 bg-white p-5 shadow-xl shadow-purple-900/5 rounded-3xl sm:px-10 sm:py-8 border border-slate-100">
          {error && (
            <div role="alert" className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-800 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
              <p>{error}</p>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleLogin}>
            <div>
              <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Alamat Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="email"
                  name="email"
                  autoComplete="username"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@ahe.id"
                  className="block w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-base sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-12 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-base sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 w-11 flex items-center justify-center text-slate-500 hover:text-slate-600 transition-colors"
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-linear-to-r from-purple-600 via-fuchsia-600 to-orange-500 hover:from-purple-700 hover:via-fuchsia-700 hover:to-orange-600 shadow-md shadow-purple-600/20 hover:shadow-lg hover:shadow-purple-600/30 transition-all disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk ke Akun</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <Link href="/" className="inline-flex items-center gap-1.5 hover:text-purple-600 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Beranda</span>
            </Link>
            <Link href="/daftar" className="font-semibold text-purple-600 hover:text-purple-700">
              Daftar Peserta Didik Baru
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}



