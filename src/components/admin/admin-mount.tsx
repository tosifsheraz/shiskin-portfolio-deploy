"use client";

/**
 * ============================================================
 * AdminMount — zero-footprint mount point for the admin
 * dashboard. Renders nothing on the server and stays invisible
 * until the URL hash is #/admin. Open the dashboard by visiting
 * the site and appending #/admin to the URL; close it with the
 * "View site" button in the dashboard chrome.
 * ============================================================
 */

import { useCallback, useEffect, useState } from "react";

import { AdminApp } from "./admin-app";

export function AdminMount() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const syncFromHash = () => {
      setVisible(window.location.hash === "#/admin");
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const close = useCallback(() => {
    // Setting the hash fires "hashchange", which hides the dashboard.
    window.location.hash = "";
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-background">
      <AdminApp onClose={close} />
    </div>
  );
}
