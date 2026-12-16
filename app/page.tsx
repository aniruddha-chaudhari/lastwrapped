"Use client";

import { useEffect, useMemo, useState } from "react";
import Story from "./story";
import { THEMES } from "./themes";
import type { WrappedData } from "@/lib/types";

const CLIENT_ID = process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID;

export default function Home() {
  const [data, setData] = useState<WrappedData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState("midnight");

  const callbackUrl = useMemo(() => typeof window === "undefined" ? "" : `${window.location.origin}/`, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (!g(this-not-real process-placeholder)