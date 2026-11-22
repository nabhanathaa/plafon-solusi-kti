import { Link } from "react-router-dom";
import { EmptyState } from "@/components/ui/States";

export function NotFound() {
  return (
    <div className="px-4 pt-20">
      <EmptyState title="Halaman tidak ditemukan" detail="Alamat ini tidak ada di PLAFON." />
      <div className="mt-4 text-center">
        <Link to="/" className="text-[13px] font-medium text-accent underline-offset-4 hover:underline">
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
