"use client";

import { useState, useEffect } from "react";
import { CONTACT_INFO, SITE_NAME } from "@/constants";

export interface PublicSettings {
  nama_bimbel: string;
  alamat: string;
  kontak_wa: string;
  phone_display: string;
  email: string;
  jam_operasional: string;
  kepala_unit: string;
}

const DEFAULT_SETTINGS: PublicSettings = {
  nama_bimbel: SITE_NAME,
  alamat: CONTACT_INFO.address,
  kontak_wa: CONTACT_INFO.whatsapp,
  phone_display: CONTACT_INFO.phone,
  email: CONTACT_INFO.email,
  jam_operasional: CONTACT_INFO.hours,
  kepala_unit: "Nur Hikmah, S.Pd.",
};

function normalizeWaNumber(raw: string): string {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  if (!digits) return CONTACT_INFO.whatsapp;
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

function formatPhoneDisplay(raw: string): string {
  const wa = normalizeWaNumber(raw);
  if (wa.startsWith("62") && wa.length >= 10) {
    const rest = wa.slice(2);
    return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`;
  }
  return raw || CONTACT_INFO.phone;
}

let cachedSettings: PublicSettings | null = null;
let inflightPromise: Promise<PublicSettings> | null = null;

async function fetchSettingsOnce(): Promise<PublicSettings> {
  if (cachedSettings) return cachedSettings;
  if (!inflightPromise) {
    inflightPromise = fetch("/api/pengaturan", { headers: { Accept: "application/json" } })
      .then((res) => res.json())
      .then((json) => {
        const d = (json && typeof json.data === "object" && json.data) || {};
        const waRaw = d.kontak_wa || CONTACT_INFO.whatsapp;
        const resolved: PublicSettings = {
          nama_bimbel: d.nama_bimbel || SITE_NAME,
          alamat: d.alamat || CONTACT_INFO.address,
          kontak_wa: normalizeWaNumber(waRaw),
          phone_display: formatPhoneDisplay(waRaw),
          email: d.email || CONTACT_INFO.email,
          jam_operasional: d.jam_operasional || CONTACT_INFO.hours,
          kepala_unit: d.kepala_unit || "Nur Hikmah, S.Pd.",
        };
        cachedSettings = resolved;
        return resolved;
      })
      .catch(() => DEFAULT_SETTINGS)
      .finally(() => {
        inflightPromise = null;
      });
  }
  return inflightPromise;
}

export function usePublicSettings(): PublicSettings {
  const [settings, setSettings] = useState<PublicSettings>(cachedSettings || DEFAULT_SETTINGS);

  useEffect(() => {
    let mounted = true;
    fetchSettingsOnce().then((res) => {
      if (mounted) setSettings(res);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return settings;
}

export function formatIndonesianDate(raw?: string | null): string {
  if (!raw) return "-";
  const cleaned = String(raw).trim();
  if (!cleaned) return "-";
  const datePart = cleaned.includes("T") ? cleaned.slice(0, 10) : cleaned;
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return cleaned;
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
