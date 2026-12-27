/**
 * The probe: three pages that nobody but verify-stage builds. They show what the engine does and the 404 page
 * cannot show: a long stage, a small picture whose data change, a page without a stage, and the way between them.
 *
 * They are folders as those in src/v7 are, found by the same lines and shown in the site's own layout.
 */
import "../src/styles.css";
import "../src/styles-ambient.css";
import "../src/styles-theme.css";
import "../src/styles-motion.css";
import "../src/styles-nav.css";
import "../src/styles-legibility.css";
import * as React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { DataProvider } from "@/data/DataContext";
import { VisualProvider } from "@/design/VisualContext";
import { SiteLayout } from "@/layout/SiteLayout";
import { NavTransitions } from "@/routes/NavTransitions";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <VisualProvider>
        <NavTransitions />
        <DataProvider>
          <Routes><Route element={<SiteLayout />}><Route path="*" element={null} /></Route></Routes>
        </DataProvider>
      </VisualProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
