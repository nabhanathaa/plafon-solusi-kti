import { MotionConfig } from "framer-motion";
import { lazy, Suspense } from "react";
import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import { Shell } from "@/components/layout/Shell";
import { LoadingBlock } from "@/components/ui/States";
import { Onboarding } from "@/features/onboarding/Onboarding";
import { PreferensiProvider } from "@/lib/preferensi";
import { useEffect } from "react";
import { NotFound } from "./NotFound";

const HomePage = lazy(() => import("@/features/home/HomePage"));
const ForecastPage = lazy(() => import("@/features/forecast/ForecastPage"));
const SimulatorPage = lazy(() => import("@/features/simulator/SimulatorPage"));
const MapPage = lazy(() => import("@/features/map/MapPage"));
const AnalyticsPage = lazy(() => import("@/features/analytics/AnalyticsPage"));
const MethodPage = lazy(() => import("@/features/method/MethodPage"));
const AccountPage = lazy(() => import("@/features/account/AccountPage"));

/** Kembalikan gulir ke atas setiap pindah halaman. */
function GulirAtas() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.getElementById("isi")?.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function Muat() {
  return (
    <div className="px-4 pt-16">
      <LoadingBlock rows={3} label="Memuat halaman" />
    </div>
  );
}

export function App() {
  return (
    <PreferensiProvider>
      <MotionConfig reducedMotion="user">
        <HashRouter>
          <GulirAtas />
          <Shell overlay={<Onboarding />}>
            <Suspense fallback={<Muat />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/ramalan" element={<ForecastPage />} />
                <Route path="/plafon" element={<SimulatorPage />} />
                <Route path="/peta" element={<MapPage />} />
                <Route path="/analitik" element={<AnalyticsPage />} />
                <Route path="/metode" element={<MethodPage />} />
                <Route path="/akun" element={<AccountPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </Shell>
        </HashRouter>
      </MotionConfig>
    </PreferensiProvider>
  );
}
